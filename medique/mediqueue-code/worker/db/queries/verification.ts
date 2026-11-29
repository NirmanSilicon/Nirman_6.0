import { desc, eq } from 'drizzle-orm'

import type { Env } from '../../env'
import { hashSessionToken, newSessionToken } from '../../lib/auth-tokens'
import { getDb } from '../client'
import { emailVerificationTokens, users } from '../schema'

export const EMAIL_VERIFICATION_TTL_SECONDS = 60 * 60 * 24
export const EMAIL_VERIFICATION_RESEND_SECONDS = 60

/**
 * Creates a single-use proof for the address currently on the account. Older
 * unused links are revoked first, so only the newest email can verify.
 */
export async function createEmailVerification(
  env: Env,
  userId: string,
  email: string,
): Promise<{ token: string; expiresAt: number }> {
  const token = newSessionToken()
  const tokenHash = await hashSessionToken(token)
  const expiresAt = Math.floor(Date.now() / 1000) + EMAIL_VERIFICATION_TTL_SECONDS

  await env.DB.batch([
    env.DB.prepare(
      `DELETE FROM email_verification_tokens WHERE user_id = ? AND used_at IS NULL`,
    ).bind(userId),
    env.DB.prepare(
      `INSERT INTO email_verification_tokens
         (token_hash, user_id, email, expires_at, created_at)
       VALUES (?, ?, ?, ?, unixepoch())`,
    ).bind(tokenHash, userId, email, expiresAt),
  ])

  return { token, expiresAt }
}

/** The most recent request time, used to stop verification-email flooding. */
export async function lastEmailVerificationRequest(
  env: Env,
  userId: string,
): Promise<number | null> {
  const row = await getDb(env)
    .select({ createdAt: emailVerificationTokens.createdAt })
    .from(emailVerificationTokens)
    .where(eq(emailVerificationTokens.userId, userId))
    .orderBy(desc(emailVerificationTokens.createdAt))
    .limit(1)
    .get()
  return row?.createdAt ?? null
}

/**
 * Marks the account verified only when the token is unused, unexpired, and was
 * issued for the address still on the account. The account update and token
 * consumption happen in one atomic D1 batch.
 */
export async function verifyEmailToken(
  env: Env,
  token: string,
): Promise<{ ok: true } | { ok: false }> {
  const tokenHash = await hashSessionToken(token)
  const row = await getDb(env)
    .select({
      userId: emailVerificationTokens.userId,
      email: emailVerificationTokens.email,
      expiresAt: emailVerificationTokens.expiresAt,
      usedAt: emailVerificationTokens.usedAt,
    })
    .from(emailVerificationTokens)
    .where(eq(emailVerificationTokens.tokenHash, tokenHash))
    .get()

  if (!row || row.usedAt || row.expiresAt <= Math.floor(Date.now() / 1000)) {
    return { ok: false }
  }

  const results = await env.DB.batch([
    env.DB.prepare(
      `UPDATE users SET email_verified = 1, updated_at = unixepoch()
        WHERE id = ? AND email = ?`,
    ).bind(row.userId, row.email),
    env.DB.prepare(
      `UPDATE email_verification_tokens SET used_at = unixepoch()
        WHERE user_id = ? AND used_at IS NULL`,
    ).bind(row.userId),
  ])

  return (results[0]?.meta.changes ?? 0) > 0 ? { ok: true } : { ok: false }
}

/** True only when the account's stored address has been confirmed. */
export async function isEmailVerified(env: Env, userId: string): Promise<boolean> {
  const row = await getDb(env)
    .select({ emailVerified: users.emailVerified })
    .from(users)
    .where(eq(users.id, userId))
    .get()
  return row?.emailVerified === true
}
