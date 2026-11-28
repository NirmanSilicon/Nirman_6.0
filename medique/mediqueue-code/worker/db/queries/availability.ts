import { and, asc, eq, gte, inArray } from 'drizzle-orm'

import type { AvailabilityBlock, DoctorSchedule } from '../../../shared/api'
import type { Env } from '../../env'
import {
  clinicToday,
  formatDateLabel,
  formatSlotTime,
  timeToMinutes,
  weekdayOf,
} from '../../lib/dates'
import { badRequest, conflict, notFound } from '../../lib/http'
import { getDb, type Db } from '../client'
import { appointments, doctorAvailability, doctorProfiles } from '../schema'

/** True when `time` on `date` would still be one of the doctor's generated slots. */
function fitsSchedule(
  blocks: AvailabilityBlock[],
  date: string,
  time: string,
  slotMinutes: number,
): boolean {
  const weekday = weekdayOf(date)
  const target = timeToMinutes(time)
  return blocks
    .filter((block) => block.weekday === weekday)
    .some((block) => {
      const start = timeToMinutes(block.startTime)
      const end = timeToMinutes(block.endTime)
      return (
        target >= start &&
        target + slotMinutes <= end &&
        (target - start) % slotMinutes === 0
      )
    })
}

export async function getDoctorSchedule(
  db: Db,
  doctorId: string,
): Promise<DoctorSchedule | null> {
  const doctor = await db
    .select({ slotMinutes: doctorProfiles.slotMinutes })
    .from(doctorProfiles)
    .where(eq(doctorProfiles.id, doctorId))
    .get()
  if (!doctor) return null

  const availability = await db
    .select({
      weekday: doctorAvailability.weekday,
      startTime: doctorAvailability.startTime,
      endTime: doctorAvailability.endTime,
    })
    .from(doctorAvailability)
    .where(eq(doctorAvailability.doctorId, doctorId))
    .orderBy(asc(doctorAvailability.weekday), asc(doctorAvailability.startTime))

  return { slotMinutes: doctor.slotMinutes, availability }
}

/**
 * Replaces the doctor's whole weekly schedule in one D1 batch.
 *
 * A change is refused while upcoming appointments would fall outside the new
 * hours: those patients already hold a token, so the doctor has to move or
 * cancel them first instead of silently losing the booking.
 */
export async function replaceDoctorSchedule(
  env: Env,
  doctorId: string,
  blocks: AvailabilityBlock[],
): Promise<DoctorSchedule> {
  const db = getDb(env)
  const doctor = await db
    .select({ slotMinutes: doctorProfiles.slotMinutes })
    .from(doctorProfiles)
    .where(eq(doctorProfiles.id, doctorId))
    .get()
  if (!doctor) throw notFound('Doctor not found')

  for (const block of blocks) {
    if (timeToMinutes(block.endTime) - timeToMinutes(block.startTime) < doctor.slotMinutes) {
      throw badRequest(
        `Every block needs at least ${doctor.slotMinutes} minutes to produce a bookable slot`,
        'block_too_short',
      )
    }
  }

  const upcoming = await db
    .select({ date: appointments.appointmentDate, time: appointments.slotTime })
    .from(appointments)
    .where(
      and(
        eq(appointments.doctorId, doctorId),
        gte(appointments.appointmentDate, clinicToday()),
        eq(appointments.isDemo, false),
        inArray(appointments.status, ['scheduled', 'waiting', 'checked_in']),
      ),
    )

  const orphaned = upcoming.filter(
    (row) => !fitsSchedule(blocks, row.date, row.time, doctor.slotMinutes),
  )
  if (orphaned.length > 0) {
    const first = orphaned[0]!
    const example = `${formatDateLabel(first.date)} at ${formatSlotTime(first.time)}`
    throw conflict(
      `${orphaned.length} upcoming appointment${orphaned.length === 1 ? '' : 's'} would fall outside this schedule (for example ${example}). Move or cancel ${orphaned.length === 1 ? 'it' : 'them'} first.`,
      'availability_in_use',
    )
  }

  await env.DB.batch([
    env.DB.prepare('DELETE FROM doctor_availability WHERE doctor_id = ?').bind(doctorId),
    ...blocks.map((block) =>
      env.DB.prepare(
        'INSERT INTO doctor_availability (id, doctor_id, weekday, start_time, end_time) VALUES (?, ?, ?, ?, ?)',
      ).bind(crypto.randomUUID(), doctorId, block.weekday, block.startTime, block.endTime),
    ),
  ])

  const schedule = await getDoctorSchedule(db, doctorId)
  if (!schedule) throw notFound('Doctor not found')
  return schedule
}
