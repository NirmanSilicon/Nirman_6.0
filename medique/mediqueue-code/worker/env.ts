import type { AuthMethod } from '../shared/api'

/** The identity resolved from a MediQueue session. */
export interface AuthIdentity {
  sub: string
  name?: string | null
  email?: string | null
  picture?: string | null
  email_verified?: boolean
}

export interface Env {
  DB: D1Database
  ASSETS?: Fetcher
  /** Canonical public origin, used for links and the CSRF check. */
  APP_ORIGIN: string
  /** 'true' only in local development: enables the labelled demo sign-in. */
  DEV_AUTH?: string
  /** SMTP2GO HTTPS API key for verification and password-reset emails. */
  SMTP2GO_API_KEY?: string
  /** Verified sender, for example "MediQueue <no-reply@example.com>". */
  SMTP2GO_SENDER?: string
  /** Patients ahead that trigger a queue notification. Defaults to 2. */
  QUEUE_ALERT_THRESHOLD?: string
  /** Booking attempts allowed per patient per rolling minute. Defaults to 3. */
  BOOKING_ATTEMPTS_PER_MINUTE?: string
  /** Confirmed active appointments allowed per patient. Defaults to 5. */
  MAX_ACTIVE_APPOINTMENTS?: string
  /** Minutes an account is paused after repeated abuse. Defaults to 10. */
  BOOKING_RESTRICTION_MINUTES?: string
  /** Booking attempts from one source per rolling minute. Defaults to 12. */
  BOOKING_SOURCE_ATTEMPTS_PER_MINUTE?: string
  /** Booking attempts from one source per rolling 10 minutes. Defaults to 30. */
  BOOKING_SOURCE_ATTEMPTS_PER_10_MINUTES?: string
  /** Confirmed active appointments one source may hold. Defaults to 20. */
  BOOKING_SOURCE_ACTIVE_LIMIT?: string
  /** Minutes a source is paused after persistent multi-account abuse. Defaults to 5. */
  BOOKING_SOURCE_RESTRICTION_MINUTES?: string
}

export type AppEnv = {
  Bindings: Env
  Variables: {
    user: AuthIdentity | null
    authMethod: AuthMethod | null
  }
}
