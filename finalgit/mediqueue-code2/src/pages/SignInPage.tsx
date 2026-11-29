import {
  ArrowRight,
  CalendarCheck2,
  ClipboardList,
  ListOrdered,
  ShieldCheck,
  Stethoscope,
  Ticket,
  UserRound,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'

import type { Role } from '@shared/api'
import { AuthActionLink, AuthShell } from '@/components/layout/AuthShell'
import { AuthCard } from '@/components/layout/AuthCard'
import { Button } from '@/components/ui/Button'
import { ErrorNote, Spinner, SuccessNote } from '@/components/ui/Feedback'
import { Field, Input } from '@/components/ui/Field'
import { api } from '@/lib/api'
import { ROLE_LABELS, forgetRole, rememberRole, roleFromParam, roleFromPath, roleHome } from '@/lib/roles'
import { useSession } from '@/lib/session'

const ROLE_CONTENT: Record<
  Role,
  {
    blurb: string
    points: Array<{ icon: typeof UserRound; text: string }>
  }
> = {
  patient: {
    blurb:
      'Book a slot at a hospital, receive your queue token, and follow the queue from your own dashboard.',
    points: [
      { icon: CalendarCheck2, text: 'Slots generated from the doctor’s real schedule' },
      { icon: Ticket, text: 'A sequential queue token for every booking' },
      { icon: ListOrdered, text: 'Live queue position, updated as the doctor calls patients' },
    ],
  },
  doctor: {
    blurb:
      'Register your clinic details and run your own OPD queue: call the next patient, start the visit and mark it complete.',
    points: [
      { icon: ClipboardList, text: 'Every token for the day in one queue' },
      { icon: Stethoscope, text: 'Your profile appears in patient search' },
      { icon: ShieldCheck, text: 'Queue actions scoped to your own profile' },
    ],
  },
}

export function SignInPage() {
  const { me, loading, refresh } = useSession()
  const [params] = useSearchParams()
  const navigate = useNavigate()

  // A deep link such as /signin?next=/app/doctor implies the role too.
  const role = roleFromParam(params.get('role')) ?? roleFromPath(params.get('next'))
  const justReset = params.get('reset') === '1'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [signingIn, setSigningIn] = useState(false)

  async function signIn() {
    if (!role) return
    setSigningIn(true)
    setError(null)
    try {
      const response = await api.login({ email: email.trim(), password, role })
      forgetRole()
      await refresh()
      navigate(roleHome(response.user.role ?? role), { replace: true })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Sign-in failed')
      setSigningIn(false)
    }
  }

  useEffect(() => {
    if (role) rememberRole(role)
  }, [role])

  // No role in the URL means the visitor skipped the selection screen.
  if (!role) return <Navigate to="/" replace />

  if (!loading && me) {
    return <Navigate to={me.user.role ? roleHome(me.user.role) : `/onboarding?role=${role}`} replace />
  }

  const content = ROLE_CONTENT[role]
  const RoleIcon = role === 'doctor' ? Stethoscope : UserRound

  return (
    <AuthShell
      eyebrow={`${ROLE_LABELS[role]} access`}
      title={
        <>
          Welcome back<span className="text-brand">.</span>
        </>
      }
      description={`Use the email and password registered to your ${ROLE_LABELS[role].toLowerCase()} account to continue.`}
      asideBody={content.blurb}
      asidePoints={content.points}
      action={<AuthActionLink to="/">Change role</AuthActionLink>}
      footer={
        <p className="text-center text-[11.5px] text-ink-soft">
          New to MediQueue?{' '}
          <Link
            to={`/register?role=${role}`}
            className="font-bold text-brand underline decoration-brand/25 underline-offset-4 transition hover:decoration-brand"
          >
            Create a {ROLE_LABELS[role].toLowerCase()} account
          </Link>
        </p>
      }
    >
      <AuthCard>
        <div className="flex items-center justify-between gap-3 border-b border-line/70 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-lg border border-brand/10 bg-brand-soft/70 text-brand">
              <RoleIcon className="h-4 w-4" aria-hidden />
            </span>
            <div>
              <p className="text-[12.5px] font-extrabold text-brand-dark">{ROLE_LABELS[role]} sign in</p>
              <p className="mt-0.5 text-[10px] font-semibold text-ink-soft">Secure account access</p>
            </div>
          </div>
          <span className="rounded-md border border-line bg-paper px-2 py-1 text-[9px] font-extrabold uppercase tracking-[0.1em] text-ink-soft">
            {role}
          </span>
        </div>

        {justReset ? (
          <SuccessNote message="Password updated. Sign in with your new password." className="mt-4" />
        ) : null}

        <form
          className="mt-5 space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void signIn()
          }}
        >
          <Field label="Email address" htmlFor="signin-email">
            <Input
              id="signin-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              placeholder={
                role === 'doctor'
                  ? 'Enter your doctor account email'
                  : 'Enter your patient account email'
              }
            />
          </Field>
          <Field label="Password" htmlFor="signin-password">
            <Input
              id="signin-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
            />
          </Field>
          <div className="flex justify-end">
            <Link
              to={`/forgot-password?role=${role}`}
              className="text-[11.5px] font-bold text-brand underline decoration-brand/20 underline-offset-4 transition hover:decoration-brand"
            >
              Forgot password?
            </Link>
          </div>
          <Button
            type="submit"
            size="lg"
            fullWidth
            disabled={signingIn || !email.trim() || !password}
          >
            {signingIn ? <Spinner /> : null}
            {signingIn ? 'Signing in…' : 'Sign in'}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Button>
        </form>

        {error ? <ErrorNote message={error} className="mt-4" /> : null}

        <div className="mt-5 flex items-start gap-2.5 border-t border-line/70 pt-4">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-aqua" aria-hidden />
          <p className="text-[10.5px] leading-relaxed text-ink-soft">
            This account is locked to the <strong className="font-bold text-ink">{ROLE_LABELS[role]}</strong>{' '}
            role. Your session is protected, and your password is never stored in plain text.
          </p>
        </div>
      </AuthCard>
    </AuthShell>
  )
}
