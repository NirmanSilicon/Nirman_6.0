import { Hono } from 'hono'

import { getDb } from '../db/client'
import {
  claimDoctorProfile,
  ensureUserRecord,
  getDoctorForUser,
  listClaimableDoctors,
  setUserRole,
} from '../db/queries/accounts'
import { getDoctorSchedule, replaceDoctorSchedule } from '../db/queries/availability'
import { getDoctorConsultation, saveConsultation } from '../db/queries/consultations'
import { reconcileQueueNotifications } from '../db/queries/notifications'
import { applyDoctorAction, getDoctorQueue, startNextPatient } from '../db/queries/queue'
import { ensureDemoQueue, resetDoctorDemoQueue, resolveDemoQueueSession } from '../db/demo-queue'
import type { AppEnv } from '../env'
import { badRequest, conflict, notFound } from '../lib/http'
import {
  availabilitySchema,
  claimDoctorSchema,
  consultationSchema,
  queueNextSchema,
  statusActionSchema,
} from '../lib/validation'
import {
  assertSameOrigin,
  currentUser,
  readBody,
  requireDoctorProfile,
} from './helpers'

const router = new Hono<AppEnv>()

router.get('/doctor/profile', async (c) => {
  const user = currentUser(c)
  const db = getDb(c.env)
  await ensureUserRecord(db, user)
  const doctor = await getDoctorForUser(db, user.sub)
  const claimable = doctor ? [] : await listClaimableDoctors(db)
  return c.json({ doctor, claimable })
})

router.post('/doctor/claim', async (c) => {
  assertSameOrigin(c)
  const user = currentUser(c)
  const body = await readBody(c, claimDoctorSchema)
  const db = getDb(c.env)
  const record = await ensureUserRecord(db, user)

  const existing = await getDoctorForUser(db, record.id)
  if (existing) throw conflict('This account already has a doctor profile', 'already_claimed')
  if (record.role === 'patient') {
    throw conflict('This account is set up as a patient', 'role_locked')
  }

  const claimed = await claimDoctorProfile(db, record.id, body.doctorId)
  if (!claimed) throw conflict('That demo doctor profile was already claimed', 'doctor_taken')

  await setUserRole(db, record.id, 'doctor')
  const doctor = await getDoctorForUser(db, record.id)
  if (doctor) {
    try {
      await resolveDemoQueueSession(c.env, { id: doctor.id, hospitalId: doctor.hospitalId })
    } catch {
      // Initialized lazily on first queue view.
    }
  }
  return c.json({ doctor })
})

router.get('/doctor/queue', async (c) => {
  const doctor = await requireDoctorProfile(c)
  const requested = c.req.query('date')
  if (requested && !/^\d{4}-\d{2}-\d{2}$/.test(requested)) {
    throw badRequest('Use a YYYY-MM-DD date')
  }
  // Without an explicit date the dashboard opens the demo session: five
  // fictional patients in the doctor's first empty queue session, seeded once.
  const session = { id: doctor.id, hospitalId: doctor.hospitalId }
  const date = requested ?? (await resolveDemoQueueSession(c.env, session))
  if (requested) {
    // An explicitly requested, still-empty session can be the demo session.
    await ensureDemoQueue(c.env, session, requested)
  }
  const queue = await getDoctorQueue(getDb(c.env), doctor.id, date)
  if (!queue) throw notFound('Doctor not found')
  return c.json(queue)
})

router.get('/doctor/availability', async (c) => {
  const doctor = await requireDoctorProfile(c)
  const schedule = await getDoctorSchedule(getDb(c.env), doctor.id)
  if (!schedule) throw notFound('Doctor not found')
  return c.json(schedule)
})

router.put('/doctor/availability', async (c) => {
  assertSameOrigin(c)
  const doctor = await requireDoctorProfile(c)
  const body = await readBody(c, availabilitySchema)
  const schedule = await replaceDoctorSchedule(c.env, doctor.id, body.availability)
  return c.json(schedule)
})

router.post('/doctor/queue/reset-demo', async (c) => {
  assertSameOrigin(c)
  const doctor = await requireDoctorProfile(c)
  const date = c.req.query('date')
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw badRequest('Use a YYYY-MM-DD date')
  }
  const sessionDate = await resetDoctorDemoQueue(c.env, doctor.id, date)
  await reconcileQueueNotifications(c.env, doctor.id, sessionDate)
  return c.json({ ok: true })
})

router.post('/doctor/queue/next', async (c) => {
  assertSameOrigin(c)
  const doctor = await requireDoctorProfile(c)
  const body = await readBody(c, queueNextSchema)
  const appointment = await startNextPatient(getDb(c.env), doctor.id, body.date)
  await reconcileQueueNotifications(c.env, doctor.id, body.date)
  return c.json({ appointment })
})

router.post('/doctor/appointments/:id/status', async (c) => {  assertSameOrigin(c)
  const doctor = await requireDoctorProfile(c)
  const body = await readBody(c, statusActionSchema)
  const appointment = await applyDoctorAction(
    getDb(c.env),
    doctor.id,
    c.req.param('id'),
    body.action,
  )
  await reconcileQueueNotifications(c.env, doctor.id, appointment.appointmentDate)
  return c.json({ appointment })
})

router.get('/doctor/appointments/:id/consultation', async (c) => {
  const doctor = await requireDoctorProfile(c)
  const record = await getDoctorConsultation(getDb(c.env), doctor.id, c.req.param('id'))
  return c.json(record)
})

router.post('/doctor/appointments/:id/consultation', async (c) => {
  assertSameOrigin(c)
  const doctor = await requireDoctorProfile(c)
  const body = await readBody(c, consultationSchema)
  const record = await saveConsultation(c.env, doctor, c.req.param('id'), body)
  return c.json(record, 201)
})

export default router
