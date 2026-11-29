import { and, asc, count, desc, eq, inArray, isNotNull, isNull } from 'drizzle-orm'

import type {
  AppointmentStatus,
  QueueNotificationKind,
  QueueNotificationView,
} from '../../../shared/api'
import type { Env } from '../../env'
import { clinicToday } from '../../lib/dates'
import { notFound } from '../../lib/http'
import type { Db } from '../client'
import { getDb } from '../client'
import { unixNow } from '../mappers'
import { appointments, doctorProfiles, queueNotifications } from '../schema'

/**
 * Statuses that still stand between a patient and the doctor. A patient in
 * consultation has already been called, so they no longer count as "ahead";
 * that is exactly the event that moves the next patient's alert along.
 */
const AHEAD_STATUSES: AppointmentStatus[] = ['scheduled', 'waiting', 'checked_in']

/** Statuses that can still receive a "your turn is approaching" alert. */
const NOTIFIABLE_STATUSES: AppointmentStatus[] = ['scheduled', 'waiting', 'checked_in']

const DEFAULT_THRESHOLD = 2

/** Configurable patients-ahead threshold; invalid or missing values fall back. */
export function notificationThreshold(env: Env): number {
  const raw = Number.parseInt(env.QUEUE_ALERT_THRESHOLD ?? '', 10)
  return Number.isFinite(raw) && raw >= 0 && raw <= 10 ? raw : DEFAULT_THRESHOLD
}

function messageFor(kind: QueueNotificationKind, ahead: number, doctorName: string, tokenNo: number) {
  if (kind === 'next') {
    return {
      title: 'Please get ready!',
      message: `You are next in line for ${doctorName}. Please stay near the consultation area for token #${tokenNo}.`,
    }
  }
  return {
    title: 'Your turn is approaching!',
    message: `Only ${ahead} ${ahead === 1 ? 'patient is' : 'patients are'} still waiting ahead of you for ${doctorName}. Please be ready for your consultation.`,
  }
}

/**
 * Rebuilds the alerts that the current queue state justifies.
 *
 * The position is always counted from the live appointments of the same
 * doctor and date: cancelled, completed and no-show rows are excluded, so the
 * alert follows the real queue rather than a fixed token number. Each
 * appointment can produce at most one `approaching` and one `next` row, which
 * makes repeated calls harmless.
 */
export async function reconcileQueueNotifications(
  env: Env,
  doctorId: string,
  date: string,
): Promise<void> {
  const db = getDb(env)
  const rows = await db
    .select({
      id: appointments.id,
      patientId: appointments.patientId,
      tokenNo: appointments.tokenNo,
      status: appointments.status,
    })
    .from(appointments)
    .where(
      and(
        eq(appointments.doctorId, doctorId),
        eq(appointments.appointmentDate, date),
        isNotNull(appointments.patientId),
      ),
    )
    .orderBy(asc(appointments.tokenNo))

  if (rows.length === 0) return

  const doctor = await db
    .select({ name: doctorProfiles.name })
    .from(doctorProfiles)
    .where(eq(doctorProfiles.id, doctorId))
    .get()
  if (!doctor) return

  const threshold = notificationThreshold(env)
  const today = clinicToday()
  const queue = rows.map((row) => ({ ...row, status: row.status as AppointmentStatus }))
  // A same-day booking is only a live position once the doctor's session has
  // actually begun; until then there is no queue progress to report.
  const sessionStarted = queue.some(
    (row) => row.status === 'in_consultation' || row.status === 'completed',
  )
  const statements: D1PreparedStatement[] = []

  for (const row of queue) {
    if (!row.patientId) continue
    if (!NOTIFIABLE_STATUSES.includes(row.status)) continue
    // A scheduled booking is not a live queue position until its day has come
    // and the doctor has started seeing patients.
    if (row.status === 'scheduled' && !(date === today && sessionStarted)) continue

    const ahead = queue.filter(
      (other) => other.tokenNo < row.tokenNo && AHEAD_STATUSES.includes(other.status),
    ).length
    if (ahead > threshold) continue

    const kind: QueueNotificationKind = ahead === 0 ? 'next' : 'approaching'
    const { title, message } = messageFor(kind, ahead, doctor.name, row.tokenNo)

    statements.push(
      env.DB.prepare(
        `INSERT INTO queue_notifications (
           id, patient_id, appointment_id, doctor_id, doctor_name, token_no,
           kind, title, message, queue_ahead, appointment_status, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO NOTHING`,
      ).bind(
        `${row.id}:${kind}`,
        row.patientId,
        row.id,
        doctorId,
        doctor.name,
        row.tokenNo,
        kind,
        title,
        message,
        ahead,
        row.status,
        unixNow(),
      ),
    )
  }

  if (statements.length > 0) await env.DB.batch(statements)
}

/** Reconciles every live queue the patient is currently part of. */
export async function reconcilePatientNotifications(env: Env, patientId: string): Promise<void> {
  const db = getDb(env)
  const rows = await db
    .select({
      doctorId: appointments.doctorId,
      date: appointments.appointmentDate,
    })
    .from(appointments)
    .where(
      and(
        eq(appointments.patientId, patientId),
        inArray(appointments.status, NOTIFIABLE_STATUSES),
      ),
    )

  const sessions = new Map<string, { doctorId: string; date: string }>()
  for (const row of rows) {
    sessions.set(`${row.doctorId}|${row.date}`, row)
  }
  for (const session of sessions.values()) {
    await reconcileQueueNotifications(env, session.doctorId, session.date)
  }
}

function toView(row: typeof queueNotifications.$inferSelect): QueueNotificationView {
  return {
    id: row.id,
    appointmentId: row.appointmentId,
    doctorId: row.doctorId,
    doctorName: row.doctorName,
    tokenNo: row.tokenNo,
    kind: row.kind as QueueNotificationKind,
    title: row.title,
    message: row.message,
    queueAhead: row.queueAhead,
    appointmentStatus: row.appointmentStatus as AppointmentStatus,
    createdAt: new Date(row.createdAt * 1000).toISOString(),
    read: row.readAt !== null,
  }
}

/** The signed-in patient's notifications, newest first. */
export async function listPatientNotifications(
  db: Db,
  patientId: string,
): Promise<QueueNotificationView[]> {
  const rows = await db
    .select()
    .from(queueNotifications)
    .where(eq(queueNotifications.patientId, patientId))
    .orderBy(desc(queueNotifications.createdAt), desc(queueNotifications.id))
    .limit(50)
  return rows.map(toView)
}

export async function countUnreadNotifications(db: Db, patientId: string): Promise<number> {
  const rows = await db
    .select({ n: count() })
    .from(queueNotifications)
    .where(and(eq(queueNotifications.patientId, patientId), isNull(queueNotifications.readAt)))
  return rows[0]?.n ?? 0
}

/** Only the owner can mark a notification; anything else is a 404. */
export async function markNotificationRead(
  db: Db,
  patientId: string,
  notificationId: string,
): Promise<void> {
  const updated = await db
    .update(queueNotifications)
    .set({ readAt: unixNow() })
    .where(
      and(
        eq(queueNotifications.id, notificationId),
        eq(queueNotifications.patientId, patientId),
      ),
    )
    .returning({ id: queueNotifications.id })
  if (updated.length === 0) throw notFound('Notification not found')
}

export async function markAllNotificationsRead(db: Db, patientId: string): Promise<void> {
  await db
    .update(queueNotifications)
    .set({ readAt: unixNow() })
    .where(
      and(eq(queueNotifications.patientId, patientId), isNull(queueNotifications.readAt)),
    )
}
