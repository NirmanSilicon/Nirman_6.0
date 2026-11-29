import { Hono } from 'hono'

import type { AuthMethod, ConfigResponse, MeResponse, Role } from '../../shared/api'
import {
  DEV_USERS,
  clearedDevSessionCookie,
  devAuthEnabled,
  devSessionCookie,
} from '../auth'
import { getDb } from '../db/client'
import {
  ensureUserRecord,
  getDoctorForUser,
  getPatientProfile,
  setUserRole,
  upsertPatientProfile,
} from '../db/queries/accounts'
import { doctorProfiles, users } from '../db/schema'
import type { AppEnv, AuthIdentity } from '../env'
import { badRequest, conflict, isSecureUrl, notFound } from '../lib/http'
import { devSessionSchema, onboardingSchema, patientProfileSchema, profilePictureSchema } from '../lib/validation'
import { assertSameOrigin, currentUser, readBody } from './helpers'
import { eq } from 'drizzle-orm'
import { unixNow } from '../db/mappers'

const account = new Hono<AppEnv>()

export async function buildMe(
  c: Parameters<typeof currentUser>[0],
  user: AuthIdentity,
  method: AuthMethod | null,
): Promise<MeResponse> {
  const db = getDb(c.env)
  const record = await ensureUserRecord(db, user)
  const [patient, doctor] = await Promise.all([
    getPatientProfile(db, record.id),
    getDoctorForUser(db, record.id),
  ])
  return {
    user: {
      sub: record.id,
      name: record.name,
      email: record.email,
      picture: record.picture,
      role: (record.role as Role | null) ?? null,
      emailVerified: record.emailVerified,
    },
    patient,
    doctor,
    authMethod: method,
    devAuth: devAuthEnabled(c.env, c.req.raw),
  }
}

account.get('/config', (c) => {
  const payload: ConfigResponse = {
    devAuth: devAuthEnabled(c.env, c.req.raw),
  }
  return c.json(payload)
})

account.get('/me', async (c) => {
  const user = currentUser(c)
  return c.json(await buildMe(c, user, c.get('authMethod')))
})

account.post('/onboarding', async (c) => {
  assertSameOrigin(c)
  const user = currentUser(c)
  const body = await readBody(c, onboardingSchema)
  const db = getDb(c.env)
  const record = await ensureUserRecord(db, user)

  if (record.role && record.role !== body.role) {
    throw conflict('This account already has the other role', 'role_locked')
  }

  await setUserRole(db, record.id, body.role)

  if (body.role === 'patient') {
    const existing = await getPatientProfile(db, record.id)
    const fullName = body.fullName?.trim() || existing?.fullName || record.name || 'Patient'
    await upsertPatientProfile(db, record.id, {
      fullName,
      phone: body.phone?.trim() || existing?.phone,
      gender: existing?.gender,
      age: existing?.age,
      dateOfBirth: existing?.dateOfBirth,
      bloodGroup: existing?.bloodGroup,
      address: existing?.address,
    })
  }

  return c.json(await buildMe(c, user, c.get('authMethod')))
})

account.patch('/profile', async (c) => {
  assertSameOrigin(c)
  const user = currentUser(c)
  const body = await readBody(c, patientProfileSchema)
  const db = getDb(c.env)
  const record = await ensureUserRecord(db, user)
  if (record.role !== 'patient') {
    throw conflict('Only patient profiles can be edited here', 'not_a_patient')
  }
  await upsertPatientProfile(db, record.id, {
    fullName: body.fullName,
    phone: body.phone || null,
    gender: body.gender || null,
    age: body.age ?? null,
    dateOfBirth: body.dateOfBirth || null,
    bloodGroup: body.bloodGroup || null,
    address: body.address || null,
  })
  return c.json(await buildMe(c, user, c.get('authMethod')))
})

account.post('/profile/picture', async (c) => {
  assertSameOrigin(c)
  const user = currentUser(c)
  const body = await readBody(c, profilePictureSchema)
  const db = getDb(c.env)
  const record = await ensureUserRecord(db, user)

  const raw = body.picture?.trim() ?? null
  const picture = raw ? raw : null

  if (picture) {
    const match = /^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/i.exec(picture)
    if (!match) {
      throw badRequest('Choose a JPG, PNG or WEBP image', 'invalid_image')
    }
    const base64 = match[2] ?? ''
    const bytes = Math.floor((base64.length * 3) / 4)
    if (bytes > 2 * 1024 * 1024) {
      throw badRequest('Image must be 2 MB or smaller', 'image_too_large')
    }
  }

  if (record.role === 'doctor') {
    await db
      .update(doctorProfiles)
      .set({ picture })
      .where(eq(doctorProfiles.userId, record.id))
  }
  await db
    .update(users)
    .set({ picture, updatedAt: unixNow() })
    .where(eq(users.id, record.id))

  return c.json(await buildMe(c, user, c.get('authMethod')))
})

/** Local-only demo session. Disabled unless DEV_AUTH === 'true'. */
account.post('/dev/session', async (c) => {
  if (!devAuthEnabled(c.env, c.req.raw)) throw notFound()
  assertSameOrigin(c)
  const body = await readBody(c, devSessionSchema)
  const demoUser = DEV_USERS[body.role]
  const db = getDb(c.env)
  await ensureUserRecord(db, demoUser)
  c.header('Set-Cookie', devSessionCookie(demoUser.sub, isSecureUrl(c.req.url)))
  return c.json({ ok: true, user: { sub: demoUser.sub, name: demoUser.name } })
})

account.delete('/dev/session', (c) => {
  if (!devAuthEnabled(c.env, c.req.raw)) throw notFound()
  c.header('Set-Cookie', clearedDevSessionCookie(isSecureUrl(c.req.url)))
  return c.json({ ok: true })
})

export default account
