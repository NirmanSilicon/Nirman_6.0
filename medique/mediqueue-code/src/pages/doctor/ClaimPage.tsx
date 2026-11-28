import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  ListOrdered,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import type { DoctorSummary } from '@shared/api'
import { Badge } from '@/components/ui/Badge'
import { Button, buttonClasses } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState, ErrorNote, FullPageLoader } from '@/components/ui/Feedback'
import { PageHeader } from '@/components/ui/Layout'
import { api } from '@/lib/api'
import { formatCurrency, initials } from '@/lib/format'
import { useSession } from '@/lib/session'

export function DoctorClaimPage() {
  const navigate = useNavigate()
  const { refresh } = useSession()
  const [doctor, setDoctor] = useState<DoctorSummary | null>(null)
  const [claimable, setClaimable] = useState<DoctorSummary[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [claiming, setClaiming] = useState<string | null>(null)
  const [confirming, setConfirming] = useState<DoctorSummary | null>(null)

  useEffect(() => {
    api
      .doctorProfile()
      .then((response) => {
        setDoctor(response.doctor)
        setClaimable(response.claimable)
      })
      .catch((cause: unknown) =>
        setError(cause instanceof Error ? cause.message : 'Could not load doctor profiles'),
      )
  }, [])

  async function claim(doctorId: string) {
    setClaiming(doctorId)
    setError(null)
    try {
      await api.claimDoctor(doctorId)
      await refresh()
      navigate('/app/doctor', { replace: true })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not claim this profile')
      setClaiming(null)
    }
  }

  if (claimable === null && !error) return <FullPageLoader label="Loading doctor profiles" />

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Doctor workspace"
        title="Link a doctor profile."
        description="If an unclaimed doctor profile already exists on MediQueue, link it to this account to manage its queue and availability."
      />

      {error ? <ErrorNote message={error} /> : null}

      {doctor ? (
        <>
        <section className="bg-deep-gradient relative overflow-hidden rounded-2xl border border-white/10 p-5 text-white shadow-lift sm:p-6">
          <div aria-hidden className="rule-grid absolute inset-0 opacity-30" />
          <div className="relative flex flex-wrap items-center justify-between gap-5">
            <div className="flex min-w-0 items-center gap-3.5">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/[0.07] text-sm font-extrabold text-aqua">
                {initials(doctor.name)}
              </span>
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 text-[8.5px] font-extrabold uppercase tracking-[0.14em] text-aqua">
                  <BadgeCheck className="h-3 w-3" aria-hidden />
                  Linked profile
                </p>
                <p className="mt-1.5 truncate text-[15px] font-extrabold text-white">{doctor.name}</p>
                <p className="mt-0.5 truncate text-[10px] text-white/50">
                  {doctor.specialization} · {doctor.hospitalName}
                </p>
              </div>
            </div>
            <Link to="/app/doctor" className={buttonClasses({ size: 'sm' })}>
              Open patient queue
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
        </section>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            {
              to: '/app/doctor',
              icon: ListOrdered,
              title: 'Patient queue',
              description: 'Call the next token, close visits and open consultation notes.',
            },
            {
              to: '/app/doctor/availability',
              icon: CalendarClock,
              title: 'Weekly availability',
              description: 'Publish the hours that create every bookable slot.',
            },
            {
              to: '/app/profile',
              icon: UserRound,
              title: 'Account profile',
              description: 'Update your account details and profile picture.',
            },
          ].map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.to}
                to={item.to}
                className="group rounded-xl border border-line/85 bg-white p-4 shadow-card transition hover:-translate-y-0.5 hover:border-brand/25"
              >
                <span className="grid h-9 w-9 place-items-center rounded-[9px] border border-brand/10 bg-brand-soft/65 text-brand">
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
                <p className="mt-3 flex items-center gap-1.5 text-[11.5px] font-extrabold text-brand-dark">
                  {item.title}
                  <ArrowRight
                    className="h-3 w-3 text-brand transition-transform group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </p>
                <p className="mt-1 text-[9.5px] leading-relaxed text-ink-soft">{item.description}</p>
              </Link>
            )
          })}
        </div>
        </>
      ) : (claimable ?? []).length === 0 ? (
        <EmptyState
          icon={<Stethoscope className="h-5 w-5" aria-hidden />}
          title="No unclaimed doctor profiles"
          description="Doctor profiles created through registration are linked to their account automatically."
        />
      ) : (
        <>
          <div className="flex items-center justify-between gap-3 border-b border-line/75 pb-2.5">
            <h2 className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-brand-dark">
              Unclaimed profiles
            </h2>
            <span className="text-[9px] font-bold text-ink-soft">{claimable?.length ?? 0} available</span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {(claimable ?? []).map((item) => (
              <Card key={item.id} className="flex h-full flex-col p-4">
                <div className="flex items-start gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] bg-brand-soft/70 text-[11px] font-extrabold text-brand">
                    {initials(item.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-extrabold text-brand-dark">{item.name}</p>
                    <p className="mt-0.5 text-[9px] font-extrabold uppercase tracking-[0.09em] text-brand">
                      {item.specialization}
                    </p>
                    <p className="mt-1 line-clamp-1 text-[9.5px] text-ink-soft">
                      {item.hospitalName}, {item.hospitalLocality}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5 border-y border-line/65 py-2.5">
                  <Badge tone="outline">{item.experienceYears} yrs</Badge>
                  <Badge tone="outline">{formatCurrency(item.consultationFee)}</Badge>
                  {item.roomNumber ? <Badge tone="outline">{item.roomNumber}</Badge> : null}
                </div>
                <Button
                  className="mt-4"
                  size="sm"
                  fullWidth
                  onClick={() => setConfirming(item)}
                  disabled={claiming !== null}
                >
                  {claiming === item.id ? 'Claiming…' : 'Claim this profile'}
                </Button>
              </Card>
            ))}
          </div>
        </>
      )}

      {confirming ? (
        <ConfirmDialog
          titleId="claim-title"
          title="Claim this profile?"
          subtitle={confirming.name}
          description="This links the existing doctor profile to your account and opens its patient queue. Only claim a profile that belongs to you."
          icon={ShieldCheck}
          busy={claiming !== null}
          cancelLabel="Cancel"
          confirmLabel="Confirm claim"
          busyLabel="Claiming…"
          onConfirm={() => void claim(confirming.id)}
          onClose={() => setConfirming(null)}
        />
      ) : null}
    </div>
  )
}
