import { eq } from 'drizzle-orm'

import { DEV_USERS, devAuthConfigured } from '../auth'
import type { Env } from '../env'
import { getDb } from './client'
import { ensureDemoDoctors } from './demo-doctors'
import { canonicalizeAnkitProfile } from './doctor-catalog'
import { resolveDemoQueueSession } from './demo-queue'
import { ensureHospitalCatalog } from './hospital-catalog'
import { patientProfiles, seedMeta, specialties, users } from './schema'

/**
 * Reference data only: specialties are real categories, and hospitals and
 * doctors come exclusively from accounts registered on MediQueue.
 *
 * The version marker also drives a one-time cleanup of the showcase hospitals
 * and doctors that earlier versions seeded. Those rows are identified by their
 * `demo` flag and `hosp-` id prefix, so a registered clinic is never touched.
 */
const SEED_VERSION = 'mediqueue-v6'

const SPECIALTIES = [
  {
    id: 'spec-cardiology',
    name: 'Cardiology',
    description: 'Heart, blood pressure and blood vessel care.',
  },
  {
    id: 'spec-neurology',
    name: 'Neurology',
    description: 'Brain, spine, nerves and headache care.',
  },
  {
    id: 'spec-general-medicine',
    name: 'General Medicine',
    description: 'Fever, infections, diabetes and everyday illness.',
  },
  {
    id: 'spec-orthopaedics',
    name: 'Orthopaedics',
    description: 'Bones, joints, fractures and sports injuries.',
  },
  {
    id: 'spec-paediatrics',
    name: 'Paediatrics',
    description: 'Child health, growth and vaccinations.',
  },
  {
    id: 'spec-dermatology',
    name: 'Dermatology',
    description: 'Skin, hair and nail conditions.',
  },
  {
    id: 'spec-gynaecology',
    name: 'Gynaecology',
    description: 'Women’s health, pregnancy and postnatal care.',
  },
  {
    id: 'spec-ent',
    name: 'ENT',
    description: 'Ear, nose, throat, sinus and hearing care.',
  },
]

const SEEDED_HOSPITALS = `SELECT id FROM hospitals WHERE is_demo = 1 AND id LIKE 'hosp-%'`
const SEEDED_DOCTORS = `SELECT id FROM doctor_profiles WHERE hospital_id IN (${SEEDED_HOSPITALS})`

/** Removes every fictional demo queue entry created by any previous version. */
const DEMO_QUEUE_CLEANUP = [
  `DELETE FROM appointments WHERE is_demo = 1`,
  `DELETE FROM seed_meta WHERE key LIKE 'demo_queue_seed:%'`,
]

/** Removes only the fictional catalogue created by the old showcase seed. */
const CLEANUP = [
  `DELETE FROM appointments WHERE doctor_id IN (${SEEDED_DOCTORS})`,
  `DELETE FROM doctor_availability WHERE doctor_id IN (${SEEDED_DOCTORS})`,
  `DELETE FROM doctor_profiles WHERE hospital_id IN (${SEEDED_HOSPITALS})`,
  `DELETE FROM hospital_specialties WHERE hospital_id IN (${SEEDED_HOSPITALS})`,
  `DELETE FROM hospitals WHERE is_demo = 1 AND id LIKE 'hosp-%'`,
]

/**
 * Demo accounts exist only where the loopback-only demo sign-in is configured.
 * A deployed database therefore contains no `dev-*` account that the demo
 * session path could ever resolve, even if its cookie were replayed there.
 */
async function seedDevIdentities(env: Env): Promise<void> {
  const db = getDb(env)
  await db
    .insert(users)
    .values([
      {
        id: DEV_USERS.patient.sub,
        name: DEV_USERS.patient.name,
        email: DEV_USERS.patient.email,
        role: 'patient',
      },
      {
        id: DEV_USERS.doctor.sub,
        name: DEV_USERS.doctor.name,
        email: DEV_USERS.doctor.email,
        role: 'doctor',
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(patientProfiles)
    .values({
      userId: DEV_USERS.patient.sub,
      fullName: DEV_USERS.patient.name,
      phone: '+91 90000 03001',
      gender: 'female',
      bloodGroup: 'B+',
      address: 'Patia, Bhubaneswar',
    })
    .onConflictDoNothing()
}

let seedPromise: Promise<void> | null = null

/** Idempotent, lazy seeding. Safe to call on every request; runs once per isolate. */
export function ensureSeed(env: Env): Promise<void> {
  seedPromise ??= runSeed(env).catch((error) => {
    seedPromise = null
    throw error
  })
  return seedPromise
}

async function runSeed(env: Env): Promise<void> {
  const db = getDb(env)
  const marker = await db.select().from(seedMeta).where(eq(seedMeta.key, 'seed_version')).get()
  if (marker?.value === SEED_VERSION) return

  await env.DB.batch(CLEANUP.map((statement) => env.DB.prepare(statement)))
  await env.DB.batch(DEMO_QUEUE_CLEANUP.map((statement) => env.DB.prepare(statement)))
  await db.insert(specialties).values(SPECIALTIES).onConflictDoNothing()

  if (devAuthConfigured(env)) {
    await seedDevIdentities(env)
  }

  // Fictional demo doctors for the patient directory, then the one-time
  // duplicate cleanup that leaves a single Dr. Ankit Patra profile.
  await ensureDemoDoctors(env)
  await ensureHospitalCatalog(env)
  await canonicalizeAnkitProfile(env)

  // Every (non-archived) doctor gets exactly five demo queue entries, seeded
  // once. Real appointments and tokens are never touched.
  const doctorRows = await env.DB.prepare(
    'SELECT id, hospital_id FROM doctor_profiles WHERE archived_at IS NULL',
  ).all<{ id: string; hospital_id: string }>()
  for (const row of doctorRows.results) {
    try {
      await resolveDemoQueueSession(env, { id: row.id, hospitalId: row.hospital_id })
    } catch {
      // A doctor without availability simply has no demo session yet.
    }
  }

  await db
    .insert(seedMeta)
    .values({ key: 'seed_version', value: SEED_VERSION })
    .onConflictDoUpdate({
      target: seedMeta.key,
      set: { value: SEED_VERSION, updatedAt: Math.floor(Date.now() / 1000) },
    })
}
