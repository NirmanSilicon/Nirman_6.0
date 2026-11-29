import { ArrowRight, Clock3, KeyRound, MailCheck, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { AuthActionLink, AuthShell } from '@/components/layout/AuthShell'
import { AuthCard } from '@/components/layout/AuthCard'
import { Button } from '@/components/ui/Button'
import { ErrorNote, Spinner } from '@/components/ui/Feedback'
import { Field, Input } from '@/components/ui/Field'
import { api } from '@/lib/api'
import { ROLE_LABELS, roleFromParam } from '@/lib/roles'

export function ForgotPasswordPage() {
  const [params] = useSearchParams()
  const role = roleFromParam(params.get('role')) ?? 'patient'
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<{ message: string; devResetUrl?: string } | null>(null)

  async function submit() {
    setBusy(true)
    setError(null)
    try {
      setResult(await api.forgotPassword({ email: email.trim() }))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not request a reset link')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      eyebrow={`${ROLE_LABELS[role]} account recovery`}
      title={
        result ? (
          <>Check your inbox<span className="text-brand">.</span></>
        ) : (
          <>Reset your password<span className="text-brand">.</span></>
        )
      }
      description={
        result
          ? 'If the address belongs to a MediQueue account, a single-use reset link is on its way.'
          : 'Enter the email address on your account. We will send a single-use link that expires in 30 minutes.'
      }
      asideBody="Account recovery should feel uneventful. MediQueue uses single-use links and clears older sessions after a password change."
      asidePoints={[
        { icon: KeyRound, text: 'A single-use reset token, valid for 30 minutes' },
        { icon: ShieldCheck, text: 'Only a hash of the token is stored on the server' },
        { icon: Clock3, text: 'Every older session is signed out after the change' },
      ]}
      action={<AuthActionLink to={`/signin?role=${role}`}>Back to sign in</AuthActionLink>}
      footer={
        <p className="text-center text-[11.5px] text-ink-soft">
          Remembered it?{' '}
          <Link
            to={`/signin?role=${role}`}
            className="font-bold text-brand underline decoration-brand/25 underline-offset-4"
          >
            Sign in as a {ROLE_LABELS[role].toLowerCase()}
          </Link>
        </p>
      }
    >
      <AuthCard>
        {result ? (
          <div className="animate-scale-in">
            <span className="grid h-12 w-12 place-items-center rounded-xl border border-emerald-200/70 bg-emerald-50 text-emerald-700">
              <MailCheck className="h-5 w-5" aria-hidden />
            </span>
            <p className="mt-5 text-[14px] font-extrabold text-brand-dark">Reset request received</p>
            <p className="mt-1.5 text-[12px] leading-relaxed text-ink-soft">{result.message}</p>

            {result.devResetUrl ? (
              <a
                href={result.devResetUrl}
                className="mt-4 inline-flex items-center gap-2 rounded-lg border border-brand/20 bg-brand-soft/60 px-3.5 py-2.5 text-[11.5px] font-bold text-brand transition hover:bg-brand-soft"
              >
                Open the reset link
                <span className="text-[9px] font-extrabold uppercase tracking-[0.08em] text-brand/60">
                  local only
                </span>
              </a>
            ) : null}

            <div className="mt-6 border-t border-line/70 pt-4">
              <Link
                to={`/signin?role=${role}`}
                className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-brand underline decoration-brand/20 underline-offset-4"
              >
                Return to sign in
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2.5 border-b border-line/70 pb-4">
              <span className="grid h-9 w-9 place-items-center rounded-lg border border-brand/10 bg-brand-soft/70 text-brand">
                <KeyRound className="h-4 w-4" aria-hidden />
              </span>
              <div>
                <p className="text-[12.5px] font-extrabold text-brand-dark">Request a secure link</p>
                <p className="mt-0.5 text-[10px] font-semibold text-ink-soft">
                  {ROLE_LABELS[role]} account
                </p>
              </div>
            </div>

            <form
              className="mt-5 space-y-4"
              onSubmit={(event) => {
                event.preventDefault()
                void submit()
              }}
            >
              <Field label="Email address" htmlFor="forgot-email">
                <Input
                  id="forgot-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  placeholder="Enter your account email"
                />
              </Field>
              {error ? <ErrorNote message={error} /> : null}
              <Button type="submit" size="lg" fullWidth disabled={busy || !email.trim()}>
                {busy ? <Spinner /> : null}
                {busy ? 'Sending…' : 'Send reset link'}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Button>
            </form>

            <p className="mt-4 flex items-start gap-2 text-[10.5px] leading-relaxed text-ink-soft">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-aqua" aria-hidden />
              For privacy, the response is the same whether or not an account exists for this
              address.
            </p>
          </>
        )}
      </AuthCard>
    </AuthShell>
  )
}
