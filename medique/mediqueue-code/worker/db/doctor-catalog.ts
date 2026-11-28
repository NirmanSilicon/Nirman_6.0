import { eq } from 'drizzle-orm'

import type { Env } from '../env'
import { resolveDemoQueueSession } from './demo-queue'
import { getDb } from './client'
import { unixNow } from './mappers'
import { doctorProfiles, seedMeta, users } from './schema'
import type { DoctorRow } from './schema'

const MARKER_KEY = 'doctor_catalog_fix:v1'
const CANONICAL_NAME = 'Dr. Ankit Patra'

/** Name after the optional title, e.g. "Dr. Ankit Final 123" -> "ankit final 123". */
function withoutTitle(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/^dr\.?\s+/i, '')
    .replace(/\s+/g, ' ')
}

function isAnkitProfile(row: DoctorRow): boolean {
  return !row.isDemo && /^ankit\b/.test(withoutTitle(row.name))
}

/**
 * Keeps exactly one Dr. Ankit Patra profile in the directory.
 *
 * Duplicate listings created by earlier registration/seeding runs are
 * deactivated with `archived_at` rather than deleted, so the accounts that own
 * them and every appointment they hold (tokens, completed visits, history)
 * stay intact. Only a profile that is confirmed to be the same doctor is
 * renamed; nothing is merged across separate authentication accounts.
 *
 * The chosen profile is the claimed one whose name already reads
 * "Ankit Patra" (falling back to the earliest claimed Ankit profile), which is
 * the account the doctor signs in with, so credentials and dashboard are kept.
 */
export async function canonicalizeAnkitProfile(env: Env): Promise<string | null> {
  const marker = await env.DB.prepare('SELECT value FROM seed_meta WHERE key = ?')
    .bind(MARKER_KEY)
    .first<{ value: string }>()
  if (marker) return null

  const db = getDb(env)
  const rows = await db.select().from(doctorProfiles)
  const candidates = rows.filter(isAnkitProfile)

  if (candidates.length === 0) {
    // Nothing to clean up yet. Do not mark the fix as done, so an Ankit
    // profile registered later is still canonicalised on the next start.
    return null
  }

  const score = (row: DoctorRow): number => {
    let value = 0
    if (!row.userId) value += 1000
    if (withoutTitle(row.name) !== 'ankit patra') value += 100
    if (/\b(final|live)\b/.test(withoutTitle(row.name))) value += 10
    return value
  }

  const ranked = [...candidates].sort(
    (a, b) => score(a) - score(b) || a.createdAt - b.createdAt || a.name.localeCompare(b.name),
  )
  const canonical = ranked[0]!

  const now = unixNow()
  await db
    .update(doctorProfiles)
    .set({ name: CANONICAL_NAME })
    .where(eq(doctorProfiles.id, canonical.id))

  if (canonical.userId) {
    const owner = await db.select().from(users).where(eq(users.id, canonical.userId)).get()
    if (owner && /ankit/i.test(owner.name ?? '')) {
      await db
        .update(users)
        .set({ name: CANONICAL_NAME, updatedAt: now })
        .where(eq(users.id, owner.id))
    }
  }

  for (const duplicate of ranked.slice(1)) {
    await db
      .update(doctorProfiles)
      .set({ archivedAt: now })
      .where(eq(doctorProfiles.id, duplicate.id))
  }

  // Open the demo queue session for the canonical doctor once, so its five
  // demo patients exist before the first real booking of that session.
  const hospitalId = canonical.hospitalId
  await resolveDemoQueueSession(env, { id: canonical.id, hospitalId })

  await db
    .insert(seedMeta)
    .values({ key: MARKER_KEY, value: canonical.id, updatedAt: now })
    .onConflictDoUpdate({
      target: seedMeta.key,
      set: { value: canonical.id, updatedAt: now },
    })

  return canonical.id
}

/** True when the profile is still shown in the patient directory. */
export function isDiscoverable(row: DoctorRow): boolean {
  return !row.archivedAt
}

export { CANONICAL_NAME }
