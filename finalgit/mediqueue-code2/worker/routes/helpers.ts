import { eq } from 'drizzle-orm'
import type { Context } from 'hono'
import type { ZodType } from 'zod'

import type { DoctorSummary } from '../../shared/api'
import { isTrustedOrigin } from '../auth'
import { getDb } from '../db/client'
import { getDoctorForUser } from '../db/queries/accounts'
import { users } from '../db/schema'
import type { AppEnv, AuthIdentity } from '../env'
import { ApiError, badRequest, forbidden, unauthorized } from '../lib/http'

export function currentUser(c: Context<AppEnv>): AuthIdentity {
  const user = c.get('user')
  if (!user) throw unauthorized()
  return user
}

/** CSRF guard for state-changing API requests (browser-set headers only). */
export function assertSameOrigin(c: Context<AppEnv>): void {
  if (c.req.method === 'GET' || c.req.method === 'HEAD') return
  if (!isTrustedOrigin(c.req.raw, c.env)) {
    throw forbidden('Request blocked: cross-origin request')
  }
}

export async function readBody<T>(c: Context<AppEnv>, schema: ZodType<T>): Promise<T> {
  let raw: unknown
  try {
    raw = await c.req.json()
  } catch {
    throw badRequest('Request body must be valid JSON')
  }
  const result = schema.safeParse(raw)
  if (!result.success) {
    throw badRequest(result.error.issues[0]?.message ?? 'Invalid request body', 'invalid_body')
  }
  return result.data
}

async function userRole(c: Context<AppEnv>, userId: string): Promise<string | null> {
  const db = getDb(c.env)
  const row = await db.select({ role: users.role }).from(users).where(eq(users.id, userId)).get()
  return row?.role ?? null
}

export async function requirePatientRole(c: Context<AppEnv>): Promise<AuthIdentity> {
  const user = currentUser(c)
  const role = await userRole(c, user.sub)
  if (role === 'doctor') {
    throw forbidden('This action is only available to patient accounts')
  }
  return user
}

export async function requireDoctorProfile(c: Context<AppEnv>): Promise<DoctorSummary> {
  const user = currentUser(c)
  if ((await userRole(c, user.sub)) === 'patient') {
    throw forbidden('The doctor workspace is not available to patient accounts')
  }
  const db = getDb(c.env)
  const doctor = await getDoctorForUser(db, user.sub)
  if (!doctor) {
    throw new ApiError(
      409,
      'no_doctor_profile',
      'Claim a demo doctor profile before opening the doctor workspace',
    )
  }
  return doctor
}
