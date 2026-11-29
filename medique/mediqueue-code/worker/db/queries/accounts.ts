import { and, asc, eq, isNull } from 'drizzle-orm'

import type { DoctorSummary, PatientProfile } from '../../../shared/api'
import type { AuthIdentity } from '../../env'
import type { Db } from '../client'
import { toDoctorSummary, unixNow } from '../mappers'
import { doctorProfiles, hospitals, patientProfiles, users } from '../schema'
import type { UserRow } from '../schema'

export async function ensureUserRecord(db: Db, user: AuthIdentity): Promise<UserRow> {
  const existing = await db.select().from(users).where(eq(users.id, user.sub)).get()
  const name = user.name ?? null
  const email = user.email ?? null
  // The stored row is authoritative for the picture. The session identity can
  // still carry the value from before a removal, so falling back to it here
  // would write a removed picture straight back into the account.
  const picture = existing ? existing.picture : (user.picture ?? null)

  if (existing) {
    if (name !== existing.name || email !== existing.email || picture !== existing.picture) {
      await db
        .update(users)
        .set({ name, email, picture, updatedAt: unixNow() })
        .where(eq(users.id, user.sub))
      return { ...existing, name, email, picture }
    }
    return existing
  }

  await db
    .insert(users)
    .values({ id: user.sub, name, email, picture, role: null })
    .onConflictDoNothing()

  const created = await db.select().from(users).where(eq(users.id, user.sub)).get()
  return (
    created ?? {
      id: user.sub,
      name,
      email,
      picture,
      role: null,
      emailVerified: false,
      createdAt: 0,
      updatedAt: 0,
    }
  )
}

export async function setUserRole(db: Db, userId: string, role: 'patient' | 'doctor'): Promise<void> {
  await db.update(users).set({ role, updatedAt: unixNow() }).where(eq(users.id, userId))
}

export async function getPatientProfile(db: Db, userId: string): Promise<PatientProfile | null> {
  const row = await db
    .select()
    .from(patientProfiles)
    .where(eq(patientProfiles.userId, userId))
    .get()
  if (!row) return null
  return {
    fullName: row.fullName,
    phone: row.phone,
    gender: row.gender,
    age: row.age,
    dateOfBirth: row.dateOfBirth,
    bloodGroup: row.bloodGroup,
    address: row.address,
  }
}

export async function upsertPatientProfile(
  db: Db,
  userId: string,
  values: {
    fullName: string
    phone?: string | null
    gender?: string | null
    age?: number | null
    dateOfBirth?: string | null
    bloodGroup?: string | null
    address?: string | null
  },
): Promise<void> {
  const payload = {
    fullName: values.fullName,
    phone: values.phone ?? null,
    gender: values.gender ?? null,
    age: values.age ?? null,
    dateOfBirth: values.dateOfBirth ?? null,
    bloodGroup: values.bloodGroup ?? null,
    address: values.address ?? null,
  }
  await db
    .insert(patientProfiles)
    .values({ userId, ...payload })
    .onConflictDoUpdate({ target: patientProfiles.userId, set: payload })
}

export async function getDoctorForUser(db: Db, userId: string): Promise<DoctorSummary | null> {
  const row = await db
    .select({ doctor: doctorProfiles, hospital: hospitals })
    .from(doctorProfiles)
    .innerJoin(hospitals, eq(doctorProfiles.hospitalId, hospitals.id))
    .where(eq(doctorProfiles.userId, userId))
    .get()
  return row ? toDoctorSummary(row.doctor, row.hospital) : null
}

export async function listClaimableDoctors(db: Db): Promise<DoctorSummary[]> {
  const rows = await db
    .select({ doctor: doctorProfiles, hospital: hospitals })
    .from(doctorProfiles)
    .innerJoin(hospitals, eq(doctorProfiles.hospitalId, hospitals.id))
    .where(
      and(
        isNull(doctorProfiles.userId),
        isNull(doctorProfiles.archivedAt),
        eq(doctorProfiles.isDemo, false),
      ),
    )
    .orderBy(asc(doctorProfiles.name))
  return rows.map((row) => toDoctorSummary(row.doctor, row.hospital))
}

/** Claims an unclaimed demo doctor profile for the signed-in doctor user. */
export async function claimDoctorProfile(db: Db, userId: string, doctorId: string): Promise<boolean> {
  const updated = await db
    .update(doctorProfiles)
    .set({ userId })
    .where(and(eq(doctorProfiles.id, doctorId), isNull(doctorProfiles.userId)))
    .returning({ id: doctorProfiles.id })
  return updated.length > 0
}
