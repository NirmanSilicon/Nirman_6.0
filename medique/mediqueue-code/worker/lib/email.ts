import type { Env } from '../env'

export type EmailResult = 'sent' | 'not_configured' | 'failed'

interface VerificationEmailInput {
  to: string
  name?: string | null
  verifyUrl: string
  hours: number
}

/** Sends the single-use ownership proof used before a patient can book. */
export async function sendEmailVerification(
  env: Env,
  input: VerificationEmailInput,
): Promise<EmailResult> {
  if (!env.SMTP2GO_API_KEY || !env.SMTP2GO_SENDER) return 'not_configured'

  const name = input.name?.trim() || 'there'
  const safeUrl = escapeHtml(input.verifyUrl)
  const text = [
    `Hi ${name},`,
    '',
    'Confirm this email address to finish setting up your MediQueue patient account.',
    `Open this link to verify: ${input.verifyUrl}`,
    '',
    `This link expires in ${input.hours} hours and can be used once.`,
    'If you did not create a MediQueue account, you can ignore this email.',
    '',
    'MediQueue',
  ].join('\n')

  const html = `
    <div style="font-family:system-ui,-apple-system,'Segoe UI',sans-serif;line-height:1.6;color:#123">
      <h2 style="margin:0 0 12px;color:#005b5b">Verify your MediQueue email</h2>
      <p>Hi ${escapeHtml(name)},</p>
      <p>Confirm this email address to finish setting up your MediQueue patient account.</p>
      <p style="margin:24px 0">
        <a href="${safeUrl}" style="display:inline-block;background:#0a7d78;color:#fff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:600">Verify email</a>
      </p>
      <p>This link expires in ${input.hours} hours and can be used once.</p>
      <p>If you did not create a MediQueue account, you can ignore this email.</p>
      <p style="color:#5b7373;font-size:13px">MediQueue</p>
    </div>
  `

  try {
    const response = await fetch(SMTP2GO_ENDPOINT, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'X-Smtp2go-Api-Key': env.SMTP2GO_API_KEY,
      },
      body: JSON.stringify({
        sender: env.SMTP2GO_SENDER,
        to: [input.to],
        subject: 'Verify your MediQueue email',
        html_body: html,
        text_body: text,
      }),
    })

    const payload = (await response.json().catch(() => null)) as {
      data?: { succeeded?: number; failures?: unknown }
    } | null

    if (response.ok && (payload?.data?.succeeded ?? 0) > 0) return 'sent'
    console.error('SMTP2GO rejected a verification email', response.status, payload?.data?.failures)
    return 'failed'
  } catch (error) {
    console.error(
      'SMTP2GO verification request failed',
      error instanceof Error ? error.message : error,
    )
    return 'failed'
  }
}

const SMTP2GO_ENDPOINT = 'https://api.smtp2go.com/v3/email/send'

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * Sends one password-reset email through SMTP2GO's HTTPS API. Workers cannot
 * open raw SMTP sockets, so the JSON API is used instead. The API key and
 * verified sender are Worker secrets; without both, nothing is sent and the
 * caller can fall back to the local development link.
 */
export async function sendPasswordResetEmail(
  env: Env,
  input: { to: string; name?: string | null; resetUrl: string; minutes: number },
): Promise<EmailResult> {
  if (!env.SMTP2GO_API_KEY || !env.SMTP2GO_SENDER) return 'not_configured'

  const name = input.name?.trim() || 'there'
  const safeUrl = escapeHtml(input.resetUrl)
  const text = [
    `Hi ${name},`,
    '',
    'We received a request to reset your MediQueue password.',
    `Open this link to choose a new password: ${input.resetUrl}`,
    '',
    `This link expires in ${input.minutes} minutes and can be used once.`,
    'If you did not request a reset, you can ignore this email.',
    '',
    'MediQueue',
  ].join('\n')

  const html = `
    <div style="font-family:system-ui,-apple-system,'Segoe UI',sans-serif;line-height:1.6;color:#123">
      <h2 style="margin:0 0 12px;color:#005b5b">Reset your MediQueue password</h2>
      <p>Hi ${escapeHtml(name)},</p>
      <p>We received a request to reset your MediQueue password.</p>
      <p style="margin:24px 0">
        <a href="${safeUrl}" style="display:inline-block;background:#0a7d78;color:#fff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:600">Choose a new password</a>
      </p>
      <p>This link expires in ${input.minutes} minutes and can be used once.</p>
      <p>If you did not request a reset, you can ignore this email.</p>
      <p style="color:#5b7373;font-size:13px">MediQueue</p>
    </div>
  `

  try {
    const response = await fetch(SMTP2GO_ENDPOINT, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'X-Smtp2go-Api-Key': env.SMTP2GO_API_KEY,
      },
      body: JSON.stringify({
        sender: env.SMTP2GO_SENDER,
        to: [input.to],
        subject: 'Reset your MediQueue password',
        html_body: html,
        text_body: text,
      }),
    })

    const payload = (await response.json().catch(() => null)) as {
      data?: { succeeded?: number; failures?: unknown }
    } | null

    // SMTP2GO returns HTTP 200 even when delivery is rejected; the payload is
    // authoritative. Never log the recipient address or the reset URL.
    if (response.ok && (payload?.data?.succeeded ?? 0) > 0) return 'sent'
    console.error('SMTP2GO rejected a password-reset email', response.status, payload?.data?.failures)
    return 'failed'
  } catch (error) {
    console.error(
      'SMTP2GO password-reset request failed',
      error instanceof Error ? error.message : error,
    )
    return 'failed'
  }
}
