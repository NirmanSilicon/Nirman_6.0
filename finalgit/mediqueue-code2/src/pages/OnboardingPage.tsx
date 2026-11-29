import {
  ArrowRight,
  CalendarCheck2,
  ClipboardList,
  Stethoscope,
  UserRound,
} from 'lucide-react'
import { useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'

import type { Role } from '@shared/api'
import { AuthActionLink, AuthShell } from '@/components/layout/AuthShell'
import { AuthCard } from '@/components/layout/AuthCard'
import { Button } from '@/components/ui/Button'
import { ErrorNote } from '@/components/ui/Feedback'
import { Field, Input } from '@/components/ui/Field'
import { api } from '@/lib/api'
import { cn } from '@/lib/cn'
import {
  ROLE_LABELS,
  forgetRole,
  readRememberedRole,
  roleFromParam,
  roleHome,
} from '@/lib/roles'
import { useSession } from '@/lib/session'

export function OnboardingPage() {
  const { me, refresh } = useSession()
  const navigate = useNavigate()
  const [params] = useSearchParams()

  const requestedRole = roleFromParam(params.get('role')) ?? readRememberedRole()
  const [role, setRole] = useState<Role>(requestedRole ?? 'patient')
  const [fullName, setFullName] = useState(me?.patient?.fullName ?? me?.user.name ?? '')
  const [phone, setPhone] = useState(me?.patient?.phone ?? '')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  if (me?.user.role) {
    return <Navigate to={roleHome(me.user.role)} replace />
  }

  async function submit() {
    setSaving(true)
    setError(null)
    try {
      const updated = await api.onboarding({ role, fullName: fullName.trim(), phone: phone.trim() || undefined })
      forgetRole()
      await refresh()
      navigate(roleHome(updated.user.role ?? role), { replace: true })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save your onboarding')
      setSaving(false)
    }
  }

  return (
    <AuthShell
      eyebrow={`${ROLE_LABELS[role]} registration · step 1 of 1`}
      title={
        requestedRole ? (
          <>Set up your account<span className="text-brand">.</span></>
        ) : (
          <>How will you use MediQueue<span className="text-brand">?</span></>
        )
      }
      description={
        <>
          Signed in as {me?.user.name ?? me?.user.email ?? 'your MediQueue account'}.{' '}
          {requestedRole
            ? `You chose ${ROLE_LABELS[requestedRole]} at role selection — confirm or change it below.`
            : 'You can only pick this once.'}
        </>
      }
      asideBody="Your role decides which workspace opens: a patient care journey or an independent clinical queue."
      asidePoints={[
        { icon: UserRound, text: 'Patients book slots and follow their live token' },
        { icon: Stethoscope, text: 'Doctors publish hours and run their own OPD queue' },
        { icon: ClipboardList, text: 'The role is stored against this account permanently' },
      ]}
      wide
      action={<AuthActionLink to="/">Change role</AuthActionLink>}
    >
      <AuthCard>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[
            {
              value: 'patient' as Role,
              title: 'I am a patient',
              body: 'Find hospitals, book a slot and track your token.',
              icon: UserRound,
            },
            {
              value: 'doctor' as Role,
              title: 'I am a doctor',
              body: 'Manage your availability and patient queue.',
              icon: Stethoscope,
            },
          ].map((option) => {
            const Icon = option.icon
            const selected = role === option.value
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setRole(option.value)}
                className={cn(
                  'group relative overflow-hidden rounded-xl border p-4 text-left transition duration-200',
                  selected
                    ? 'border-brand/35 bg-brand-soft/55 shadow-[0_8px_20px_-18px_rgba(8,127,140,0.8)]'
                    : 'border-line bg-white hover:border-brand/25 hover:bg-paper',
                )}
                aria-pressed={selected}
              >
                <span
                  aria-hidden
                  className={cn(
                    'absolute inset-y-0 left-0 w-[2px] transition-opacity',
                    selected ? 'bg-brand opacity-100' : 'opacity-0',
                  )}
                />
                <span className="flex items-start justify-between gap-3">
                  <span
                    className={cn(
                      'grid h-9 w-9 place-items-center rounded-lg transition',
                      selected ? 'bg-brand text-white' : 'bg-brand-soft text-brand',
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <span
                    className={cn(
                      'mt-1 grid h-4 w-4 place-items-center rounded-full border transition',
                      selected ? 'border-brand bg-brand' : 'border-line-strong bg-white',
                    )}
                  >
                    {selected ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
                  </span>
                </span>
                <p className="mt-3 text-[13px] font-extrabold text-brand-dark">{option.title}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">{option.body}</p>
              </button>
            )
          })}
        </div>

        {role === 'patient' ? (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="fullName">
              <Input
                id="fullName"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Your name"
                autoComplete="name"
              />
            </Field>
            <Field label="Phone (optional)" htmlFor="phone" hint="Used only on your bookings.">
              <Input
                id="phone"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+91 90000 00000"
                autoComplete="tel"
                inputMode="tel"
              />
            </Field>
          </div>
        ) : (
          <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-line/70 bg-paper px-3.5 py-3">
            <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
            <p className="text-[11px] leading-relaxed text-ink-soft">
              After this step you can link an existing doctor profile to this account. Profiles
              created through doctor registration are linked automatically.
            </p>
          </div>
        )}

        {error ? <ErrorNote message={error} className="mt-5" /> : null}

        <div className="mt-6 flex flex-col gap-4 border-t border-line/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-sm text-[10.5px] leading-relaxed text-ink-soft">
            Your {ROLE_LABELS[role].toLowerCase()} role is stored against this account and cannot be
            switched later without a different account.
          </p>
          <Button onClick={() => void submit()} disabled={saving} className="shrink-0">
            {saving ? 'Saving…' : `Continue to ${ROLE_LABELS[role].toLowerCase()} dashboard`}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      </AuthCard>

      <p className="mt-4 flex items-center justify-center gap-1.5 text-[10.5px] text-ink-soft">
        <CalendarCheck2 className="h-3 w-3" aria-hidden />
        You can update personal details later from your profile.
      </p>
    </AuthShell>
  )
}
