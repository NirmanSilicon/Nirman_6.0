import type { Env } from '../env'
import { unixNow } from './mappers'
import { addDays, clinicToday, weekdayOf } from '../lib/dates'

/**
 * Five fictional patients shown in every doctor's queue so a brand-new clinic
 * demonstrates queue management before its first real booking. They are real
 * rows in `appointments` (never browser-only sample data) with `is_demo = 1`,
 * no `patient_id` and no credentials.
 */
export const DEMO_PATIENTS = [
  'Aarav Sharma',
  'Priya Das',
  'Rohan Patel',
  'Sneha Mishra',
  'Aditya Verma',
] as const

const MARKER_PREFIX = 'demo_queue_seed:'

function markerKey(doctorId: string): string {
  return `${MARKER_PREFIX}${doctorId}`
}

async function getDoctorHospital(env: Env, doctorId: string): Promise<string | null> {
  const row = await env.DB.prepare('SELECT hospital_id FROM doctor_profiles WHERE id = ?')
    .bind(doctorId)
    .first<{ hospital_id: string }>()
  return row?.hospital_id ?? null
}

async function deleteDemoRows(env: Env, doctorId: string, date?: string): Promise<void> {
  if (date) {
    await env.DB.prepare(
      'DELETE FROM appointments WHERE doctor_id = ? AND appointment_date = ? AND is_demo = 1',
    )
      .bind(doctorId, date)
      .run()
  } else {
    await env.DB.prepare('DELETE FROM appointments WHERE doctor_id = ? AND is_demo = 1')
      .bind(doctorId)
      .run()
  }
}

async function seedDemoQueue(
  env: Env,
  doctor: { id: string; hospitalId: string },
  date: string,
): Promise<boolean> {
  const key = markerKey(doctor.id)

  // Already seeded for this doctor: never duplicate.
  const marker = await env.DB.prepare('SELECT value FROM seed_meta WHERE key = ?')
    .bind(key)
    .first<{ value: string }>()
  if (marker) return false

  const demoCount = await env.DB.prepare(
    'SELECT COUNT(*) AS n FROM appointments WHERE doctor_id = ? AND is_demo = 1',
  )
    .bind(doctor.id)
    .first<{ n: number }>()
  if ((demoCount?.n ?? 0) > 0) {
    await env.DB.prepare(
      `INSERT INTO seed_meta (key, value, updated_at)
       VALUES (?, ?, unixepoch())
       ON CONFLICT(key) DO NOTHING`,
    )
      .bind(key, date)
      .run()
    return false
  }

  // Only an empty session can start at token 1. A date that already has
  // bookings keeps its numbering untouched and is skipped.
  const sessionCount = await env.DB.prepare(
    'SELECT COUNT(*) AS n FROM appointments WHERE doctor_id = ? AND appointment_date = ?',
  )
    .bind(doctor.id, date)
    .first<{ n: number }>()
  if ((sessionCount?.n ?? 0) > 0) return false

  const opening = await env.DB.prepare(
    `SELECT start_time FROM doctor_availability
      WHERE doctor_id = ? AND weekday = ?
      ORDER BY start_time LIMIT 1`,
  )
    .bind(doctor.id, weekdayOf(date))
    .first<{ start_time: string }>()

  const slotTime = opening?.start_time ?? '09:00'
  const now = unixNow()

  const statements: D1PreparedStatement[] = DEMO_PATIENTS.map((name, index) =>
    env.DB.prepare(
      `INSERT INTO appointments (
         id, doctor_id, hospital_id, patient_id, patient_name, patient_phone,
         appointment_date, slot_time, token_no, status, reason, is_demo,
         created_at, updated_at
       )
       VALUES (?, ?, ?, NULL, ?, NULL, ?, ?, ?, 'waiting',
               'Fictional demo patient — sample queue entry', 1, ?, ?)`,
    ).bind(
      crypto.randomUUID(),
      doctor.id,
      doctor.hospitalId,
      name,
      date,
      slotTime,
      index + 1,
      now,
      now,
    ),
  )
  statements.push(
    env.DB.prepare(
      `INSERT INTO seed_meta (key, value, updated_at)
       VALUES (?, ?, unixepoch())
       ON CONFLICT(key) DO NOTHING`,
    ).bind(key, date),
  )

  try {
    await env.DB.batch(statements)
    return true
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (/unique|constraint/i.test(message)) return false
    throw error
  }
}

/**
 * The queue session the doctor's dashboard opens on. Seeds the five demo
 * patients once per doctor on the first empty queue session. Demo rows are
 * never mixed into a session that already has real tokens.
 */
export async function resolveDemoQueueSession(
  env: Env,
  doctor: { id: string; hospitalId: string },
): Promise<string> {
  const key = markerKey(doctor.id)
  const marker = await env.DB.prepare('SELECT value FROM seed_meta WHERE key = ?')
    .bind(key)
    .first<{ value: string }>()

  if (marker?.value) {
    if (marker.value >= clinicToday()) return marker.value
    // A demo session whose date has passed would be unbookable for patients.
    // Only fictional rows (is_demo = 1) are removed, then a current session is
    // chosen again; real appointments and their tokens are never touched.
    await env.DB.batch([
      env.DB.prepare(
        'DELETE FROM appointments WHERE doctor_id = ? AND appointment_date = ? AND is_demo = 1',
      ).bind(doctor.id, marker.value),
      env.DB.prepare('DELETE FROM seed_meta WHERE key = ?').bind(key),
    ])
  }

  const today = clinicToday()
  for (let offset = 0; offset < 14; offset += 1) {
    const date = addDays(today, offset)
    const openDay = await env.DB.prepare(
      'SELECT 1 AS ok FROM doctor_availability WHERE doctor_id = ? AND weekday = ? LIMIT 1',
    )
      .bind(doctor.id, weekdayOf(date))
      .first<{ ok: number }>()
    if (!openDay) continue
    const count = await env.DB.prepare(
      'SELECT COUNT(*) AS n FROM appointments WHERE doctor_id = ? AND appointment_date = ?',
    )
      .bind(doctor.id, date)
      .first<{ n: number }>()
    if ((count?.n ?? 0) > 0) continue
    const seeded = await seedDemoQueue(env, doctor, date)
    if (seeded) return date
    const reseeded = await env.DB.prepare('SELECT value FROM seed_meta WHERE key = ?')
      .bind(key)
      .first<{ value: string }>()
    if (reseeded?.value) return reseeded.value
  }

  return today
}

export async function ensureDemoQueue(
  env: Env,
  doctor: { id: string; hospitalId: string },
  date: string,
): Promise<boolean> {
  return seedDemoQueue(env, doctor, date)
}

/**
 * Restores a doctor's five demo patients to their original Waiting state and
 * token numbers. Affects only rows with is_demo = 1 for that doctor.
 */
export async function resetDoctorDemoQueue(
  env: Env,
  doctorId: string,
  date?: string,
): Promise<string> {
  const hospitalId = await getDoctorHospital(env, doctorId)
  if (!hospitalId) throw new Error('Doctor not found')

  // A reset must never leave an old or duplicated demo name behind. Remove
  // anything outside the canonical list, then keep one row per canonical name.
  const namePlaceholders = DEMO_PATIENTS.map(() => '?').join(', ')
  await env.DB.batch([
    env.DB.prepare(
      `DELETE FROM appointments
        WHERE doctor_id = ? AND is_demo = 1 AND patient_name NOT IN (${namePlaceholders})`,
    ).bind(doctorId, ...DEMO_PATIENTS),
    env.DB.prepare(
      `DELETE FROM appointments
        WHERE doctor_id = ? AND is_demo = 1
          AND id NOT IN (
            SELECT MIN(id) FROM appointments
             WHERE doctor_id = ? AND is_demo = 1
             GROUP BY patient_name
          )`,
    ).bind(doctorId, doctorId),
  ])

  // Make sure a demo session exists (seeds one if the doctor has none).
  const sessionDate = await resolveDemoQueueSession(env, { id: doctorId, hospitalId })

  const targetDate = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined

  // Reset every demo row for this doctor (or the requested date).
  if (targetDate) {
    const rows = await env.DB.prepare(
      'SELECT id, patient_name FROM appointments WHERE doctor_id = ? AND appointment_date = ? AND is_demo = 1',
    )
      .bind(doctorId, targetDate)
      .all<{ id: string; patient_name: string }>()
    const statements = rows.results.map((row) => {
      const index = DEMO_PATIENTS.indexOf(row.patient_name as (typeof DEMO_PATIENTS)[number])
      const token = index >= 0 ? index + 1 : null
      return env.DB.prepare(
        `UPDATE appointments
            SET status = 'waiting', token_no = COALESCE(?, token_no),
                started_at = NULL, completed_at = NULL, updated_at = unixepoch()
          WHERE id = ? AND doctor_id = ? AND is_demo = 1`,
      ).bind(token, row.id, doctorId)
    })
    if (statements.length > 0) await env.DB.batch(statements)
  } else {
    const rows = await env.DB.prepare(
      'SELECT id, patient_name FROM appointments WHERE doctor_id = ? AND is_demo = 1',
    )
      .bind(doctorId)
      .all<{ id: string; patient_name: string }>()
    const statements = rows.results.map((row) => {
      const index = DEMO_PATIENTS.indexOf(row.patient_name as (typeof DEMO_PATIENTS)[number])
      const token = index >= 0 ? index + 1 : null
      return env.DB.prepare(
        `UPDATE appointments
            SET status = 'waiting', token_no = COALESCE(?, token_no),
                started_at = NULL, completed_at = NULL, updated_at = unixepoch()
          WHERE id = ? AND doctor_id = ? AND is_demo = 1`,
      ).bind(token, row.id, doctorId)
    })
    if (statements.length > 0) await env.DB.batch(statements)
  }

  // Guarantee exactly five active demo entries.
  const countRow = await env.DB.prepare(
    'SELECT COUNT(*) AS n FROM appointments WHERE doctor_id = ? AND is_demo = 1',
  )
    .bind(doctorId)
    .first<{ n: number }>()
  if ((countRow?.n ?? 0) !== DEMO_PATIENTS.length) {
    await deleteDemoRows(env, doctorId)
    await env.DB.prepare('DELETE FROM seed_meta WHERE key = ?').bind(markerKey(doctorId)).run()
    await resolveDemoQueueSession(env, { id: doctorId, hospitalId })
  }

  return sessionDate
}

export { deleteDemoRows as _deleteDemoRows }
