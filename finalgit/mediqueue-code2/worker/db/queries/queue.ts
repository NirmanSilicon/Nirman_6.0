import { and, asc, count, desc, eq, inArray, lt } from 'drizzle-orm'

import type { AppointmentStatus, AppointmentView, DoctorQueueResponse, QueueStats } from '../../../shared/api'
import type { Env } from '../../env'
import { isSlotInPast, timeToMinutes, weekdayOf } from '../../lib/dates'
import { ApiError, badRequest, conflict, notFound } from '../../lib/http'
import type { Db } from '../client'
import { getDb } from '../client'
import { bookingLimits, findIdempotentBooking, saveIdempotentBooking } from './booking-security'
import { getDoctorDetail, slotBelongsToSchedule } from './care'
import { getAppointmentRating, getDoctorRating, listPatientRatings } from './ratings'
import { toDoctorSummary, unixNow } from '../mappers'
import { appointments, doctorProfiles, hospitals } from '../schema'
import type { AppointmentRow, DoctorRow, HospitalRow } from '../schema'

const ACTIVE: AppointmentStatus[] = ['scheduled', 'waiting', 'checked_in', 'in_consultation']
const WAITING: AppointmentStatus[] = ['scheduled', 'waiting', 'checked_in']

type JoinedRow = { appt: AppointmentRow; doctor: DoctorRow; hospital: HospitalRow }

async function queueCounts(db: Db, row: AppointmentRow) {
  const [aheadRows, activeRows] = await Promise.all([
    db
      .select({ n: count() })
      .from(appointments)
      .where(
        and(
          eq(appointments.doctorId, row.doctorId),
          eq(appointments.appointmentDate, row.appointmentDate),
          inArray(appointments.status, ACTIVE),
          lt(appointments.tokenNo, row.tokenNo),
        ),
      ),
    db
      .select({ n: count() })
      .from(appointments)
      .where(
        and(
          eq(appointments.doctorId, row.doctorId),
          eq(appointments.appointmentDate, row.appointmentDate),
          inArray(appointments.status, ACTIVE),
        ),
      ),
  ])
  return { ahead: aheadRows[0]?.n ?? 0, active: activeRows[0]?.n ?? 0 }
}

function toView(row: JoinedRow, queue: { ahead: number; active: number }): AppointmentView {
  const isActive = ACTIVE.includes(row.appt.status as AppointmentStatus)
  return {
    id: row.appt.id,
    tokenNo: row.appt.tokenNo,
    status: row.appt.status as AppointmentStatus,
    appointmentDate: row.appt.appointmentDate,
    slotTime: row.appt.slotTime,
    patientName: row.appt.patientName,
    patientPhone: row.appt.patientPhone,
    reason: row.appt.reason,
    isDemo: row.appt.isDemo,
    doctorId: row.doctor.id,
    doctorName: row.doctor.name,
    specialization: row.doctor.specialization,
    hospitalId: row.hospital.id,
    hospitalName: row.hospital.name,
    hospitalLocality: row.hospital.locality,
    hospitalCity: row.hospital.city,
    createdAt: new Date(row.appt.createdAt * 1000).toISOString(),
    queuePosition: isActive ? queue.ahead + 1 : null,
    queueAhead: isActive ? queue.ahead : null,
    activeInQueue: queue.active,
    rating: null,
  }
}

async function loadJoined(db: Db, appointmentId: string): Promise<JoinedRow | null> {
  const row = await db
    .select({ appt: appointments, doctor: doctorProfiles, hospital: hospitals })
    .from(appointments)
    .innerJoin(doctorProfiles, eq(appointments.doctorId, doctorProfiles.id))
    .innerJoin(hospitals, eq(appointments.hospitalId, hospitals.id))
    .where(eq(appointments.id, appointmentId))
    .get()
  return row ?? null
}

export async function getAppointmentView(db: Db, appointmentId: string): Promise<AppointmentView | null> {
  const row = await loadJoined(db, appointmentId)
  if (!row) return null
  const view = toView(row, await queueCounts(db, row.appt))
  view.rating = await getAppointmentRating(db, appointmentId)
  return view
}

export async function listPatientAppointments(db: Db, userId: string): Promise<AppointmentView[]> {
  const rows = await db
    .select({ appt: appointments, doctor: doctorProfiles, hospital: hospitals })
    .from(appointments)
    .innerJoin(doctorProfiles, eq(appointments.doctorId, doctorProfiles.id))
    .innerJoin(hospitals, eq(appointments.hospitalId, hospitals.id))
    .where(eq(appointments.patientId, userId))
    .orderBy(desc(appointments.appointmentDate), desc(appointments.slotTime))

  const views = await Promise.all(rows.map(async (row) => toView(row, await queueCounts(db, row.appt))))
  const ratings = await listPatientRatings(db, userId)
  for (const view of views) {
    view.rating = ratings.get(view.id) ?? null
  }
  return views
}

export interface BookingInput {
  doctorId: string
  date: string
  slotTime: string
  patientName: string
  patientPhone?: string
  reason?: string
}

export interface BookingSecurityContext {
  idempotencyKey: string
  requestHash: string
  /** Hashed request source; used for the shared-source active cap. */
  sourceHash: string
}

/** Number of bookable slots the doctor's own schedule produces on a date. */
function scheduleCapacity(
  doctor: { availability: Array<{ weekday: number; startTime: string; endTime: string }>; slotMinutes: number },
  date: string,
): number {
  const weekday = weekdayOf(date)
  return doctor.availability
    .filter((block) => block.weekday === weekday)
    .reduce((total, block) => {
      const span = timeToMinutes(block.endTime) - timeToMinutes(block.startTime)
      return total + Math.max(0, Math.floor(span / doctor.slotMinutes))
    }, 0)
}

async function bookedCount(env: Env, doctorId: string, date: string): Promise<number> {
  const row = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM appointments
      WHERE doctor_id = ? AND appointment_date = ? AND is_demo = 0 AND status <> 'cancelled'`,
  )
    .bind(doctorId, date)
    .first<{ n: number }>()
  return row?.n ?? 0
}

async function activeCount(env: Env, patientId: string): Promise<number> {
  const row = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM appointments
      WHERE patient_id = ? AND is_demo = 0
        AND status IN ('scheduled', 'waiting', 'checked_in', 'in_consultation')`,
  )
    .bind(patientId)
    .first<{ n: number }>()
  return row?.n ?? 0
}

async function sourceActiveCount(env: Env, sourceHash: string): Promise<number> {
  const row = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM appointments
      WHERE source_hash = ? AND is_demo = 0
        AND status IN ('scheduled', 'waiting', 'checked_in', 'in_consultation')`,
  )
    .bind(sourceHash)
    .first<{ n: number }>()
  return row?.n ?? 0
}

/**
 * Books a slot and allocates the next token atomically.
 *
 * The INSERT is conditional on every server-side rule: active appointments
 * under the patient limit, confirmed bookings under the schedule capacity, no
 * duplicate booking for this patient/doctor/date, and the slot still free. The
 * token is derived inside the same statement, so concurrent bookings can never
 * share one. The partial unique indexes and the duplicate trigger are the
 * database-level backstop when two requests race.
 */
export async function createAppointment(
  env: Env,
  userId: string,
  input: BookingInput,
  security: BookingSecurityContext,
): Promise<AppointmentView> {
  const db = getDb(env)
  const doctor = await getDoctorDetail(db, input.doctorId)
  if (!doctor) throw notFound('Doctor not found')

  if (!slotBelongsToSchedule(doctor, input.date, input.slotTime)) {
    throw badRequest('That time is not part of this doctor’s schedule', 'invalid_slot')
  }
  if (isSlotInPast(input.date, input.slotTime)) {
    throw badRequest('That time has already passed — pick a later slot', 'slot_in_past')
  }

  const capacity = scheduleCapacity(doctor, input.date)
  if (capacity <= 0) {
    throw conflict('Sorry, this doctor has no available slots on this date. Please choose another date.', 'capacity_full')
  }
  const limits = bookingLimits(env)
  const activeLimit = limits.maxActiveAppointments
  const sourceActiveLimit = limits.sourceActiveLimit

  const id = crypto.randomUUID()
  const now = unixNow()

  const results = await (async () => {
    try {
      return await env.DB.batch([
        env.DB.prepare(
          `INSERT INTO appointments (
             id, doctor_id, hospital_id, patient_id, patient_name, patient_phone,
             appointment_date, slot_time, token_no, status, reason, is_demo,
             source_hash, created_at, updated_at
           )
           SELECT ?, ?, ?, ?, ?, ?, ?, ?,
                  COALESCE((
                    SELECT MAX(token_no) FROM appointments
                     WHERE doctor_id = ? AND appointment_date = ?
                  ), 0) + 1,
                  'scheduled', ?, 0, ?, ?, ?
            WHERE (SELECT COUNT(*) FROM appointments
                    WHERE patient_id = ? AND is_demo = 0
                      AND status IN ('scheduled', 'waiting', 'checked_in', 'in_consultation')) < ?
              AND (SELECT COUNT(*) FROM appointments
                    WHERE doctor_id = ? AND appointment_date = ?
                      AND is_demo = 0 AND status <> 'cancelled') < ?
              AND (SELECT COUNT(*) FROM appointments
                    WHERE source_hash = ? AND is_demo = 0
                      AND status IN ('scheduled', 'waiting', 'checked_in', 'in_consultation')) < ?
              AND NOT EXISTS (SELECT 1 FROM appointments
                    WHERE doctor_id = ? AND appointment_date = ? AND slot_time = ?
                      AND is_demo = 0 AND status <> 'cancelled')
              AND NOT EXISTS (SELECT 1 FROM appointments
                    WHERE patient_id = ? AND doctor_id = ? AND appointment_date = ?
                      AND is_demo = 0 AND status NOT IN ('cancelled', 'rejected', 'no_show'))`,
        ).bind(
          id,
          doctor.id,
          doctor.hospital.id,
          userId,
          input.patientName,
          input.patientPhone?.trim() || null,
          input.date,
          input.slotTime,
          doctor.id,
          input.date,
          input.reason?.trim() || null,
          security.sourceHash,
          now,
          now,
          userId,
          activeLimit,
          doctor.id,
          input.date,
          capacity,
          security.sourceHash,
          sourceActiveLimit,
          doctor.id,
          input.date,
          input.slotTime,
          userId,
          doctor.id,
          input.date,
        ),
        env.DB.prepare('SELECT id FROM appointments WHERE id = ?').bind(id),
      ])
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      if (message.includes('duplicate_active_patient_doctor_date')) {
        throw conflict(
          'You have already booked an appointment with this doctor for this date. You can book this doctor again on another date.',
          'duplicate_booking',
        )
      }
      if (/unique|constraint/i.test(message)) {
        throw conflict('That slot or token was just taken. Please pick another time.', 'slot_taken')
      }
      throw error
    }
  })()

  const inserted = (results[1]?.results?.length ?? 0) > 0
  if (!inserted) {
    const [duplicate, active, booked, sourceActive] = await Promise.all([
      env.DB.prepare(
        `SELECT 1 AS ok FROM appointments
          WHERE patient_id = ? AND doctor_id = ? AND appointment_date = ?
            AND is_demo = 0 AND status <> 'cancelled' LIMIT 1`,
      )
        .bind(userId, doctor.id, input.date)
        .first(),
      activeCount(env, userId),
      bookedCount(env, doctor.id, input.date),
      sourceActiveCount(env, security.sourceHash),
    ])
    if (duplicate) {
      throw conflict(
        'You have already booked an appointment with this doctor for this date. You can book this doctor again on another date.',
        'duplicate_booking',
      )
    }
    if (active >= activeLimit) {
      throw conflict(
        `You already have ${activeLimit} active appointments. Cancel one before booking another.`,
        'booking_limit',
      )
    }
    if (booked >= capacity) {
      throw conflict(
        "Sorry, this doctor's available slots are fully booked. Please choose another date.",
        'capacity_full',
      )
    }
    if (sourceActive >= sourceActiveLimit) {
      throw new ApiError(
        429,
        'source_booking_limit',
        'Too many active bookings have been made from this network. Please try again later or use a different connection.',
      )
    }
    throw conflict('That slot was just booked. Please pick another time.', 'slot_taken')
  }

  const saved = await saveIdempotentBooking(
    env,
    userId,
    security.idempotencyKey,
    security.requestHash,
    id,
  )
  if (!saved) {
    // Another request with this key won the race. Discard this duplicate row
    // and answer with the appointment that request created.
    await env.DB.prepare('DELETE FROM appointments WHERE id = ?').bind(id).run()
    const existing = await findIdempotentBooking(env, userId, security.idempotencyKey)
    if (existing && existing.requestHash === security.requestHash) {
      const view = await getAppointmentView(db, existing.appointmentId)
      if (view) return view
    }
    throw conflict(
      'This booking request was already submitted with different details. Refresh your appointments before trying again.',
      'idempotency_conflict',
    )
  }

  const view = await getAppointmentView(db, id)
  if (!view) throw conflict('Booking could not be completed. Please try again.', 'booking_failed')
  return view
}

export async function cancelOwnAppointment(
  db: Db,
  userId: string,
  appointmentId: string,
): Promise<AppointmentView> {
  const access = await getAppointmentAccess(db, appointmentId)
  if (!access || access.appt.patientId !== userId) throw notFound('Appointment not found')
  if (!['scheduled', 'waiting', 'checked_in'].includes(access.appt.status)) {
    throw conflict('This appointment can no longer be cancelled', 'not_cancellable')
  }
  await db
    .update(appointments)
    .set({ status: 'cancelled', updatedAt: unixNow() })
    .where(eq(appointments.id, appointmentId))
  const view = await getAppointmentView(db, appointmentId)
  if (!view) throw notFound('Appointment not found')
  return view
}

export async function getAppointmentAccess(db: Db, appointmentId: string) {
  const row = await db
    .select({ appt: appointments, doctorUserId: doctorProfiles.userId })
    .from(appointments)
    .innerJoin(doctorProfiles, eq(appointments.doctorId, doctorProfiles.id))
    .where(eq(appointments.id, appointmentId))
    .get()
  return row ?? null
}

export type DoctorAction = 'check-in' | 'start' | 'complete' | 'no-show'

const TRANSITIONS: Record<
  DoctorAction,
  { from: AppointmentStatus[]; to: AppointmentStatus }
> = {
  'check-in': { from: ['scheduled', 'waiting'], to: 'checked_in' },
  start: { from: ['scheduled', 'waiting', 'checked_in'], to: 'in_consultation' },
  complete: { from: ['in_consultation'], to: 'completed' },
  'no-show': { from: ['scheduled', 'waiting', 'checked_in'], to: 'no_show' },
}

export async function applyDoctorAction(
  db: Db,
  doctorId: string,
  appointmentId: string,
  action: DoctorAction,
): Promise<AppointmentView> {
  const row = await db
    .select()
    .from(appointments)
    .where(and(eq(appointments.id, appointmentId), eq(appointments.doctorId, doctorId)))
    .get()
  if (!row) throw notFound('Appointment not found in your queue')

  const transition = TRANSITIONS[action]
  if (!transition.from.includes(row.status as AppointmentStatus)) {
    throw conflict(
      `Cannot ${action} an appointment that is currently "${row.status}"`,
      'invalid_transition',
    )
  }

  const now = unixNow()
  await db
    .update(appointments)
    .set({
      status: transition.to,
      updatedAt: now,
      startedAt: action === 'start' ? now : row.startedAt,
      completedAt: action === 'complete' ? now : row.completedAt,
    })
    .where(eq(appointments.id, appointmentId))

  const view = await getAppointmentView(db, appointmentId)
  if (!view) throw notFound('Appointment not found')
  return view
}

/**
 * Calls the lowest-token patient still waiting. A consultation already in
 * progress must be completed first, so two patients are never called at once.
 */
export async function startNextPatient(
  db: Db,
  doctorId: string,
  date: string,
): Promise<AppointmentView> {
  const inProgress = await db
    .select({ id: appointments.id })
    .from(appointments)
    .where(
      and(
        eq(appointments.doctorId, doctorId),
        eq(appointments.appointmentDate, date),
        eq(appointments.status, 'in_consultation'),
      ),
    )
    .get()
  if (inProgress) {
    throw conflict(
      'Complete the current consultation before calling the next patient.',
      'consultation_in_progress',
    )
  }

  const next = await db
    .select({ id: appointments.id })
    .from(appointments)
    .where(
      and(
        eq(appointments.doctorId, doctorId),
        eq(appointments.appointmentDate, date),
        inArray(appointments.status, WAITING),
      ),
    )
    .orderBy(asc(appointments.tokenNo))
    .get()
  if (!next) throw conflict('No patients are waiting in this queue.', 'queue_empty')

  const now = unixNow()
  await db
    .update(appointments)
    .set({ status: 'in_consultation', startedAt: now, updatedAt: now })
    .where(eq(appointments.id, next.id))

  const view = await getAppointmentView(db, next.id)
  if (!view) throw notFound('Appointment not found')
  return view
}

export async function getDoctorQueue(
  db: Db,
  doctorId: string,
  date: string,
): Promise<DoctorQueueResponse | null> {
  const doctorRow = await db
    .select({ doctor: doctorProfiles, hospital: hospitals })
    .from(doctorProfiles)
    .innerJoin(hospitals, eq(doctorProfiles.hospitalId, hospitals.id))
    .where(eq(doctorProfiles.id, doctorId))
    .get()
  if (!doctorRow) return null

  const rating = await getDoctorRating(db, doctorId)

  const rows = await db
    .select()
    .from(appointments)
    .where(and(eq(appointments.doctorId, doctorId), eq(appointments.appointmentDate, date)))
    .orderBy(asc(appointments.tokenNo))

  const stats: QueueStats = {
    total: rows.length,
    scheduled: 0,
    waiting: 0,
    checkedIn: 0,
    inConsultation: 0,
    completed: 0,
    noShow: 0,
    cancelled: 0,
    lastIssuedToken: rows.reduce((max, row) => Math.max(max, row.tokenNo), 0),
  }

  let position = 0
  const views: AppointmentView[] = []
  for (const row of rows) {
    if (row.status === 'scheduled') stats.scheduled += 1
    if (row.status === 'waiting') stats.waiting += 1
    if (row.status === 'checked_in') stats.checkedIn += 1
    if (row.status === 'in_consultation') stats.inConsultation += 1
    if (row.status === 'completed') stats.completed += 1
    if (row.status === 'no_show') stats.noShow += 1
    if (row.status === 'cancelled') stats.cancelled += 1

    const isActive = ACTIVE.includes(row.status as AppointmentStatus)
    if (isActive) position += 1

    views.push({
      id: row.id,
      tokenNo: row.tokenNo,
      status: row.status as AppointmentStatus,
      appointmentDate: row.appointmentDate,
      slotTime: row.slotTime,
      patientName: row.patientName,
      patientPhone: row.patientPhone,
      reason: row.reason,
      isDemo: row.isDemo,
      doctorId: doctorRow.doctor.id,
      doctorName: doctorRow.doctor.name,
      specialization: doctorRow.doctor.specialization,
      hospitalId: doctorRow.hospital.id,
      hospitalName: doctorRow.hospital.name,
      hospitalLocality: doctorRow.hospital.locality,
      hospitalCity: doctorRow.hospital.city,
      createdAt: new Date(row.createdAt * 1000).toISOString(),
      queuePosition: isActive ? position : null,
      queueAhead: isActive ? position - 1 : null,
      activeInQueue: stats.scheduled + stats.waiting + stats.inConsultation,
      rating: null,
    })
  }

  const serving = rows.find((row) => row.status === 'in_consultation')
  const nextUp = rows.find((row) => WAITING.includes(row.status as AppointmentStatus))

  return {
    date,
    doctor: toDoctorSummary(doctorRow.doctor, doctorRow.hospital, rating.average, rating.count),
    appointments: views,
    stats,
    servingToken: serving?.tokenNo ?? null,
    nextToken: nextUp?.tokenNo ?? null,
  }
}
