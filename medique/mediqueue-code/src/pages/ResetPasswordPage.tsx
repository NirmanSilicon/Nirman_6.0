import { ArrowRight, CheckCircle2, KeyRound, Lock, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { AuthActionLink, AuthShell } from '@/components/layout/AuthShell'
import { AuthCard } from '@/components/layout/AuthCard'
import { Button, buttonClasses } from '@/components/ui/Button'
import { ErrorNote, Spinner } from '@/components/ui/Feedback'
import { Field, Input } from '@/components/ui/Field'
import { api } from '@/lib/api'
import { ROLE_LABELS, roleFromParam } from '@/lib/roles'

export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const role = roleFromParam(params.get('role')) ?? 'patient'
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  const mismatch = confirmPassword.length > 0 && password !== confirmPassword
  const canSubmit = Boolean(token) && password.length >= 8 && password === confirmPassword

  async function submit() {
    setBusy(true)
    setError(null)
    try {
      await api.resetPassword({ token, password, confirmPassword })
      setDone(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not reset your password')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      eyebrow={`${ROLE_LABELS[role]} security`}
      title={
        done ? (
          <>Password updated<span className="text-brand">.</span></>
        ) : (
          <>Choose a new password<span className="text-brand">.</span></>
        )
      }
      description={
        done
          ? 'Your new password is active and every older session has been signed out.'
          : 'This link can be used once. Choose at least 8 characters that you have not used before.'
      }
      asideBody="A single password change secures your account again. MediQueue signs out every older session so access stays with you."
      asidePoints={[
        { icon: KeyRound, text: 'The reset link is single-use and expires quickly' },
        { icon: Lock, text: 'Passwords are stored securely, never in plain text' },
        { icon: ShieldCheck, text: 'Older sessions are signed out immediately' },
      ]}
      action={<AuthActionLink to={`/signin?role=${role}`}>Sign in</AuthActionLink>}
    >
      <AuthCard>
        {done ? (
          <div className="animate-scale-in text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-xl border border-emerald-200/70 bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" aria-hidden />
            </span>
            <p className="mt-5 font-display text-[1.8rem] leading-none text-brand-dark">You’re all set</p>
            <p className="mx-auto mt-2 max-w-sm text-[12px] leading-relaxed text-ink-soft">
              Use your new password the next time you sign in. For support with this account,
              contact the MediQueue help desk.
            </p>
            <Link
              to={`/signin?role=${role}`}
              className={buttonClasses({ size: 'lg', className: 'mt-6' })}
            >
              Sign in as a {ROLE_LABELS[role].toLowerCase()}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2.5 border-b border-line/70 pb-4">
              <span className="grid h-9 w-9 place-items-center rounded-lg border border-brand/10 bg-brand-soft/70 text-brand">
                <KeyRound className="h-4 w-4" aria-hidden />
              </span>
              <div>
                <p className="text-[12.5px] font-extrabold text-brand-dark">Secure reset</p>
                <p className="mt-0.5 text-[10px] font-semibold text-ink-soft">
                  {ROLE_LABELS[role]} account
                </p>
              </div>
            </div>

            {!token ? (
              <ErrorNote
                message="This reset link is incomplete. Request a new one from the sign-in screen."
                className="mt-5"
              />
            ) : (
              <form
                className="mt-5 space-y-4"
                onSubmit={(event) => {
                  event.preventDefault()
                  void submit()
                }}
              >
                <Field label="New password" htmlFor="reset-password" hint="At least 8 characters.">
                  <Input
                    id="reset-password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="new-password"
                  />
                </Field>
                <Field
                  label="Confirm new password"
                  htmlFor="reset-confirm"
                  error={mismatch ? 'The passwords do not match' : null}
                >
                  <Input
                    id="reset-confirm"
                    type="password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    autoComplete="new-password"
                  />
                </Field>
                {error ? <ErrorNote message={error} /> : null}
                <Button type="submit" size="lg" fullWidth disabled={!canSubmit || busy}>
                  {busy ? <Spinner /> : null}
                  {busy ? 'Updating…' : 'Update password'}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
              </form>
            )}

            <p className="mt-4 flex items-start gap-2 text-[10.5px] leading-relaxed text-ink-soft">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-aqua" aria-hidden />
              The reset token is stored only as a hash and is single-use. Updating your password
              signs out every existing MediQueue session for this account.
            </p>
          </>
        )}
      </AuthCard>
    </AuthShell>
  )
}
