import {
  ArrowRight,
  CalendarCheck2,
  ClipboardList,
  ListOrdered,
  Lock,
  Mail,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'

import type { Specialty } from '@shared/api'
import { AuthActionLink, AuthShell } from '@/components/layout/AuthShell'
import { AuthCard } from '@/components/layout/AuthCard'
import { Button } from '@/components/ui/Button'
import { ErrorNote } from '@/components/ui/Feedback'
import { Field, Input, Select } from '@/components/ui/Field'
import { api } from '@/lib/api'
import { ROLE_LABELS, forgetRole, rememberRole, roleFromParam, roleHome } from '@/lib/roles'
import { useSession } from '@/lib/session'

interface FormState {
  fullName: string
  email: string
  password: string
  confirmPassword: string
  phone: string
  age: string
  gender: string
  specialtyId: string
  qualification: string
  experienceYears: string
  consultationFee: string
  clinicName: string
  clinicAddress: string
  picture: string
}

const EMPTY: FormState = {
  fullName: '',
  email: '',
  password: '',
  confirmPassword: '',
  phone: '',
  age: '',
  gender: '',
  specialtyId: '',
  qualification: '',
  experienceYears: '',
  consultationFee: '',
  clinicName: '',
  clinicAddress: '',
  picture: '',
}

const ASIDE = {
  patient: {
    body: 'Create one account for appointments, queue tokens, prescriptions and every visit record.',
    points: [
      { icon: CalendarCheck2, text: 'Book real slots from a doctor’s published schedule' },
      { icon: ListOrdered, text: 'Follow the live queue from your own dashboard' },
      { icon: ShieldCheck, text: 'Your visit history stays attached to your account' },
    ],
  },
  doctor: {
    body: 'Publish your clinic profile, set your hours, and run an independent OPD queue.',
    points: [
      { icon: Stethoscope, text: 'Your profile appears in the patient doctor directory' },
      { icon: ListOrdered, text: 'Call, start and complete every patient visit' },
      { icon: ClipboardList, text: 'Keep notes and prescriptions beside each token' },
    ],
  },
} as const

export function RegisterPage() {
  const { me, refresh } = useSession()
  const [params] = useSearchParams()
  const navigate = useNavigate()

  const role = roleFromParam(params.get('role')) ?? 'patient'
  const [form, setForm] = useState<FormState>(EMPTY)
  const [specialties, setSpecialties] = useState<Specialty[]>([])
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    rememberRole(role)
  }, [role])

  useEffect(() => {
    if (role !== 'doctor') return
    api
      .specialties()
      .then((response) => setSpecialties(response.specialties))
      .catch(() => undefined)
  }, [role])

  if (me?.user.role) return <Navigate to={roleHome(me.user.role)} replace />

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function submit() {
    setSaving(true)
    setError(null)
    try {
      if (role === 'patient') {
        await api.registerPatient({
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          password: form.password,
          confirmPassword: form.confirmPassword,
          phone: form.phone.trim() || undefined,
          age: form.age.trim() ? Number(form.age) : undefined,
          gender: (form.gender || undefined) as
            | 'female'
            | 'male'
            | 'other'
            | 'prefer_not_to_say'
            | undefined,
        })
      } else {
        await api.registerDoctor({
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          password: form.password,
          confirmPassword: form.confirmPassword,
          phone: form.phone.trim() || undefined,
          specialtyId: form.specialtyId,
          qualification: form.qualification.trim(),
          experienceYears: Number(form.experienceYears),
          consultationFee: Number(form.consultationFee),
          clinicName: form.clinicName.trim(),
          clinicAddress: form.clinicAddress.trim(),
          picture: form.picture.trim() || undefined,
        })
      }
      forgetRole()
      await refresh()
      navigate(roleHome(role), { replace: true })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create your account')
      setSaving(false)
    }
  }

  const isDoctor = role === 'doctor'
  const passwordMismatch = form.confirmPassword.length > 0 && form.password !== form.confirmPassword
  const canSubmit =
    form.fullName.trim().length > 1 &&
    /\S@\S+\.\S+/.test(form.email) &&
    form.password.length >= 8 &&
    form.password === form.confirmPassword &&
    (isDoctor
      ? Boolean(form.specialtyId) &&
        form.qualification.trim().length > 1 &&
        form.experienceYears.trim() !== '' &&
        form.consultationFee.trim() !== '' &&
        form.clinicName.trim().length > 1 &&
        form.clinicAddress.trim().length > 4
      : true)

  const inputRows = (() => {
    if (isDoctor) {
      return (
        <>
          <Field label="Specialization" htmlFor="reg-specialty">
            <Select
              id="reg-specialty"
              value={form.specialtyId}
              onChange={(event) => update('specialtyId', event.target.value)}
            >
              <option value="">Choose a specialization</option>
              {specialties.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Qualification" htmlFor="reg-qualification">
            <Input
              id="reg-qualification"
              value={form.qualification}
              onChange={(event) => update('qualification', event.target.value)}
              placeholder="MBBS, MD"
            />
          </Field>
          <Field label="Years of experience" htmlFor="reg-experience">
            <Input
              id="reg-experience"
              type="number"
              min={0}
              max={70}
              value={form.experienceYears}
              onChange={(event) => update('experienceYears', event.target.value)}
              placeholder="8"
            />
          </Field>
          <Field label="Consultation fee (₹)" htmlFor="reg-fee">
            <Input
              id="reg-fee"
              type="number"
              min={0}
              value={form.consultationFee}
              onChange={(event) => update('consultationFee', event.target.value)}
              placeholder="500"
            />
          </Field>
          <Field label="Hospital / clinic name" htmlFor="reg-clinic" className="sm:col-span-2">
            <Input
              id="reg-clinic"
              value={form.clinicName}
              onChange={(event) => update('clinicName', event.target.value)}
              placeholder="Kalinga Care Clinic"
            />
          </Field>
          <Field label="Clinic address" htmlFor="reg-clinic-address" className="sm:col-span-2">
            <Input
              id="reg-clinic-address"
              value={form.clinicAddress}
              onChange={(event) => update('clinicAddress', event.target.value)}
              placeholder="Plot 12, Patia, Bhubaneswar"
            />
          </Field>
          <Field
            label="Profile picture URL (optional)"
            htmlFor="reg-picture"
            hint="A public https image link. Shown on your doctor card."
            className="sm:col-span-2"
          >
            <Input
              id="reg-picture"
              value={form.picture}
              onChange={(event) => update('picture', event.target.value)}
              placeholder="https://example.com/photo.jpg"
            />
          </Field>
        </>
      )
    }
    return (
      <>
        <Field label="Age" htmlFor="reg-age">
          <Input
            id="reg-age"
            type="number"
            min={0}
            max={120}
            value={form.age}
            onChange={(event) => update('age', event.target.value)}
            placeholder="28"
          />
        </Field>
        <Field label="Gender" htmlFor="reg-gender">
          <Select
            id="reg-gender"
            value={form.gender}
            onChange={(event) => update('gender', event.target.value)}
          >
            <option value="">Prefer not to say</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="other">Other</option>
          </Select>
        </Field>
      </>
    )
  })()

  return (
    <AuthShell
      eyebrow={`${ROLE_LABELS[role]} registration`}
      title={
        isDoctor ? (
          <>Join the clinic network<span className="text-brand">.</span></>
        ) : (
          <>Create your health account<span className="text-brand">.</span></>
        )
      }
      description={
        isDoctor
          ? 'Your clinic profile is saved immediately and appears in patient doctor search as soon as this form is submitted.'
          : 'One account for appointments, live queues, prescriptions and every visit record.'
      }
      asideBody={ASIDE[role].body}
      asidePoints={ASIDE[role].points}
      wide
      action={<AuthActionLink to={`/signin?role=${role}`}>Sign in instead</AuthActionLink>}
      footer={
        <p className="text-center text-[11.5px] text-ink-soft">
          Already registered?{' '}
          <Link
            to={`/signin?role=${role}`}
            className="font-bold text-brand underline decoration-brand/25 underline-offset-4"
          >
            Sign in as a {ROLE_LABELS[role].toLowerCase()}
          </Link>
        </p>
      }
    >
      <AuthCard padded={false}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/70 px-5 py-4 sm:px-7">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-lg border border-brand/10 bg-brand-soft/70 text-brand">
              {isDoctor ? (
                <Stethoscope className="h-4 w-4" aria-hidden />
              ) : (
                <UserRound className="h-4 w-4" aria-hidden />
              )}
            </span>
            <div>
              <p className="text-[12.5px] font-extrabold text-brand-dark">
                {ROLE_LABELS[role]} account details
              </p>
              <p className="mt-0.5 text-[10px] font-semibold text-ink-soft">Step 1 of 1 · takes a minute</p>
            </div>
          </div>
          <span className="rounded-md border border-brand/15 bg-brand-soft/60 px-2 py-1 text-[9px] font-extrabold uppercase tracking-[0.1em] text-brand">
            {role}
          </span>
        </div>

        <div className="px-5 py-5 sm:px-7 sm:py-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="reg-name">
              <Input
                id="reg-name"
                value={form.fullName}
                onChange={(event) => update('fullName', event.target.value)}
                autoComplete="name"
                placeholder={isDoctor ? 'Dr. Asha Panda' : 'Ritika Mohanty'}
              />
            </Field>
            <Field label="Phone number" htmlFor="reg-phone">
              <Input
                id="reg-phone"
                value={form.phone}
                onChange={(event) => update('phone', event.target.value)}
                inputMode="tel"
                autoComplete="tel"
                placeholder="+91 90000 00000"
              />
            </Field>
            <Field
              label="Email address"
              htmlFor="reg-email"
              hint="Each role needs its own email address."
              className="sm:col-span-2"
            >
              <Input
                id="reg-email"
                type="email"
                value={form.email}
                onChange={(event) => update('email', event.target.value)}
                autoComplete="email"
                placeholder={
                  isDoctor ? 'Enter your doctor account email' : 'Enter your patient account email'
                }
              />
            </Field>
            <Field label="Password" htmlFor="reg-password" hint="At least 8 characters.">
              <Input
                id="reg-password"
                type="password"
                value={form.password}
                onChange={(event) => update('password', event.target.value)}
                autoComplete="new-password"
              />
            </Field>
            <Field
              label="Confirm password"
              htmlFor="reg-confirm"
              error={passwordMismatch ? 'The passwords do not match' : null}
            >
              <Input
                id="reg-confirm"
                type="password"
                value={form.confirmPassword}
                onChange={(event) => update('confirmPassword', event.target.value)}
                autoComplete="new-password"
              />
            </Field>
          </div>

          <div className="my-6 flex items-center gap-3">
            <span className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-ink-soft/70">
              {isDoctor ? 'Practice details' : 'Personal details'}
            </span>
            <span className="h-px flex-1 bg-line/80" />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{inputRows}</div>

          {error ? <ErrorNote message={error} className="mt-5" /> : null}

          <Button
            fullWidth
            size="lg"
            className="mt-6"
            disabled={!canSubmit || saving}
            onClick={() => void submit()}
          >
            {saving ? 'Creating your account…' : `Create ${ROLE_LABELS[role].toLowerCase()} account`}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Button>

          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-line/70 bg-paper px-3.5 py-3">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-aqua" aria-hidden />
            <p className="text-[10.5px] leading-relaxed text-ink-soft">
              {isDoctor
                ? 'Your profile is created immediately and appears in patient search. Clinical credentials are not independently verified.'
                : 'Your password is stored securely and your role is fixed after registration.'}
            </p>
          </div>

          <p className="mt-3 flex items-center justify-center gap-1.5 text-[10.5px] font-semibold text-ink-soft">
            {!isDoctor ? (
              <>
                <Lock className="h-3 w-3" aria-hidden />
                Patient and doctor accounts need different emails.
              </>
            ) : (
              <>
                <Mail className="h-3 w-3" aria-hidden />
                Sign in later with this email and password to manage your queue.
              </>
            )}
          </p>
        </div>
      </AuthCard>
    </AuthShell>
  )
}
