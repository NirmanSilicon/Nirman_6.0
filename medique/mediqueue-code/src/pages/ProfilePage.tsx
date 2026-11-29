import {
  ArrowUpRight,
  BadgeCheck,
  Camera,
  Lock,
  Mail,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { ProfilePictureModal } from '@/components/domain/ProfilePictureModal'
import { SignOutButton } from '@/components/layout/SignOutButton'
import { Badge } from '@/components/ui/Badge'
import { Button, buttonClasses } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { ErrorNote } from '@/components/ui/Feedback'
import { Field, Input, Select } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/Layout'
import { api } from '@/lib/api'
import { formatCurrency, initials } from '@/lib/format'
import { useSession } from '@/lib/session'

export function ProfilePage() {
  const { me, refresh } = useSession()
  const [pictureOpen, setPictureOpen] = useState(false)
  const [pictureFailed, setPictureFailed] = useState(false)
  useEffect(() => setPictureFailed(false), [me?.user.picture])
  const [fullName, setFullName] = useState(me?.patient?.fullName ?? '')
  const [phone, setPhone] = useState(me?.patient?.phone ?? '')
  const [gender, setGender] = useState(me?.patient?.gender ?? '')
  const [age, setAge] = useState(me?.patient?.age != null ? String(me.patient.age) : '')
  const [bloodGroup, setBloodGroup] = useState(me?.patient?.bloodGroup ?? '')
  const [address, setAddress] = useState(me?.patient?.address ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const isDoctor = me?.user.role === 'doctor'

  async function save() {
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      await api.updateProfile({
        fullName: fullName.trim(),
        phone: phone.trim(),
        gender,
        age: age.trim() ? Number(age) : undefined,
        bloodGroup: bloodGroup.trim(),
        address: address.trim(),
      })
      await refresh()
      setSaved(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save your profile')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Your profile."
        description="Identity, contact details and the preferences behind your care."
        action={<SignOutButton />}
      />

      <section className="relative overflow-hidden rounded-2xl border border-line/85 bg-white shadow-card">
        <div aria-hidden className="h-20 bg-brand-gradient sm:h-[5.5rem]">
          <div aria-hidden className="rule-grid h-full w-full opacity-30" />
        </div>
        <div className="relative flex flex-col gap-4 px-5 pb-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div className="flex items-end gap-4">
            <button
              type="button"
              onClick={() => setPictureOpen(true)}
              className="group relative -mt-9 grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl border-4 border-white bg-brand-gradient text-lg font-extrabold text-white shadow-card sm:h-24 sm:w-24"
              aria-label="Change profile picture"
            >
              {me?.user.picture && !pictureFailed ? (
                <img
                  src={me.user.picture}
                  alt=""
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  onError={() => setPictureFailed(true)}
                />
              ) : (
                initials(me?.user.name ?? 'U')
              )}
              <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-brand-dark/70 py-1 text-[7px] font-extrabold uppercase tracking-[0.1em] text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
                <Camera className="h-2.5 w-2.5" aria-hidden />
                Change
              </span>
            </button>
            <div className="pb-1">
              <h2 className="text-[1.35rem] font-extrabold leading-tight tracking-[-0.03em] text-brand-dark">
                {me?.user.name ?? 'MediQueue user'}
              </h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-ink-soft">
                <Mail className="h-3 w-3 text-brand/55" aria-hidden />
                {me?.user.email ?? 'No email'}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <Badge tone={isDoctor ? 'aqua' : 'brand'}>
                  <BadgeCheck className="h-3 w-3" aria-hidden />
                  {isDoctor ? 'Doctor' : 'Patient'}
                </Badge>
                <span className="inline-flex items-center gap-1 rounded border border-line/70 bg-paper px-1.5 py-0.5 text-[8px] font-bold text-ink-soft">
                  <Lock className="h-2.5 w-2.5" aria-hidden />
                  {me?.authMethod === 'credentials' ? 'Password account' : 'Secure session'}
                </span>
              </div>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setPictureOpen(true)}>
            <Camera className="h-3 w-3" aria-hidden />
            Change photo
          </Button>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[0.82fr_1.18fr]">
        <Card className="overflow-hidden">
          <div className="border-b border-line/75 bg-paper px-5 py-3.5">
            <CardHeader
              icon={<ShieldCheck className="h-4 w-4" aria-hidden />}
              title="Account & security"
              description="Your MediQueue sign-in details."
            />
          </div>
          <dl className="divide-y divide-line/60 px-5 text-[10.5px]">
            <div className="py-3">
              <dt className="text-[8.5px] font-extrabold uppercase tracking-[0.1em] text-ink-soft/60">
                Display name
              </dt>
              <dd className="mt-1 font-bold text-ink">{me?.user.name ?? 'Not provided'}</dd>
            </div>
            <div className="py-3">
              <dt className="text-[8.5px] font-extrabold uppercase tracking-[0.1em] text-ink-soft/60">
                Email
              </dt>
              <dd className="mt-1 flex items-center gap-1.5 break-all font-bold text-ink">
                <Mail className="h-3 w-3 shrink-0 text-brand/55" aria-hidden />
                {me?.user.email ?? 'Not provided'}
              </dd>
            </div>
            <div className="py-3">
              <dt className="text-[8.5px] font-extrabold uppercase tracking-[0.1em] text-ink-soft/60">
                Account type
              </dt>
              <dd className="mt-1 font-bold text-ink">{isDoctor ? 'Doctor account' : 'Patient account'}</dd>
            </div>
            <div className="py-3">
              <dt className="text-[8.5px] font-extrabold uppercase tracking-[0.1em] text-ink-soft/60">
                Sign-in
              </dt>
              <dd className="mt-1 font-bold text-ink">
                {me?.authMethod === 'credentials' ? 'Email and password' : 'Secure demo session'}
              </dd>
            </div>
          </dl>
          <p className="mx-5 mb-5 flex items-start gap-2 rounded-lg border border-brand/10 bg-brand-soft/35 px-3 py-2.5 text-[9px] leading-relaxed text-ink-soft">
            <Lock className="mt-0.5 h-3 w-3 shrink-0 text-brand/65" aria-hidden />
            {me?.authMethod === 'credentials'
              ? 'Your password is stored securely. Registration details stay private to your account.'
              : 'This is a local demo session. Create an email and password account for a permanent MediQueue sign-in.'}
          </p>
        </Card>

        {isDoctor ? (
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/75 bg-paper px-5 py-3.5">
              <CardHeader
                icon={<Stethoscope className="h-4 w-4" aria-hidden />}
                title="Doctor profile"
                description="Your practice details and consulting identity."
              />
              {me?.doctor ? <Badge tone="mint">Linked</Badge> : <Badge tone="outline">Not linked</Badge>}
            </div>
            {me?.doctor ? (
              <>
                <dl className="divide-y divide-line/60 px-5 text-[10.5px]">
                  {[
                    { label: 'Name', value: me.doctor.name },
                    { label: 'Specialization', value: me.doctor.specialization },
                    { label: 'Hospital', value: me.doctor.hospitalName },
                    { label: 'Room', value: me.doctor.roomNumber ?? 'OPD' },
                    { label: 'Phone', value: me.doctor.phone ?? '—' },
                    { label: 'Consultation fee', value: formatCurrency(me.doctor.consultationFee) },
                  ].map((row) => (
                    <div key={row.label} className="flex items-start justify-between gap-4 py-3">
                      <dt className="text-ink-soft">{row.label}</dt>
                      <dd className="text-right font-bold text-ink">{row.value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="flex flex-wrap gap-2 px-5 pb-5 pt-1">
                  <Link
                    to="/app/doctor"
                    className={buttonClasses({ size: 'sm', className: 'gap-1.5' })}
                  >
                    Open patient queue
                    <ArrowUpRight className="h-3 w-3" aria-hidden />
                  </Link>
                  <Link
                    to="/app/doctor/availability"
                    className={buttonClasses({
                      variant: 'secondary',
                      size: 'sm',
                      className: 'gap-1.5',
                    })}
                  >
                    Weekly availability
                  </Link>
                </div>
              </>
            ) : (
              <div className="px-5 py-6">
                <p className="text-[10.5px] leading-relaxed text-ink-soft">
                  No doctor profile is linked yet. Link an existing unclaimed profile to manage its
                  queue and availability.
                </p>
                <Link
                  to="/app/doctor/claim"
                  className="mt-3 inline-flex items-center gap-1.5 text-[10.5px] font-extrabold text-brand"
                >
                  Link a doctor profile
                  <ArrowUpRight className="h-3 w-3" aria-hidden />
                </Link>
              </div>
            )}
          </Card>
        ) : (
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/75 bg-paper px-5 py-3.5">
              <CardHeader
                icon={<UserRound className="h-4 w-4" aria-hidden />}
                title="Patient details"
                description="Used to prefill bookings and kept private."
              />
              {saved ? (
                <span className="rounded border border-emerald-200/70 bg-emerald-50 px-2 py-1 text-[8px] font-extrabold uppercase tracking-[0.06em] text-emerald-700">
                  Saved
                </span>
              ) : null}
            </div>
            <div className="grid grid-cols-1 gap-3.5 p-5 sm:grid-cols-2">
              <Field label="Full name" htmlFor="profile-name" className="sm:col-span-2">
                <Input
                  id="profile-name"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  autoComplete="name"
                />
              </Field>
              <Field label="Phone" htmlFor="profile-phone">
                <Input
                  id="profile-phone"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  autoComplete="tel"
                  inputMode="tel"
                />
              </Field>
              <Field label="Age" htmlFor="profile-age">
                <Input
                  id="profile-age"
                  type="number"
                  min={0}
                  max={120}
                  value={age}
                  onChange={(event) => setAge(event.target.value)}
                />
              </Field>
              <Field label="Gender" htmlFor="profile-gender">
                <Select
                  id="profile-gender"
                  value={gender}
                  onChange={(event) => setGender(event.target.value)}
                >
                  <option value="">Prefer not to say</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                </Select>
              </Field>
              <Field label="Blood group" htmlFor="profile-blood">
                <Input
                  id="profile-blood"
                  value={bloodGroup}
                  onChange={(event) => setBloodGroup(event.target.value)}
                  placeholder="B+"
                />
              </Field>
              <Field label="Address" htmlFor="profile-address" className="sm:col-span-2">
                <Input
                  id="profile-address"
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  placeholder="Locality, Bhubaneswar"
                />
              </Field>
            </div>

            {error ? <ErrorNote message={error} className="mx-5 mb-4" /> : null}
            {saved ? (
              <p className="mx-5 mb-4 rounded-lg border border-emerald-200/70 bg-emerald-50 px-3 py-2.5 text-[10px] font-semibold text-emerald-700">
                Profile saved.
              </p>
            ) : null}

            <div className="flex items-center justify-between gap-3 border-t border-line/75 bg-paper px-5 py-3.5">
              <p className="text-[9px] leading-relaxed text-ink-soft">
                These details stay on your account and are never shared publicly.
              </p>
              <Button onClick={() => void save()} disabled={saving} size="sm" className="shrink-0">
                {saving ? 'Saving…' : 'Save changes'}
              </Button>
            </div>
          </Card>
        )}
      </div>

      <ProfilePictureModal
        open={pictureOpen}
        onClose={() => setPictureOpen(false)}
        currentPicture={me?.user.picture ?? null}
        displayName={me?.user.name ?? 'MediQueue user'}
        onSaved={refresh}
      />
    </div>
  )
}
