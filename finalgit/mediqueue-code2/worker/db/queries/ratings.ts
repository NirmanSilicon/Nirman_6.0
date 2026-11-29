import { avg, count, eq, inArray } from 'drizzle-orm'

import type { Db } from '../client'
import type { Env } from '../../env'
import { conflict, forbidden, notFound } from '../../lib/http'
import { appointments, doctorProfiles, doctorRatings } from '../schema'
import { unixNow } from '../mappers'

export interface DoctorRatingAggregate {
  average: number | null
  count: number
}

export async function getDoctorRating(db: Db, doctorId: string): Promise<DoctorRatingAggregate> {
  const row = await db
    .select({ average: avg(doctorRatings.rating), count: count() })
    .from(doctorRatings)
    .where(eq(doctorRatings.doctorId, doctorId))
    .get()
  return {
    average: row?.average == null ? null : Number(row.average),
    count: row?.count ?? 0,
  }
}

export async function getDoctorRatings(
  db: Db,
  doctorIds: string[],
): Promise<Map<string, DoctorRatingAggregate>> {
  const result = new Map<string, DoctorRatingAggregate>()
  if (doctorIds.length === 0) return result
  const rows = await db
    .select({ doctorId: doctorRatings.doctorId, average: avg(doctorRatings.rating), count: count() })
    .from(doctorRatings)
    .where(inArray(doctorRatings.doctorId, doctorIds))
    .groupBy(doctorRatings.doctorId)
  for (const row of rows) {
    result.set(row.doctorId, {
      average: row.average == null ? null : Number(row.average),
      count: row.count ?? 0,
    })
  }
  return result
}

export async function getAppointmentRating(db: Db, appointmentId: string): Promise<number | null> {
  const row = await db
    .select({ rating: doctorRatings.rating })
    .from(doctorRatings)
    .where(eq(doctorRatings.appointmentId, appointmentId))
    .get()
  return row?.rating ?? null
}

export async function listPatientRatings(db: Db, userId: string): Promise<Map<string, number>> {
  const rows = await db
    .select({ appointmentId: doctorRatings.appointmentId, rating: doctorRatings.rating })
    .from(doctorRatings)
    .where(eq(doctorRatings.patientId, userId))
  const result = new Map<string, number>()
  for (const row of rows) result.set(row.appointmentId, row.rating)
  return result
}

export async function submitRating(
  env: Env,
  userId: string,
  appointmentId: string,
  rating: number,
): Promise<{ rating: number; doctorRatingAverage: number | null; doctorRatingCount: number }> {
  const { getDb } = await import('../client')
  const db = getDb(env)
  const appt = await db
    .select()
    .from(appointments)
    .where(eq(appointments.id, appointmentId))
    .get()
  if (!appt) throw notFound('Appointment not found')
  if (appt.patientId !== userId) throw forbidden('This appointment belongs to another account')
  if (appt.isDemo) throw forbidden('Demo appointments cannot be rated')
  if (appt.status !== 'completed') {
    throw conflict('Only completed consultations can be rated', 'not_completed')
  }

  const doctor = await db
    .select({ userId: doctorProfiles.userId })
    .from(doctorProfiles)
    .where(eq(doctorProfiles.id, appt.doctorId))
    .get()
  if (doctor?.userId === userId) {
    throw forbidden('You cannot rate your own doctor profile')
  }

  const existing = await db
    .select({ id: doctorRatings.id })
    .from(doctorRatings)
    .where(eq(doctorRatings.appointmentId, appointmentId))
    .get()
  if (existing) throw conflict('This appointment has already been rated', 'already_rated')

  const id = crypto.randomUUID()
  try {
    await env.DB.prepare(
      `INSERT INTO doctor_ratings (id, patient_id, doctor_id, appointment_id, rating, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
      .bind(id, userId, appt.doctorId, appointmentId, rating, unixNow())
      .run()
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (/unique|constraint/i.test(message)) {
      throw conflict('This appointment has already been rated', 'already_rated')
    }
    throw error
  }

  const aggregate = await getDoctorRating(db, appt.doctorId)
  return {
    rating,
    doctorRatingAverage: aggregate.average,
    doctorRatingCount: aggregate.count,
  }
}
