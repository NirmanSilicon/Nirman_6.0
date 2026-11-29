import { and, countDistinct, count, eq, gte } from 'drizzle-orm'

import { devAuthEnabled } from '../../auth'
import type { Env } from '../../env'
import { unixNow } from '../mappers'
import { getDb } from '../client'
import {
  bookingAttempts,
  bookingIdempotency,
  bookingRestrictions,
  securityEvents,
  sourceRestrictions,
} from '../schema'

/**
 * Server-side booking limits. Every value can be tightened (or relaxed) per
 * deployment with an environment variable; the defaults are the published
 * policy. The frontend never receives these values as an authority.
 */
export interface BookingLimits {
  attemptsPerMinute: number
  maxActiveAppointments: number
  restrictionMinutes: number
  sourceAttemptsPerMinute: number
  sourceAttemptsPer10Minutes: number
  sourceActiveLimit: number
  sourceRestrictionMinutes: number
}

function positiveInt(value: string | undefined, fallback: number, max: number): number {
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed < 1) return fallback
  return Math.min(parsed, max)
}

export function bookingLimits(env: Env): BookingLimits {
  return {
    attemptsPerMinute: positiveInt(env.BOOKING_ATTEMPTS_PER_MINUTE, 3, 60),
    maxActiveAppointments: positiveInt(env.MAX_ACTIVE_APPOINTMENTS, 5, 20),
    restrictionMinutes: positiveInt(env.BOOKING_RESTRICTION_MINUTES, 10, 1440),
    sourceAttemptsPerMinute: positiveInt(env.BOOKING_SOURCE_ATTEMPTS_PER_MINUTE, 12, 120),
    sourceAttemptsPer10Minutes: positiveInt(env.BOOKING_SOURCE_ATTEMPTS_PER_10_MINUTES, 30, 600),
    sourceActiveLimit: positiveInt(env.BOOKING_SOURCE_ACTIVE_LIMIT, 20, 100),
    sourceRestrictionMinutes: positiveInt(env.BOOKING_SOURCE_RESTRICTION_MINUTES, 5, 120),
  }
}

/** The active statuses that count against a patient's booking allowance. */
export const ACTIVE_BOOKING_STATUSES = [
  'scheduled',
  'waiting',
  'checked_in',
  'in_consultation',
] as const

const RATE_WINDOW_SECONDS = 60
const STRIKE_WINDOW_SECONDS = 10 * 60
const SOURCE_WINDOW_SECONDS = 10 * 60
const SOURCE_CHALLENGE_ACCOUNTS = 4
const CHALLENGE_TTL_SECONDS = 10 * 60
const ATTEMPT_RETENTION_SECONDS = 24 * 60 * 60
const EVENT_RETENTION_SECONDS = 30 * 24 * 60 * 60

function toHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

export async function sha256Hex(value: string): Promise<string> {
  return toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))
}

function parseIpv4(value: string): string | null {
  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(value)
  if (!match) return null
  const octets = match.slice(1).map(Number)
  if (octets.some((octet) => octet > 255)) return null
  return octets.join('.')
}

/**
 * Groups an IPv6 address by its /64 prefix. A single host normally controls
 * the whole /64, so hashing the full address would let it rotate addresses and
 * reset the source allowance at will.
 */
function parseIpv6Prefix(value: string): string | null {
  const address = value.split('%')[0] ?? value

  const mapped = /^::ffff:(.+)$/i.exec(address)?.[1]
  if (mapped) {
    const ipv4 = parseIpv4(mapped)
    if (ipv4) return `v4:${ipv4}`
  }

  const halves = address.split('::')
  if (halves.length > 2) return null

  const expand = (part: string | undefined): string[] | null => {
    if (!part) return []
    const groups: string[] = []
    for (const group of part.split(':')) {
      if (!group) return null
      if (group.includes('.')) {
        const ipv4 = parseIpv4(group)
        if (!ipv4) return null
        const octets = ipv4.split('.').map(Number)
        groups.push(((octets[0] << 8) | octets[1]).toString(16))
        groups.push(((octets[2] << 8) | octets[3]).toString(16))
      } else if (/^[0-9a-f]{1,4}$/i.test(group)) {
        groups.push(group.toLowerCase())
      } else {
        return null
      }
    }
    return groups
  }

  const head = expand(halves[0])
  const tail = expand(halves[1])
  if (!head || !tail) return null

  let groups: string[]
  if (halves.length === 1) {
    if (head.length !== 8) return null
    groups = head
  } else {
    if (head.length + tail.length > 7) return null
    groups = [...head, ...Array(8 - head.length - tail.length).fill('0'), ...tail]
  }

  return `v6:${groups.slice(0, 4).join(':')}`
}

/**
 * Canonical key for source limits. IPv4 stays per-address; IPv6 collapses to
 * /64 so rotating interface addresses inside one allocation is not a reset.
 */
export function sourceAddressKey(raw: string): string {
  const value = raw.trim().replace(/^\[|\]$/g, '')
  if (!value) return 'unknown'
  const ipv4 = parseIpv4(value)
  if (ipv4) return `v4:${ipv4}`
  return parseIpv6Prefix(value) ?? value.toLowerCase()
}

/**
 * A stable, non-reversible fingerprint of the request source. The raw IP is
 * never written to the database or to a log line.
 */
export async function clientIpHash(request: Request, env: Env): Promise<string> {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  const cloudflareIp = request.headers.get('cf-connecting-ip')?.trim()
  // In production only Cloudflare's overwritten header is authoritative;
  // forwarding headers are ignored so a client cannot reset its source
  // allowance by inventing one. The local harness still uses forwarding
  // headers when the request is loopback.
  const ip = devAuthEnabled(env, request)
    ? forwarded || cloudflareIp || 'unknown'
    : cloudflareIp || 'unknown'
  return (await sha256Hex(`mediqueue-ip:${sourceAddressKey(ip)}`)).slice(0, 32)
}

export async function logSecurityEvent(
  env: Env,
  kind: string,
  event: { patientId?: string | null; ipHash?: string | null; details?: unknown },
): Promise<void> {
  try {
    const details =
      event.details === undefined
        ? null
        : JSON.stringify(event.details).slice(0, 1500)
    await env.DB.prepare(
      `INSERT INTO security_events (id, kind, patient_id, ip_hash, details, created_at)
       VALUES (?, ?, ?, ?, ?, unixepoch())`,
    )
      .bind(
        crypto.randomUUID(),
        kind.slice(0, 60),
        event.patientId ?? null,
        event.ipHash ?? null,
        details,
      )
      .run()
  } catch {
    // Security logging must never break a booking response.
  }
}

async function cleanupOldRows(env: Env): Promise<void> {
  const now = unixNow()
  try {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM booking_attempts WHERE created_at < ?').bind(
        now - ATTEMPT_RETENTION_SECONDS,
      ),
      env.DB.prepare('DELETE FROM security_events WHERE created_at < ?').bind(
        now - EVENT_RETENTION_SECONDS,
      ),
      env.DB.prepare('DELETE FROM booking_challenges WHERE expires_at < ?').bind(
        now - 60 * 60,
      ),
      env.DB.prepare('DELETE FROM booking_restrictions WHERE restricted_until < ?').bind(now),
      env.DB.prepare('DELETE FROM source_restrictions WHERE restricted_until < ?').bind(now),
    ])
  } catch {
    // Best-effort housekeeping only.
  }
}

export interface AttemptStart {
  allowed: boolean
  attemptId: string
  /** Which allowance ran out when `allowed` is false. */
  reason: 'patient_rate' | 'source_rate' | null
}

/**
 * Atomically reserves one slot in both the patient's and the request source's
 * allowances. The INSERT ... SELECT counts and writes in one statement, so a
 * bot farm rotating accounts from one source cannot spend the same allowance
 * twice.
 */
export async function beginBookingAttempt(
  env: Env,
  patientId: string,
  ipHash: string,
): Promise<AttemptStart> {
  const db = getDb(env)
  const now = unixNow()
  const windowStart = now - RATE_WINDOW_SECONDS
  const sourceWindowStart = now - SOURCE_WINDOW_SECONDS
  const limits = bookingLimits(env)

  const attemptId = crypto.randomUUID()
  const result = await env.DB.prepare(
    `INSERT INTO booking_attempts (id, patient_id, ip_hash, outcome, created_at)
     SELECT ?, ?, ?, 'pending', ?
      WHERE (SELECT COUNT(*) FROM booking_attempts
              WHERE patient_id = ? AND created_at >= ?) < ?
        AND (SELECT COUNT(*) FROM booking_attempts
              WHERE ip_hash = ? AND created_at >= ?) < ?
        AND (SELECT COUNT(*) FROM booking_attempts
              WHERE ip_hash = ? AND created_at >= ?) < ?`,
  )
    .bind(
      attemptId,
      patientId,
      ipHash,
      now,
      patientId,
      windowStart,
      limits.attemptsPerMinute,
      ipHash,
      windowStart,
      limits.sourceAttemptsPerMinute,
      ipHash,
      sourceWindowStart,
      limits.sourceAttemptsPer10Minutes,
    )
    .run()

  // Await housekeeping when it runs; an unawaited promise can be cut off when
  // the Worker response finishes, leaving the tables to grow indefinitely.
  if (Math.random() < 0.05) await cleanupOldRows(env)

  if ((result.meta.changes ?? 0) > 0) {
    return { allowed: true, attemptId, reason: null }
  }

  // The insert wrote nothing; the counts below are only used to choose the
  // clearest error and are not part of the admission decision.
  const patientRecent = await db
    .select({ n: count() })
    .from(bookingAttempts)
    .where(
      and(eq(bookingAttempts.patientId, patientId), gte(bookingAttempts.createdAt, windowStart)),
    )
  const patientBlocked = (patientRecent[0]?.n ?? 0) >= limits.attemptsPerMinute
  return {
    allowed: false,
    attemptId,
    reason: patientBlocked ? 'patient_rate' : 'source_rate',
  }
}

export async function finishBookingAttempt(
  env: Env,
  attemptId: string,
  outcome: 'booked' | 'rejected',
): Promise<void> {
  if (!attemptId) return
  try {
    await env.DB.prepare('UPDATE booking_attempts SET outcome = ? WHERE id = ?')
      .bind(outcome, attemptId)
      .run()
  } catch {
    // The attempt row is diagnostic only; never fail a response over it.
  }
}

/** Records a rate-limit strike and pauses repeat offenders for a short time. */
export async function recordRateLimitStrike(
  env: Env,
  patientId: string,
  ipHash: string,
): Promise<void> {
  await logSecurityEvent(env, 'booking_rate_limited', { patientId, ipHash })
  const db = getDb(env)
  const since = unixNow() - STRIKE_WINDOW_SECONDS
  const row = await db
    .select({ n: count() })
    .from(securityEvents)
    .where(
      and(
        eq(securityEvents.patientId, patientId),
        eq(securityEvents.kind, 'booking_rate_limited'),
        gte(securityEvents.createdAt, since),
      ),
    )
  if ((row[0]?.n ?? 0) < 3) return

  const until = unixNow() + bookingLimits(env).restrictionMinutes * 60
  await env.DB.prepare(
    `INSERT INTO booking_restrictions (patient_id, restricted_until, reason, created_at)
     VALUES (?, ?, 'repeated_rate_limit', unixepoch())
     ON CONFLICT(patient_id) DO UPDATE SET
       restricted_until = MAX(restricted_until, excluded.restricted_until),
       reason = excluded.reason`,
  )
    .bind(patientId, until)
    .run()
  await logSecurityEvent(env, 'booking_account_restricted', {
    patientId,
    ipHash,
    details: { minutes: bookingLimits(env).restrictionMinutes },
  })
}

/**
 * Records a source-level rate-limit strike. Three bursts in ten minutes put
 * the source on a short cooling-off period. This is intentionally temporary and
 * only limits booking writes, never sign-in or medical records.
 */
export async function recordSourceRateLimitStrike(
  env: Env,
  ipHash: string,
  patientId: string,
): Promise<void> {
  await logSecurityEvent(env, 'source_rate_limited', { patientId, ipHash })
  const db = getDb(env)
  const since = unixNow() - STRIKE_WINDOW_SECONDS
  const row = await db
    .select({ n: count() })
    .from(securityEvents)
    .where(
      and(
        eq(securityEvents.ipHash, ipHash),
        eq(securityEvents.kind, 'source_rate_limited'),
        gte(securityEvents.createdAt, since),
      ),
    )
  if ((row[0]?.n ?? 0) < 3) return

  const limits = bookingLimits(env)
  const until = unixNow() + limits.sourceRestrictionMinutes * 60
  await env.DB.prepare(
    `INSERT INTO source_restrictions (source_hash, restricted_until, reason, created_at)
     VALUES (?, ?, 'multi_account_burst', unixepoch())
     ON CONFLICT(source_hash) DO UPDATE SET
       restricted_until = MAX(restricted_until, excluded.restricted_until),
       reason = excluded.reason`,
  )
    .bind(ipHash, until)
    .run()
  await logSecurityEvent(env, 'source_restricted', {
    patientId,
    ipHash,
    details: { minutes: limits.sourceRestrictionMinutes },
  })
}

export async function activeSourceRestriction(
  env: Env,
  ipHash: string,
): Promise<{ restricted: boolean; minutesLeft: number }> {
  const row = await getDb(env)
    .select({ until: sourceRestrictions.restrictedUntil })
    .from(sourceRestrictions)
    .where(eq(sourceRestrictions.sourceHash, ipHash))
    .get()
  if (!row) return { restricted: false, minutesLeft: 0 }
  const secondsLeft = row.until - unixNow()
  if (secondsLeft <= 0) return { restricted: false, minutesLeft: 0 }
  return { restricted: true, minutesLeft: Math.max(1, Math.ceil(secondsLeft / 60)) }
}

export async function activeRestriction(
  env: Env,
  patientId: string,
): Promise<{ restricted: boolean; minutesLeft: number }> {
  const row = await getDb(env)
    .select({ until: bookingRestrictions.restrictedUntil })
    .from(bookingRestrictions)
    .where(eq(bookingRestrictions.patientId, patientId))
    .get()
  if (!row) return { restricted: false, minutesLeft: 0 }
  const secondsLeft = row.until - unixNow()
  if (secondsLeft <= 0) return { restricted: false, minutesLeft: 0 }
  return { restricted: true, minutesLeft: Math.max(1, Math.ceil(secondsLeft / 60)) }
}

export interface BookingRisk {
  requiresAnswer: boolean
  reasons: string[]
}

/**
 * Decides whether this attempt needs the visible human check. Normal patients
 * are never challenged on their first bookings; repeated attempts, repeated
 * rejections, or a high-volume shared source add the challenge.
 */
export async function bookingRisk(
  env: Env,
  patientId: string,
  ipHash: string,
): Promise<BookingRisk> {
  const db = getDb(env)
  const now = unixNow()
  const rateWindow = now - RATE_WINDOW_SECONDS
  const strikeWindow = now - STRIKE_WINDOW_SECONDS
  const sourceWindow = now - SOURCE_WINDOW_SECONDS
  const limits = bookingLimits(env)

  const [recent, rejected, ipRows] = await Promise.all([
    db
      .select({ n: count() })
      .from(bookingAttempts)
      .where(
        and(eq(bookingAttempts.patientId, patientId), gte(bookingAttempts.createdAt, rateWindow)),
      ),
    db
      .select({ n: count() })
      .from(bookingAttempts)
      .where(
        and(
          eq(bookingAttempts.patientId, patientId),
          eq(bookingAttempts.outcome, 'rejected'),
          gte(bookingAttempts.createdAt, strikeWindow),
        ),
      ),
    db
      .select({ attempts: count(), patients: countDistinct(bookingAttempts.patientId) })
      .from(bookingAttempts)
      .where(
        and(eq(bookingAttempts.ipHash, ipHash), gte(bookingAttempts.createdAt, sourceWindow)),
      ),
  ])

  const recentAttempts = recent[0]?.n ?? 0
  const rejectedAttempts = rejected[0]?.n ?? 0
  const ipAttempts = ipRows[0]?.attempts ?? 0
  const ipPatients = ipRows[0]?.patients ?? 0

  const sourceChallengeAttempts = Math.max(
    4,
    Math.floor(limits.sourceAttemptsPerMinute / 2),
  )
  const reasons: string[] = []
  if (recentAttempts >= 2) reasons.push('rapid_attempts')
  if (rejectedAttempts >= 3) reasons.push('repeated_failures')
  if (ipAttempts >= sourceChallengeAttempts && ipPatients >= SOURCE_CHALLENGE_ACCOUNTS) {
    reasons.push('shared_source_volume')
  }

  return { requiresAnswer: reasons.length > 0, reasons }
}

export interface IssuedChallenge {
  token: string
  question: string | null
  requiresAnswer: boolean
  expiresAt: number
}

function makeQuestion(): { question: string; answer: string } {
  const left = 2 + Math.floor(Math.random() * 8)
  const right = 2 + Math.floor(Math.random() * 8)
  if (Math.random() < 0.5) {
    return { question: `What is ${left} + ${right}?`, answer: String(left + right) }
  }
  return { question: `What is ${left} × ${right}?`, answer: String(left * right) }
}

export async function issueBookingChallenge(
  env: Env,
  patientId: string,
  requiresAnswer: boolean,
): Promise<IssuedChallenge> {
  const raw = new Uint8Array(32)
  crypto.getRandomValues(raw)
  const token = [...raw].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  const tokenHash = await sha256Hex(token)
  const expiresAt = unixNow() + CHALLENGE_TTL_SECONDS

  let question: string | null = null
  let answerHash: string | null = null
  if (requiresAnswer) {
    const challenge = makeQuestion()
    question = challenge.question
    answerHash = await sha256Hex(challenge.answer)
  }

  await env.DB.prepare(
    `INSERT INTO booking_challenges
       (token_hash, patient_id, requires_answer, answer_hash, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, unixepoch())`,
  )
    .bind(tokenHash, patientId, requiresAnswer ? 1 : 0, answerHash, expiresAt)
    .run()

  return { token, question, requiresAnswer, expiresAt }
}

export type ChallengeFailure = 'invalid' | 'expired' | 'answer_required' | 'wrong_answer'

/** Validates and consumes a handshake token. Tokens are single-use. */
export async function consumeBookingChallenge(
  env: Env,
  patientId: string,
  token: string | undefined,
  answer: string | undefined,
): Promise<{ ok: true } | { ok: false; failure: ChallengeFailure }> {
  if (!token || !/^[a-f0-9]{64}$/i.test(token)) return { ok: false, failure: 'invalid' }
  const tokenHash = await sha256Hex(token.toLowerCase())
  const row = await env.DB.prepare(
    `SELECT patient_id, requires_answer, answer_hash, expires_at, used_at
       FROM booking_challenges WHERE token_hash = ?`,
  )
    .bind(tokenHash)
    .first<{
      patient_id: string
      requires_answer: number
      answer_hash: string | null
      expires_at: number
      used_at: number | null
    }>()
  if (!row || row.patient_id !== patientId) return { ok: false, failure: 'invalid' }
  if (row.used_at || row.expires_at <= unixNow()) return { ok: false, failure: 'expired' }

  const requiresAnswer = row.requires_answer === 1
  if (requiresAnswer) {
    const normalized = (answer ?? '').trim().replace(/\s+/g, '').toLowerCase()
    if (!normalized) return { ok: false, failure: 'answer_required' }
    if ((await sha256Hex(normalized)) !== row.answer_hash) {
      return { ok: false, failure: 'wrong_answer' }
    }
  }

  const consumed = await env.DB.prepare(
    `UPDATE booking_challenges SET used_at = unixepoch()
      WHERE token_hash = ? AND used_at IS NULL AND expires_at > unixepoch()`,
  )
    .bind(tokenHash)
    .run()
  if ((consumed.meta.changes ?? 0) === 0) return { ok: false, failure: 'expired' }
  return { ok: true }
}

export interface StoredIdempotency {
  requestHash: string
  appointmentId: string
}

export async function findIdempotentBooking(
  env: Env,
  patientId: string,
  idempotencyKey: string,
): Promise<StoredIdempotency | null> {
  const row = await getDb(env)
    .select({
      requestHash: bookingIdempotency.requestHash,
      appointmentId: bookingIdempotency.appointmentId,
    })
    .from(bookingIdempotency)
    .where(
      and(
        eq(bookingIdempotency.patientId, patientId),
        eq(bookingIdempotency.idempotencyKey, idempotencyKey),
      ),
    )
    .get()
  return row ?? null
}

/** Returns false when another request already stored this key. */
export async function saveIdempotentBooking(
  env: Env,
  patientId: string,
  idempotencyKey: string,
  requestHash: string,
  appointmentId: string,
): Promise<boolean> {
  const result = await env.DB.prepare(
    `INSERT INTO booking_idempotency
       (patient_id, idempotency_key, request_hash, appointment_id, created_at)
     VALUES (?, ?, ?, ?, unixepoch())
     ON CONFLICT(patient_id, idempotency_key) DO NOTHING`,
  )
    .bind(patientId, idempotencyKey, requestHash, appointmentId)
    .run()
  return (result.meta.changes ?? 0) > 0
}

export async function deleteIdempotentBooking(
  env: Env,
  patientId: string,
  idempotencyKey: string,
): Promise<void> {
  await env.DB.prepare(
    'DELETE FROM booking_idempotency WHERE patient_id = ? AND idempotency_key = ?',
  )
    .bind(patientId, idempotencyKey)
    .run()
}

/** A deterministic fingerprint of the booking intent, stored per key. */
export async function bookingRequestHash(input: {
  doctorId: string
  date: string
  slotTime: string
  patientName: string
  patientPhone?: string
  reason?: string
}): Promise<string> {
  return sha256Hex(
    JSON.stringify([
      input.doctorId,
      input.date,
      input.slotTime,
      input.patientName.trim(),
      input.patientPhone?.trim() ?? '',
      input.reason?.trim() ?? '',
    ]),
  )
}
