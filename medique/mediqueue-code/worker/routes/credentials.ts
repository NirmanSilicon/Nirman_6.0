import { eq } from 'drizzle-orm'
import { Hono } from 'hono'
import type { Context } from 'hono'

import type { MeResponse } from '../../shared/api'
import {
  CREDENTIAL_SESSION_COOKIE,
  clearedCredentialSessionCookie,
  clearedDevSessionCookie,
  credentialSessionCookie,
  devAuthConfigured,
  readCookie,
} from '../auth'
import { getDb } from '../db/client'
import {
  consumePasswordReset,
  createPatientAccount,
  createPasswordReset,
  createSession,
  createDoctorAccount,
  deleteSession,
  findCredential,
  findPasswordReset,
  normalizeEmail,
  PASSWORD_RESET_TTL_SECONDS,
} from '../db/queries/credentials'
import { specialties, users } from '../db/schema'
import type { AppEnv, AuthIdentity } from '../env'
import {
  createEmailVerification,
  EMAIL_VERIFICATION_RESEND_SECONDS,
  EMAIL_VERIFICATION_TTL_SECONDS,
  lastEmailVerificationRequest,
  verifyEmailToken,
} from '../db/queries/verification'
import { sendEmailVerification, sendPasswordResetEmail } from '../lib/email'
import { ApiError, badRequest, conflict, isSecureUrl } from '../lib/http'
import { hashPassword, verifyPassword } from '../lib/password'
import {
  doctorRegistrationSchema,
  emailVerificationSchema,
  forgotPasswordSchema,
  loginSchema,
  patientRegistrationSchema,
  resetPasswordSchema,
} from '../lib/validation'
import { buildMe } from './account'
import { assertSameOrigin, readBody } from './helpers'

const router = new Hono<AppEnv>()

const RESET_MESSAGE =
  'If that email has a MediQueue account, a password reset link has been sent. Check your inbox.'

async function requireUnusedEmail(c: Context<AppEnv>, email: string): Promise<void> {
  if (await findCredential(getDb(c.env), email)) {
    throw conflict('That email already has a MediQueue account. Sign in instead.', 'email_in_use')
  }
}

/** Sets the session cookie and returns the signed-in account. */
async function respondWithSession(
  c: Context<AppEnv>,
  token: string,
  user: AuthIdentity,
  status: 200 | 201,
): Promise<Response> {
  c.header('Set-Cookie', credentialSessionCookie(token, isSecureUrl(c.req.url)))
  return c.json<MeResponse>(await buildMe(c, user, 'credentials'), status)
}

router.post('/auth/register/patient', async (c) => {
  assertSameOrigin(c)
  const body = await readBody(c, patientRegistrationSchema)
  const email = normalizeEmail(body.email)
  await requireUnusedEmail(c, email)

  const id = crypto.randomUUID()
  const token = await createPatientAccount(c.env, {
    id,
    fullName: body.fullName,
    email,
    passwordHash: await hashPassword(body.password),
    phone: body.phone?.trim() || null,
    age: body.age ?? null,
    gender: body.gender ?? null,
  })

  const user = { sub: id, name: body.fullName, email, email_verified: false }
  return respondWithSession(c, token, user, 201)
})

router.post('/auth/register/doctor', async (c) => {
  assertSameOrigin(c)
  const body = await readBody(c, doctorRegistrationSchema)
  const email = normalizeEmail(body.email)
  await requireUnusedEmail(c, email)

  const specialty = await getDb(c.env)
    .select({ id: specialties.id, name: specialties.name })
    .from(specialties)
    .where(eq(specialties.id, body.specialtyId))
    .get()
  if (!specialty) throw badRequest('Choose a specialization from the list', 'invalid_specialty')

  const id = crypto.randomUUID()
  const token = await createDoctorAccount(c.env, {
    id,
    fullName: body.fullName,
    email,
    passwordHash: await hashPassword(body.password),
    phone: body.phone?.trim() || null,
    specialtyId: specialty.id,
    specialization: specialty.name,
    qualification: body.qualification,
    experienceYears: body.experienceYears,
    consultationFee: body.consultationFee,
    clinicName: body.clinicName,
    clinicAddress: body.clinicAddress,
    picture: body.picture?.trim() || null,
  })

  const user = {
    sub: id,
    name: body.fullName,
    email,
    picture: body.picture?.trim() || undefined,
    email_verified: false,
  }
  return respondWithSession(c, token, user, 201)
})

router.post('/auth/login', async (c) => {
  assertSameOrigin(c)
  const body = await readBody(c, loginSchema)
  const account = await findCredential(getDb(c.env), body.email)

  if (!account || !(await verifyPassword(body.password, account.passwordHash))) {
    throw new ApiError(401, 'invalid_credentials', 'Email or password is incorrect.')
  }

  // The role is assigned at registration and never changed by a login. A
  // patient credential used on the doctor screen is refused explicitly rather
  // than silently opening the patient dashboard.
  if (body.role && account.role !== body.role) {
    const registered =
      account.role === 'doctor' ? 'Doctor' : account.role === 'patient' ? 'Patient' : null
    if (!registered) {
      throw new ApiError(
        403,
        'role_mismatch',
        'This account has not finished registration. Please create the account again.',
      )
    }
    throw new ApiError(
      403,
      'role_mismatch',
      `This account is registered as a ${registered} account. Please use the ${registered} login.`,
    )
  }

  const token = await createSession(c.env, account.userId)
  const user = {
    sub: account.userId,
    name: account.name ?? undefined,
    email: account.email,
    picture: account.picture ?? undefined,
    email_verified: account.emailVerified,
  }
  return respondWithSession(c, token, user, 200)
})

/**
 * Ends the MediQueue email/password session and the loopback demo session. A
 * stale session of either kind must never resurface as the wrong account later.
 */
router.post('/auth/verify/request', async (c) => {
  assertSameOrigin(c)
  const user = c.get('user')
  if (!user) throw new ApiError(401, 'unauthorized', 'Sign in to verify your email.')

  const db = getDb(c.env)
  const account = await db
    .select({ email: users.email, emailVerified: users.emailVerified, name: users.name })
    .from(users)
    .where(eq(users.id, user.sub))
    .get()
  if (!account) throw new ApiError(401, 'unauthorized', 'Sign in to verify your email.')
  if (account.emailVerified) return c.json({ ok: true, alreadyVerified: true, emailSent: false })
  if (!account.email) {
    throw badRequest('This account has no email address to verify', 'email_missing')
  }

  const last = await lastEmailVerificationRequest(c.env, user.sub)
  const now = Math.floor(Date.now() / 1000)
  if (last !== null && now - last < EMAIL_VERIFICATION_RESEND_SECONDS) {
    throw new ApiError(
      429,
      'verification_rate_limited',
      'A verification email was just sent. Please wait a minute before requesting another.',
    )
  }

  const { token } = await createEmailVerification(c.env, user.sub, account.email)
  // Prefer the origin that served the app in development, so a cloud preview
  // link returns to the preview rather than the developer's localhost.
  const requestOrigin = c.req.header('origin')
  const appOrigin =
    devAuthConfigured(c.env) && requestOrigin ? requestOrigin : c.env.APP_ORIGIN
  const verifyUrl = new URL('/verify-email', new URL(appOrigin).origin)
  verifyUrl.searchParams.set('token', token)

  const result = await sendEmailVerification(c.env, {
    to: account.email,
    name: account.name,
    verifyUrl: verifyUrl.toString(),
    hours: Math.round(EMAIL_VERIFICATION_TTL_SECONDS / 3600),
  })

  if (result === 'sent') {
    return c.json({ ok: true, alreadyVerified: false, emailSent: true })
  }
  if (result === 'not_configured' && devAuthConfigured(c.env)) {
    // Local development has no mail provider; expose the link so the gate can
    // be exercised end to end. Never reached on a deployed site.
    return c.json({
      ok: true,
      alreadyVerified: false,
      emailSent: false,
      devVerifyUrl: verifyUrl.toString(),
    })
  }
  if (result === 'not_configured') {
    throw new ApiError(
      503,
      'email_not_configured',
      'Email verification is not configured on this deployment. Please contact the MediQueue administrator.',
    )
  }
  throw new ApiError(502, 'email_failed', 'The verification email could not be sent. Please try again.')
})

router.post('/auth/verify', async (c) => {
  assertSameOrigin(c)
  const body = await readBody(c, emailVerificationSchema)
  const result = await verifyEmailToken(c.env, body.token)
  if (!result.ok) {
    throw badRequest(
      'This verification link is invalid, expired, or already used. Request a new one.',
      'invalid_verification_token',
    )
  }
  return c.json({ ok: true })
})

router.post('/auth/logout', async (c) => {
  assertSameOrigin(c)
  const cookie = c.req.header('Cookie') ?? null
  const token = readCookie(cookie, CREDENTIAL_SESSION_COOKIE)
  if (token) await deleteSession(c.env, token)

  const secure = isSecureUrl(c.req.url)
  c.header('Set-Cookie', clearedCredentialSessionCookie(secure))
  c.header('Set-Cookie', clearedDevSessionCookie(secure), { append: true })
  return c.json({ ok: true })
})

router.post('/auth/password/forgot', async (c) => {
  assertSameOrigin(c)
  const body = await readBody(c, forgotPasswordSchema)

  // Check configuration before touching the database so an unconfigured
  // deployment fails clearly and does not leave an unusable token behind.
  const mailConfigured = Boolean(c.env.SMTP2GO_API_KEY && c.env.SMTP2GO_SENDER)
  if (!mailConfigured && !devAuthConfigured(c.env)) {
    throw new ApiError(
      503,
      'email_not_configured',
      'Password reset email is not configured on this deployment. Please contact the MediQueue administrator.',
    )
  }

  const account = await findCredential(getDb(c.env), body.email)

  // Always answer the same way so this endpoint cannot be used to discover
  // which email addresses have accounts.
  if (!account) return c.json({ ok: true, message: RESET_MESSAGE })

  const { token } = await createPasswordReset(c.env, account.userId)
  const origin = devAuthConfigured(c.env)
    ? new URL(c.req.url).origin
    : new URL(c.env.APP_ORIGIN).origin
  const resetUrl = new URL('/reset-password', origin)
  resetUrl.searchParams.set('token', token)
  if (account.role) resetUrl.searchParams.set('role', account.role)

  const result = await sendPasswordResetEmail(c.env, {
    to: account.email,
    name: account.name,
    resetUrl: resetUrl.toString(),
    minutes: Math.round(PASSWORD_RESET_TTL_SECONDS / 60),
  })

  if (result === 'sent') return c.json({ ok: true, message: RESET_MESSAGE })

  if (result === 'not_configured' && devAuthConfigured(c.env)) {
    // Local development has no mail provider; expose the link so the flow can
    // still be exercised end to end. Never reached on a deployed site.
    return c.json({ ok: true, message: RESET_MESSAGE, devResetUrl: resetUrl.toString() })
  }

  if (result === 'not_configured') {
    throw new ApiError(
      503,
      'email_not_configured',
      'Password reset email is not configured on this deployment. Please contact the MediQueue administrator.',
    )
  }

  throw new ApiError(
    502,
    'email_failed',
    'The reset email could not be sent. Please try again in a minute.',
  )
})

router.post('/auth/password/reset', async (c) => {
  assertSameOrigin(c)
  const body = await readBody(c, resetPasswordSchema)
  const account = await findPasswordReset(c.env, body.token)
  if (!account) {
    throw badRequest(
      'This reset link is invalid, expired, or already used. Request a new one.',
      'invalid_reset_token',
    )
  }

  const updated = await consumePasswordReset(
    c.env,
    body.token,
    account.userId,
    await hashPassword(body.password),
  )
  if (!updated) {
    throw badRequest(
      'This reset link is invalid, expired, or already used. Request a new one.',
      'invalid_reset_token',
    )
  }

  // Every existing session was invalidated, so clear the browser cookie too.
  const secure = isSecureUrl(c.req.url)
  c.header('Set-Cookie', clearedCredentialSessionCookie(secure))
  c.header('Set-Cookie', clearedDevSessionCookie(secure), { append: true })

  return c.json({ ok: true, role: account.role })
})

export default router
