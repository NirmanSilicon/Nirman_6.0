import { ArrowRight, CheckCircle2, MailCheck, ShieldCheck } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { AuthCard } from '@/components/layout/AuthCard'
import { AuthActionLink, AuthShell } from '@/components/layout/AuthShell'
import { buttonClasses } from '@/components/ui/Button'
import { ErrorNote, Spinner } from '@/components/ui/Feedback'
import { api } from '@/lib/api'
import { useSession } from '@/lib/session'

export function VerifyEmailPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const { me, refresh } = useSession()
  const [state, setState] = useState<'working' | 'done' | 'error'>(token ? 'working' : 'error')
  const [error, setError] = useState<string | null>(
    token ? null : 'This verification link is incomplete. Request a new one from the booking page.',
  )
  const started = useRef(false)

  useEffect(() => {
    if (!token || started.current) return
    started.current = true
    let cancelled = false
    api
      .verifyEmail(token)
      .then(async () => {
        if (cancelled) return
        setState('done')
        if (me) await refresh().catch(() => undefined)
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setState('error')
        setError(cause instanceof Error ? cause.message : 'Could not verify this email')
      })
    return () => {
      cancelled = true
    }
  }, [token, me, refresh])

  return (
    <AuthShell
      eyebrow="Patient security"
      title={
        state === 'done' ? (
          <>Email verified<span className="text-brand">.</span></>
        ) : (
          <>Confirm your email<span className="text-brand">.</span></>
        )
      }
      description={
        state === 'done'
          ? 'Your account can now reserve appointment slots.'
          : 'We are confirming that this email address belongs to you.'
      }
      asideBody="Verified patients keep the queue fair: every booking is tied to an address its owner has actually confirmed."
      asidePoints={[
        { icon: MailCheck, text: 'The link is single-use and expires within 24 hours' },
        { icon: ShieldCheck, text: 'Only the hash of the link is stored' },
      ]}
      action={<AuthActionLink to="/signin?role=patient">Sign in</AuthActionLink>}
    >
      <AuthCard>
        {state === 'working' ? (
          <div className="flex items-center gap-3 py-6">
            <Spinner />
            <p className="text-[12px] font-semibold text-ink-soft">Verifying your email…</p>
          </div>
        ) : null}

        {state === 'done' ? (
          <div className="animate-scale-in text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-xl border border-emerald-200/70 bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" aria-hidden />
            </span>
            <p className="mt-5 font-display text-[1.8rem] leading-none text-brand-dark">
              You’re verified
            </p>
            <p className="mx-auto mt-2 max-w-sm text-[12px] leading-relaxed text-ink-soft">
              You can book an appointment now. If you verify on another device, sign in there to
              pick a slot.
            </p>
            <Link
              to={me ? '/app/care' : '/signin?role=patient'}
              className={buttonClasses({ size: 'lg', className: 'mt-6' })}
            >
              {me ? 'Find care' : 'Sign in'}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        ) : null}

        {state === 'error' ? (
          <>
            <ErrorNote message={error ?? 'This verification link could not be used.'} />
            <p className="mt-4 text-[11px] leading-relaxed text-ink-soft">
              Open the booking page and choose “Send verification link” to get a fresh one. Only the
              newest link works.
            </p>
            <Link
              to={me ? '/app/care' : '/signin?role=patient'}
              className={buttonClasses({ variant: 'secondary', className: 'mt-4' })}
            >
              {me ? 'Back to care' : 'Back to sign in'}
            </Link>
          </>
        ) : null}
      </AuthCard>
    </AuthShell>
  )
}
