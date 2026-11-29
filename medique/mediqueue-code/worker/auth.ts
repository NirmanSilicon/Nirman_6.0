import type { AuthMethod } from '../shared/api'
import { userForSessionToken } from './db/queries/credentials'
import type { AuthIdentity, Env } from './env'
import { SESSION_TTL_SECONDS } from './lib/auth-tokens'

export const DEV_SESSION_COOKIE = 'mq_dev_user'
export const CREDENTIAL_SESSION_COOKIE = 'mq_auth'

export interface ResolvedSession {
  user: AuthIdentity
  method: AuthMethod
}

/**
 * Fixed local-only demo identities. They are seeded into `users` only when the
 * loopback-only demo sign-in is configured, so a deployed database never holds
 * an account the demo cookie could name.
 */
export const DEV_USERS: Record<'patient' | 'doctor', AuthIdentity> = {
  patient: {
    sub: 'dev-patient',
    name: 'Ritika Mohanty',
    email: 'demo.patient@mediqueue.local',
    email_verified: false,
  },
  doctor: {
    sub: 'dev-doctor',
    name: 'Dr. Debasish Nayak',
    email: 'demo.doctor@mediqueue.local',
    email_verified: false,
  },
}

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])

/** True only for `http://localhost`, `http://127.0.0.1` and `http://[::1]`. */
function isLoopbackOrigin(value: string | undefined | null): boolean {
  if (!value) return false
  try {
    const url = new URL(value)
    return url.protocol === 'http:' && LOOPBACK_HOSTS.has(url.hostname)
  } catch {
    return false
  }
}

/**
 * Whether the local demo sign-in is configured at all. Both flags are required:
 * `DEV_AUTH` is only set in the local wrangler config, and the canonical origin
 * must itself be loopback. A deployed environment therefore cannot enable it
 * even if `DEV_AUTH` were set by mistake.
 */
export function devAuthConfigured(env: Env): boolean {
  return env.DEV_AUTH === 'true' && isLoopbackOrigin(env.APP_ORIGIN)
}

/**
 * Whether demo sign-in may be used for this request. The request's own origin
 * must also be loopback, so a demo session cannot be minted or replayed on a
 * preview or production hostname.
 */
export function devAuthEnabled(env: Env, request: Request): boolean {
  return devAuthConfigured(env) && isLoopbackOrigin(new URL(request.url).origin)
}

export function readCookie(header: string | null, name: string): string | null {
  if (!header) return null
  for (const part of header.split(';')) {
    const [rawKey, ...rest] = part.trim().split('=')
    if (rawKey === name) return decodeURIComponent(rest.join('='))
  }
  return null
}

export function devUserForSub(sub: string | null): AuthIdentity | null {
  if (!sub) return null
  return Object.values(DEV_USERS).find((user) => user.sub === sub) ?? null
}

const DEV_SESSION_MAX_AGE = 60 * 60 * 24 * 7

function sessionCookie(name: string, value: string, secure: boolean, maxAge: number): string {
  return [
    `${name}=${value}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
    secure ? 'Secure' : '',
  ]
    .filter(Boolean)
    .join('; ')
}

export function devSessionCookie(sub: string, secure: boolean): string {
  return sessionCookie(DEV_SESSION_COOKIE, encodeURIComponent(sub), secure, DEV_SESSION_MAX_AGE)
}

export function clearedDevSessionCookie(secure: boolean): string {
  return sessionCookie(DEV_SESSION_COOKIE, '', secure, 0)
}

export function credentialSessionCookie(token: string, secure: boolean): string {
  return sessionCookie(CREDENTIAL_SESSION_COOKIE, token, secure, SESSION_TTL_SECONDS)
}

export function clearedCredentialSessionCookie(secure: boolean): string {
  return sessionCookie(CREDENTIAL_SESSION_COOKIE, '', secure, 0)
}

/**
 * Resolves the request's account from the MediQueue email/password session,
 * then (on localhost only) the labelled demo session. There is no external
 * identity provider in this flow.
 */
export async function resolveSession(
  request: Request,
  env: Env,
): Promise<ResolvedSession | null> {
  const credentialToken = readCookie(request.headers.get('Cookie'), CREDENTIAL_SESSION_COOKIE)
  if (credentialToken) {
    const user = await userForSessionToken(env, credentialToken).catch(() => null)
    if (user) return { user, method: 'credentials' }
  }

  if (!devAuthEnabled(env, request)) return null
  const demo = devUserForSub(readCookie(request.headers.get('Cookie'), DEV_SESSION_COOKIE))
  return demo ? { user: demo, method: 'demo' } : null
}

/**
 * Same-origin guard for local development, where the browser may reach the
 * Worker through a proxy with a different scheme or host (for example the
 * HTTPS cloud preview in front of `http://127.0.0.1:8787`). `Sec-Fetch-Site` is
 * browser-set and cannot be forged by page script, so it is trusted first; an
 * explicit Origin header must then match the host that served the request.
 */
function isDevSameOrigin(request: Request): boolean {
  if (request.headers.get('Sec-Fetch-Site') === 'same-origin') return true
  const origin = request.headers.get('Origin')
  if (!origin || origin === 'null') return false
  try {
    return new URL(origin).host === request.headers.get('Host')
  } catch {
    return false
  }
}

/** Production CSRF guard: the browser Origin must be the canonical origin. */
function isCanonicalSameOrigin(request: Request, appOrigin: string): boolean {
  const origin = request.headers.get('Origin')
  if (!origin || origin === 'null') return false
  try {
    return new URL(origin).origin === new URL(appOrigin).origin
  } catch {
    return false
  }
}

/**
 * CSRF guard for state-changing requests. Production uses the canonical origin
 * exactly; local development accepts the origin that served the app, which is
 * what makes the cloud preview usable without weakening deployed security.
 */
export function isTrustedOrigin(request: Request, env: Env): boolean {
  if (devAuthConfigured(env)) return isDevSameOrigin(request)
  return isCanonicalSameOrigin(request, env.APP_ORIGIN)
}
