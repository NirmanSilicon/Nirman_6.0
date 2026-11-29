import { Hono } from 'hono'

import { getDb } from '../db/client'
import {
  getDoctorDetail,
  getHospitalDetail,
  getSlotDays,
  listDoctors,
  listHospitals,
  listSpecialties,
} from '../db/queries/care'
import type { AppEnv } from '../env'
import { clinicToday } from '../lib/dates'
import { parseOrigin } from '../lib/geo'
import { badRequest, notFound } from '../lib/http'

const care = new Hono<AppEnv>()

care.get('/specialties', async (c) => {
  const specialties = await listSpecialties(getDb(c.env))
  return c.json({ specialties })
})

care.get('/hospitals', async (c) => {
  const sortRaw = c.req.query('sort')
  if (sortRaw !== undefined && sortRaw !== 'name' && sortRaw !== 'distance') {
    throw badRequest('`sort` must be `name` or `distance`')
  }

  const hospitals = await listHospitals(getDb(c.env), {
    q: c.req.query('q'),
    specialtyId: c.req.query('specialty'),
    origin: parseOrigin(c.req.query('lat'), c.req.query('lng')),
    sort: sortRaw,
  })
  return c.json({ hospitals })
})

care.get('/hospitals/:id', async (c) => {
  const hospital = await getHospitalDetail(getDb(c.env), c.req.param('id'))
  if (!hospital) throw notFound('Hospital not found')
  return c.json({ hospital })
})

care.get('/doctors', async (c) => {
  const doctors = await listDoctors(getDb(c.env), {
    hospitalId: c.req.query('hospitalId'),
    specialtyId: c.req.query('specialty'),
    q: c.req.query('q'),
  })
  return c.json({ doctors })
})

care.get('/doctors/:id', async (c) => {
  const doctor = await getDoctorDetail(getDb(c.env), c.req.param('id'))
  if (!doctor) throw notFound('Doctor not found')
  return c.json({ doctor })
})

care.get('/doctors/:id/slots', async (c) => {
  const db = getDb(c.env)
  const doctorId = c.req.param('id')
  const from = c.req.query('from') ?? clinicToday()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from)) {
    throw badRequest('Use a YYYY-MM-DD date for `from`')
  }
  const rawDays = Number(c.req.query('days') ?? 7)
  const days = Number.isFinite(rawDays) ? rawDays : 7

  const slotDays = await getSlotDays(db, doctorId, from, days)
  if (!slotDays) throw notFound('Doctor not found')
  const doctor = await getDoctorDetail(db, doctorId)
  return c.json({ from, days: slotDays, doctor })
})

export default care
