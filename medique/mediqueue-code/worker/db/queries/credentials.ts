import { and, eq, gt } from 'drizzle-orm'

import type { AuthIdentity, Env } from '../../env'
import { SESSION_TTL_SECONDS, hashSessionToken, newSessionToken } from '../../lib/auth-tokens'
import { getDb } from '../client'
import type { Db } from '../client'
import { resolveDemoQueueSession } from '../demo-queue'
import { unixNow } from '../mappers'
import { authCredentials, authSessions, users } from '../schema'

/** Email identities are case-insensitive and trimmed. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export async function findCredential(db: Db, email: string) {
  return (
    (await db
      .select({
        userId: authCredentials.userId,
        email: authCredentials.email,
        passwordHash: authCredentials.passwordHash,
        name: users.name,
        picture: users.picture,
        role: users.role,
        emailVerified: users.emailVerified,
      })
      .from(authCredentials)
      .innerJoin(users, eq(users.id, authCredentials.userId))
      .where(eq(authCredentials.email, normalizeEmail(email)))
      .get()) ?? null
  )
}

function sessionStatement(env: Env, tokenHash: string, userId: string): D1PreparedStatement {
  return env.DB.prepare(
    `INSERT INTO auth_sessions (token_hash, user_id, expires_at, created_at)
     VALUES (?, ?, ?, unixepoch())`,
  ).bind(tokenHash, userId, unixNow() + SESSION_TTL_SECONDS)
}

/** A fresh opaque token plus the insert that records its hash. */
async function newSession(
  env: Env,
  userId: string,
): Promise<{ token: string; statement: D1PreparedStatement }> {
  const token = newSessionToken()
  return { token, statement: sessionStatement(env, await hashSessionToken(token), userId) }
}

export async function createSession(env: Env, userId: string): Promise<string> {
  const session = await newSession(env, userId)
  await session.statement.run()
  return session.token
}

export async function deleteSession(env: Env, token: string): Promise<void> {
  const tokenHash = await hashSessionToken(token)
  await env.DB.prepare('DELETE FROM auth_sessions WHERE token_hash = ?').bind(tokenHash).run()
}

/** Resolves an opaque cookie token to its account, or null when expired/unknown. */
export async function userForSessionToken(env: Env, token: string): Promise<AuthIdentity | null> {
  const tokenHash = await hashSessionToken(token)
  const db = getDb(env)
  const row = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      picture: users.picture,
      emailVerified: users.emailVerified,
    })
    .from(authSessions)
    .innerJoin(users, eq(users.id, authSessions.userId))
    .where(and(eq(authSessions.tokenHash, tokenHash), gt(authSessions.expiresAt, unixNow())))
    .get()
  if (!row) return null
  return {
    sub: row.id,
    name: row.name ?? undefined,
    email: row.email ?? undefined,
    picture: row.picture ?? undefined,
    email_verified: row.emailVerified,
  }
}

export interface PatientRegistration {
  id: string
  fullName: string
  email: string
  passwordHash: string
  phone: string | null
  age: number | null
  gender: string | null
}

/** Creates the account and returns the session token to set as a cookie. */
export async function createPatientAccount(env: Env, input: PatientRegistration): Promise<string> {
  const session = await newSession(env, input.id)
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO users (id, email, name, role, created_at, updated_at)
       VALUES (?, ?, ?, 'patient', unixepoch(), unixepoch())`,
    ).bind(input.id, input.email, input.fullName),
    env.DB.prepare(
      `INSERT INTO auth_credentials (user_id, email, password_hash, created_at)
       VALUES (?, ?, ?, unixepoch())`,
    ).bind(input.id, input.email, input.passwordHash),
    env.DB.prepare(
      `INSERT INTO patient_profiles (user_id, full_name, phone, gender, age)
       VALUES (?, ?, ?, ?, ?)`,
    ).bind(input.id, input.fullName, input.phone, input.gender, input.age),
    session.statement,
  ])
  return session.token
}

export interface DoctorRegistration {
  id: string
  fullName: string
  email: string
  passwordHash: string
  phone: string | null
  specialtyId: string
  specialization: string
  qualification: string
  experienceYears: number
  consultationFee: number
  clinicName: string
  clinicAddress: string
  picture: string | null
}

/** Mon–Sat 09:00–13:00 and 17:00–20:00, so a new doctor is bookable at once. */
const DEFAULT_AVAILABILITY = [1, 2, 3, 4, 5, 6].flatMap((weekday) => [
  { weekday, startTime: '09:00', endTime: '13:00' },
  { weekday, startTime: '17:00', endTime: '20:00' },
])

/** Creates the account, clinic and profile, and returns the session token. */
export async function createDoctorAccount(env: Env, input: DoctorRegistration): Promise<string> {
  const doctorId = `doc-${crypto.randomUUID().slice(0, 12)}`
  const hospitalId = `clinic-${crypto.randomUUID().slice(0, 12)}`
  const session = await newSession(env, input.id)
  const statements: D1PreparedStatement[] = [
    env.DB.prepare(
      `INSERT INTO users (id, email, name, picture, role, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'doctor', unixepoch(), unixepoch())`,
    ).bind(input.id, input.email, input.fullName, input.picture),
    env.DB.prepare(
      `INSERT INTO auth_credentials (user_id, email, password_hash, created_at)
       VALUES (?, ?, ?, unixepoch())`,
    ).bind(input.id, input.email, input.passwordHash),
    // The clinic is created from the registration form, so discovery works
    // without any manual data entry.
    env.DB.prepare(
      `INSERT INTO hospitals (
         id, name, tagline, about, address_line, locality, city, state, pincode,
         latitude, longitude, phone, is_demo, created_at
       )
       VALUES (?, ?, 'Clinic registered through MediQueue',
               'Clinic details supplied by the doctor account at registration.',
               ?, 'Bhubaneswar', 'Bhubaneswar', 'Odisha', '751001',
               20.2961, 85.8245, ?, 0, unixepoch())`,
    ).bind(hospitalId, input.clinicName, input.clinicAddress, input.phone),
    env.DB.prepare(
      `INSERT INTO hospital_specialties (hospital_id, specialty_id) VALUES (?, ?)`,
    ).bind(hospitalId, input.specialtyId),
    env.DB.prepare(
      `INSERT INTO doctor_profiles (
         id, user_id, hospital_id, specialty_id, name, specialization, qualification,
         experience_years, consultation_fee, phone, picture, room_number, slot_minutes,
         is_demo, created_at
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'OPD', 15, 0, unixepoch())`,
    ).bind(
      doctorId,
      input.id,
      hospitalId,
      input.specialtyId,
      input.fullName,
      input.specialization,
      input.qualification,
      input.experienceYears,
      input.consultationFee,
      input.phone,
      input.picture,
    ),
  ]

  for (const block of DEFAULT_AVAILABILITY) {
    statements.push(
      env.DB.prepare(
        `INSERT INTO doctor_availability (id, doctor_id, weekday, start_time, end_time)
         VALUES (?, ?, ?, ?, ?)`,
      ).bind(crypto.randomUUID(), doctorId, block.weekday, block.startTime, block.endTime),
    )
  }

  statements.push(session.statement)
  await env.DB.batch(statements)

  // Every new doctor automatically receives five demo queue entries.
  try {
    await resolveDemoQueueSession(env, { id: doctorId, hospitalId })
  } catch {
    // The queue view will initialize them on first open if this fails.
  }

  return session.token
}

/** Reset links are short-lived and single-use. */
export const PASSWORD_RESET_TTL_SECONDS = 30 * 60

/**
 * Replaces any outstanding reset token for the account and returns the raw
 * token. Only its SHA-256 hash is written to D1.
 */
export async function createPasswordReset(
  env: Env,
  userId: string,
): Promise<{ token: string; expiresAt: number }> {
  const token = newSessionToken()
  const tokenHash = await hashSessionToken(token)
  const now = unixNow()
  const expiresAt = now + PASSWORD_RESET_TTL_SECONDS

  await env.DB.batch([
    env.DB.prepare('DELETE FROM password_reset_tokens WHERE user_id = ? AND used_at IS NULL').bind(
      userId,
    ),
    env.DB.prepare('DELETE FROM password_reset_tokens WHERE expires_at <= ?').bind(now),
    env.DB.prepare(
      `INSERT INTO password_reset_tokens (token_hash, user_id, expires_at, created_at)
       VALUES (?, ?, ?, ?)`,
    ).bind(tokenHash, userId, expiresAt, now),
  ])

  return { token, expiresAt }
}

/** Resolves an unused, unexpired reset token to the account it belongs to. */
export async function findPasswordReset(
  env: Env,
  token: string,
): Promise<{ userId: string; role: string | null } | null> {
  const tokenHash = await hashSessionToken(token)
  const row = await env.DB.prepare(
    `SELECT t.user_id, u.role
       FROM password_reset_tokens t
       JOIN users u ON u.id = t.user_id
      WHERE t.token_hash = ? AND t.used_at IS NULL AND t.expires_at > ?`,
  )
    .bind(tokenHash, unixNow())
    .first<{ user_id: string; role: string | null }>()
  return row ? { userId: row.user_id, role: row.role } : null
}

/**
 * Atomically claims the token, stores the new password hash and invalidates
 * every existing session for that account. A second use returns false.
 */
export async function consumePasswordReset(
  env: Env,
  token: string,
  userId: string,
  passwordHash: string,
): Promise<boolean> {
  const tokenHash = await hashSessionToken(token)
  const now = unixNow()
  const claimed = await env.DB.prepare(
    `UPDATE password_reset_tokens
        SET used_at = ?
      WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?`,
  )
    .bind(now, tokenHash, now)
    .run()

  if (claimed.meta.changes !== 1) return false

  await env.DB.batch([
    env.DB.prepare('UPDATE auth_credentials SET password_hash = ? WHERE user_id = ?').bind(
      passwordHash,
      userId,
    ),
    env.DB.prepare('DELETE FROM auth_sessions WHERE user_id = ?').bind(userId),
    env.DB.prepare(
      'DELETE FROM password_reset_tokens WHERE user_id = ? AND token_hash <> ? AND used_at IS NULL',
    ).bind(userId, tokenHash),
  ])
  return true
}
