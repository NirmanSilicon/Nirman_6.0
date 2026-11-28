import { Hono } from 'hono'

import { getDb } from '../db/client'
import { getPatientConsultation, listPatientConsultations } from '../db/queries/consultations'
import {
  countUnreadNotifications,
  listPatientNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  notificationThreshold,
  reconcilePatientNotifications,
  reconcileQueueNotifications,
} from '../db/queries/notifications'
import {
  cancelOwnAppointment,
  createAppointment,
  getAppointmentAccess,
  getAppointmentView,
  listPatientAppointments,
} from '../db/queries/queue'
import {
  activeRestriction,
  activeSourceRestriction,
  beginBookingAttempt,
  bookingRequestHash,
  bookingRisk,
  clientIpHash,
  consumeBookingChallenge,
  deleteIdempotentBooking,
  findIdempotentBooking,
  finishBookingAttempt,
  issueBookingChallenge,
  logSecurityEvent,
  recordRateLimitStrike,
  recordSourceRateLimitStrike,
} from '../db/queries/booking-security'
import type { AppEnv } from '../env'
import { ApiError, badRequest, conflict, forbidden, notFound } from '../lib/http'
import { submitRating } from '../db/queries/ratings'
import { bookingSchema, ratingSchema } from '../lib/validation'
import { assertSameOrigin, currentUser, readBody, requirePatientRole } from './helpers'

/** Fields the server owns; a request that sends them is rejected and logged. */
const SERVER_OWNED_FIELDS = [
  'tokenNo',
  'token_no',
  'token',
  'patientId',
  'patient_id',
  'status',
  'isDemo',
  'is_demo',
] as const

const IDEMPOTENCY_PATTERN = /^[A-Za-z0-9_-]{8,128}$/

const router = new Hono<AppEnv>()

/**
 * A patient may browse and keep existing records without verification, but a
 * new appointment requires an address the server has actually confirmed.
 */
async function requireVerifiedPatient(c: Parameters<typeof requirePatientRole>[0]) {
  const user = await requirePatientRole(c)
  if (user.email_verified !== true) {
    throw new ApiError(
      403,
      'email_not_verified',
      'Verify your email address before booking an appointment.',
    )
  }
  return user
}

router.get('/appointments', async (c) => {
  const user = await requirePatientRole(c)
  const appointments = await listPatientAppointments(getDb(c.env), user.sub)
  return c.json({ appointments })
})

/** Issues the short-lived proof-of-request a booking must carry. */
router.get('/booking/challenge', async (c) => {
  const user = await requireVerifiedPatient(c)
  const ipHash = await clientIpHash(c.req.raw, c.env)
  const risk = await bookingRisk(c.env, user.sub, ipHash)
  const challenge = await issueBookingChallenge(c.env, user.sub, risk.requiresAnswer)
  if (risk.requiresAnswer) {
    await logSecurityEvent(c.env, 'booking_verification_required', {
      patientId: user.sub,
      ipHash,
      details: { reasons: risk.reasons },
    })
  }
  return c.json(challenge)
})

router.post('/appointments', async (c) => {
  assertSameOrigin(c)
  const user = await requireVerifiedPatient(c)
  const ipHash = await clientIpHash(c.req.raw, c.env)

  let raw: unknown
  try {
    raw = await c.req.json()
  } catch {
    throw badRequest('Request body must be valid JSON', 'invalid_body')
  }
  if (raw && typeof raw === 'object') {
    const supplied = SERVER_OWNED_FIELDS.filter((field) => field in raw)
    if (supplied.length > 0) {
      await logSecurityEvent(c.env, 'token_manipulation_attempt', {
        patientId: user.sub,
        ipHash,
        details: { fields: supplied },
      })
      throw badRequest(
        'Appointment status and token numbers are assigned by MediQueue, not by the request.',
        'server_owned_field',
      )
    }
  }
  const parsed = bookingSchema.safeParse(raw)
  if (!parsed.success) {
    throw badRequest(parsed.error.issues[0]?.message ?? 'Invalid request body', 'invalid_body')
  }
  const body = parsed.data

  // A filled honeypot is not a patient using the form.
  if (body.website?.trim()) {
    await logSecurityEvent(c.env, 'booking_honeypot_triggered', { patientId: user.sub, ipHash })
    throw badRequest('This booking could not be verified. Please refresh and try again.', 'verification_failed')
  }

  const requestHash = await bookingRequestHash(body)
  const headerKey = c.req.header('Idempotency-Key')?.trim()
  if (headerKey && !IDEMPOTENCY_PATTERN.test(headerKey)) {
    throw badRequest('Idempotency-Key must be 8–128 letters, numbers, dashes or underscores.', 'invalid_body')
  }
  const idempotencyKey = headerKey || `auto-${requestHash}`

  // A retry of the same request returns the appointment it already created.
  const existing = await findIdempotentBooking(c.env, user.sub, idempotencyKey)
  if (existing) {
    if (existing.requestHash !== requestHash) {
      await logSecurityEvent(c.env, 'booking_idempotency_conflict', { patientId: user.sub, ipHash })
      throw conflict(
        'This booking request was already used with different details. Refresh your appointments before trying again.',
        'idempotency_conflict',
      )
    }
    const appointment = await getAppointmentView(getDb(c.env), existing.appointmentId)
    if (appointment && appointment.status !== 'cancelled') {
      return c.json({ appointment }, 200)
    }
    // A cancelled appointment frees the key so the patient can rebook.
    await deleteIdempotentBooking(c.env, user.sub, idempotencyKey)
  }

  const [restriction, sourceRestriction] = await Promise.all([
    activeRestriction(c.env, user.sub),
    activeSourceRestriction(c.env, ipHash),
  ])
  if (restriction.restricted) {
    await logSecurityEvent(c.env, 'booking_blocked_restricted', { patientId: user.sub, ipHash })
    throw new ApiError(
      429,
      'booking_restricted',
      `Too many suspicious booking attempts. Booking is paused for ${restriction.minutesLeft} more minute${restriction.minutesLeft === 1 ? '' : 's'}.`,
    )
  }
  if (sourceRestriction.restricted) {
    await logSecurityEvent(c.env, 'booking_blocked_source_restricted', { patientId: user.sub, ipHash })
    throw new ApiError(
      429,
      'source_restricted',
      `Booking from this network is paused for ${sourceRestriction.minutesLeft} more minute${sourceRestriction.minutesLeft === 1 ? '' : 's'} after a burst of automated requests.`,
    )
  }

  const risk = await bookingRisk(c.env, user.sub, ipHash)
  const attempt = await beginBookingAttempt(c.env, user.sub, ipHash)
  if (!attempt.allowed) {
    if (attempt.reason === 'source_rate') {
      await recordSourceRateLimitStrike(c.env, ipHash, user.sub)
      throw new ApiError(
        429,
        'source_rate_limited',
        'Too many booking attempts from this network. Please wait a minute and try again.',
      )
    }
    await recordRateLimitStrike(c.env, user.sub, ipHash)
    throw new ApiError(
      429,
      'booking_rate_limited',
      'Too many booking attempts. Please wait a minute and try again.',
    )
  }

  try {
    const challenge = await consumeBookingChallenge(
      c.env,
      user.sub,
      body.challengeToken,
      body.challengeAnswer,
    )
    if (!challenge.ok) {
      await finishBookingAttempt(c.env, attempt.attemptId, 'rejected')
      await logSecurityEvent(c.env, 'booking_challenge_failed', {
        patientId: user.sub,
        ipHash,
        details: { failure: challenge.failure, reasons: risk.reasons },
      })
      if (challenge.failure === 'wrong_answer') {
        throw new ApiError(
          403,
          'verification_failed',
          'That answer was not correct. Please try the new verification check.',
        )
      }
      if (risk.requiresAnswer || challenge.failure === 'answer_required') {
        throw new ApiError(
          403,
          'verification_required',
          'Additional verification is required. Please complete the check to continue.',
        )
      }
      throw new ApiError(
        403,
        'verification_required',
        'Your booking verification expired. Please refresh the check and try again.',
      )
    }

    const appointment = await createAppointment(
      c.env,
      user.sub,
      {
        doctorId: body.doctorId,
        date: body.date,
        slotTime: body.slotTime,
        patientName: body.patientName,
        patientPhone: body.patientPhone,
        reason: body.reason,
      },
      { idempotencyKey, requestHash, sourceHash: ipHash },
    )
    await finishBookingAttempt(c.env, attempt.attemptId, 'booked')
    return c.json({ appointment }, 201)
  } catch (error) {
    await finishBookingAttempt(c.env, attempt.attemptId, 'rejected')
    if (error instanceof ApiError) {
      const kinds: Record<string, string> = {
        duplicate_booking: 'booking_duplicate_rejected',
        booking_limit: 'booking_limit_rejected',
        capacity_full: 'booking_capacity_rejected',
        source_booking_limit: 'booking_source_limit_rejected',
        slot_taken: 'booking_slot_conflict',
        idempotency_conflict: 'booking_idempotency_conflict',
      }
      const kind = kinds[error.code]
      if (kind) {
        await logSecurityEvent(c.env, kind, {
          patientId: user.sub,
          ipHash,
          details: { doctorId: body.doctorId, date: body.date, slotTime: body.slotTime },
        })
      }
    }
    throw error
  }
})

router.get('/appointments/:id', async (c) => {
  const user = currentUser(c)
  const db = getDb(c.env)
  const access = await getAppointmentAccess(db, c.req.param('id'))
  if (!access) throw notFound('Appointment not found')

  const isOwner = access.appt.patientId === user.sub
  const isDoctor = access.doctorUserId === user.sub
  if (!isOwner && !isDoctor) throw forbidden('This appointment belongs to another account')

  const appointment = await getAppointmentView(db, access.appt.id)
  return c.json({ appointment })
})

router.post('/appointments/:id/cancel', async (c) => {
  assertSameOrigin(c)
  const user = currentUser(c)
  const appointment = await cancelOwnAppointment(getDb(c.env), user.sub, c.req.param('id'))
  // A cancellation frees a place in the queue, so patients behind may now be
  // within the alert threshold.
  await reconcileQueueNotifications(c.env, appointment.doctorId, appointment.appointmentDate)
  return c.json({ appointment })
})

router.post('/appointments/:id/rating', async (c) => {
  assertSameOrigin(c)
  const user = await requirePatientRole(c)
  const body = await readBody(c, ratingSchema)
  const result = await submitRating(c.env, user.sub, c.req.param('id'), body.rating)
  return c.json(result, 201)
})

router.get('/consultations', async (c) => {
  const user = await requirePatientRole(c)
  const consultations = await listPatientConsultations(getDb(c.env), user.sub)
  return c.json({ consultations })
})

router.get('/consultations/:id', async (c) => {
  const user = await requirePatientRole(c)
  const consultation = await getPatientConsultation(getDb(c.env), user.sub, c.req.param('id'))
  return c.json({ consultation })
})

router.get('/notifications', async (c) => {
  const user = await requirePatientRole(c)
  // Recompute from the live queue before answering, so a notification exists
  // as soon as the prerequisite queue change has happened.
  await reconcilePatientNotifications(c.env, user.sub)
  const db = getDb(c.env)
  const [notifications, unreadCount] = await Promise.all([
    listPatientNotifications(db, user.sub),
    countUnreadNotifications(db, user.sub),
  ])
  return c.json({ notifications, unreadCount, threshold: notificationThreshold(c.env) })
})

router.post('/notifications/read-all', async (c) => {
  assertSameOrigin(c)
  const user = await requirePatientRole(c)
  await markAllNotificationsRead(getDb(c.env), user.sub)
  return c.json({ ok: true })
})

router.post('/notifications/:id/read', async (c) => {
  assertSameOrigin(c)
  const user = await requirePatientRole(c)
  await markNotificationRead(getDb(c.env), user.sub, c.req.param('id'))
  return c.json({ ok: true })
})

export default router
