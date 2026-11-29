import {
  ArrowRight,
  Building2,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  ListOrdered,
  MapPin,
  Pill,
  Star,
  Stethoscope,
  UserRound,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import type { AppointmentView, ConsultationView } from '@shared/api'
import { NotificationBell } from '@/components/domain/NotificationBell'
import { RatingPrompt } from '@/components/domain/DoctorRating'
import { buttonClasses } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { EmptyState, ErrorNote, Skeleton, Spinner } from '@/components/ui/Feedback'
import { PageHeader, StatCard } from '@/components/ui/Layout'
import { StatusPill } from '@/components/ui/StatusPill'
import { TokenBadge } from '@/components/ui/TokenBadge'
import { api } from '@/lib/api'
import { formatDate, formatTime, greeting, isActiveStatus, isUpcoming } from '@/lib/format'
import { useSession } from '@/lib/session'

export function PatientDashboardPage() {
  const { me } = useSession()
  const [appointments, setAppointments] = useState<AppointmentView[] | null>(null)
  const [records, setRecords] = useState<ConsultationView[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  async function load() {
    setRefreshing(true)
    try {
      const [appointmentResponse, recordResponse] = await Promise.all([
        api.appointments(),
        api.medicalRecords(),
      ])
      setAppointments(appointmentResponse.appointments)
      setRecords(recordResponse.consultations)
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load your appointments')
    } finally {
      setRefreshing(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const upcoming = (appointments ?? [])
    .filter((item) => isUpcoming(item.appointmentDate) && isActiveStatus(item.status))
    .sort((a, b) =>
      `${a.appointmentDate}${a.slotTime}`.localeCompare(`${b.appointmentDate}${b.slotTime}`),
    )
  const next = upcoming[0]
  const completedAppointments = (appointments ?? []).filter(
    (item) => item.status === 'completed',
  )
  const completed = completedAppointments.length
  const active = (appointments ?? []).filter((item) => isActiveStatus(item.status)).length
  const recentCompleted = completedAppointments.slice(0, 3)
  const pendingRatings = recentCompleted.filter((item) => !item.rating).length
  const name = me?.patient?.fullName ?? me?.user.name ?? 'there'

  return (
    <div className="space-y-6 lg:space-y-7">
      <PageHeader
        eyebrow="Patient dashboard"
        title={`${greeting()}, ${name.split(' ')[0]}`}
        description="Your bookings, queue token and live status — read directly from the MediQueue database."
        action={
          <>
            <NotificationBell />
            <Link to="/app/doctors" className={buttonClasses({ size: 'md' })}>
              <Stethoscope className="h-4 w-4" aria-hidden />
              Find a doctor
            </Link>
            <Link to="/app/care" className={buttonClasses({ size: 'md', variant: 'secondary' })}>
              <Building2 className="h-4 w-4" aria-hidden />
              Hospitals
            </Link>
          </>
        }
      />

      {error ? <ErrorNote message={error} /> : null}

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <StatCard
          label="Upcoming bookings"
          value={appointments === null ? '—' : upcoming.length}
          icon={CalendarDays}
          hint="Scheduled or in queue"
        />
        <StatCard
          label="Active queue entries"
          value={appointments === null ? '—' : active}
          icon={ListOrdered}
          tone="aqua"
          hint="Across all your doctors"
        />
        <StatCard
          label="Completed visits"
          value={appointments === null ? '—' : completed}
          icon={CheckCircle2}
          tone="emerald"
          hint="Marked by the doctor"
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.18fr_0.82fr]">
        <section className="bg-ticket-gradient relative overflow-hidden rounded-2xl border border-white/10 p-5 text-white shadow-[0_32px_66px_-40px_rgba(16,42,67,0.8)] sm:p-7">
          <div aria-hidden className="rule-grid absolute inset-0 opacity-35" />
          <div aria-hidden className="absolute -right-20 -top-20 h-56 w-56 rounded-full border border-white/10" />
          <div aria-hidden className="absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-aqua/10 blur-3xl" />

          <div className="relative flex items-center justify-between gap-4">
            <p className="text-[9px] font-extrabold uppercase tracking-[0.19em] text-aqua">
              Next appointment
            </p>
            <div className="flex items-center gap-2">
              {refreshing ? <Spinner className="h-3.5 w-3.5 text-white/60" /> : null}
              {next ? <StatusPill status={next.status} /> : null}
            </div>
          </div>

          {appointments === null ? (
            <div className="relative mt-8 space-y-4">
              <Skeleton className="h-8 w-2/3 bg-white/10" />
              <Skeleton className="h-3.5 w-1/3 bg-white/10" />
              <Skeleton className="h-16 w-full bg-white/10" />
            </div>
          ) : next ? (
            <div className="relative">
              <div className="mt-5 flex items-start justify-between gap-5">
                <div className="min-w-0">
                  <h2 className="font-display text-[2rem] leading-none text-white sm:text-[2.4rem]">
                    {next.doctorName}
                  </h2>
                  <p className="mt-2 text-[10.5px] font-extrabold uppercase tracking-[0.13em] text-aqua">
                    {next.specialization}
                  </p>
                  <div className="mt-5 space-y-2 text-[11.5px] text-white/62">
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-aqua/80" aria-hidden />
                      <span className="truncate">
                        {next.hospitalName}, {next.hospitalLocality}
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <CalendarCheck2 className="h-3.5 w-3.5 shrink-0 text-aqua/80" aria-hidden />
                      {formatDate(next.appointmentDate)} · {formatTime(next.slotTime)}
                    </p>
                  </div>
                </div>
                <TokenBadge
                  token={next.tokenNo}
                  size="lg"
                  className="shrink-0 border-white/30 bg-white/95 shadow-none"
                />
              </div>

              <div className="mt-6 grid grid-cols-2 divide-x divide-white/10 border-y border-white/10 py-3.5">
                <div className="pr-4">
                  <p className="text-[8.5px] font-extrabold uppercase tracking-[0.14em] text-white/38">
                    Position in queue
                  </p>
                  <p className="mt-1.5 text-[1.35rem] font-extrabold leading-none tabular-nums text-white">
                    {next.queuePosition ? `${next.queuePosition} of ${next.activeInQueue}` : '—'}
                  </p>
                </div>
                <div className="pl-4">
                  <p className="text-[8.5px] font-extrabold uppercase tracking-[0.14em] text-white/38">
                    Patients ahead
                  </p>
                  <p className="mt-1.5 text-[1.35rem] font-extrabold leading-none tabular-nums text-white">
                    {next.queueAhead ?? '—'}
                  </p>
                </div>
              </div>

              <Link
                to={`/app/appointments/${next.id}`}
                className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-[11.5px] font-extrabold text-brand-dark shadow-[0_8px_20px_-14px_rgba(0,0,0,0.4)] transition hover:-translate-y-0.5 hover:bg-brand-soft"
              >
                Track appointment
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>
          ) : (
            <div className="relative mt-6">
              <div className="rounded-xl border border-white/10 bg-white/[0.055] p-5">
                <CalendarDays className="h-5 w-5 text-aqua" aria-hidden />
                <p className="mt-3 font-display text-[1.7rem] leading-none text-white">
                  The calendar is clear.
                </p>
                <p className="mt-2 max-w-sm text-[11.5px] leading-relaxed text-white/55">
                  Find a doctor and book an available slot to reserve a queue token for your visit.
                </p>
                <Link
                  to="/app/doctors"
                  className="mt-4 inline-flex items-center gap-1.5 text-[11.5px] font-extrabold text-white"
                >
                  Browse doctors
                  <ArrowRight className="h-3.5 w-3.5 text-aqua" aria-hidden />
                </Link>
              </div>
            </div>
          )}
        </section>

        <div className="space-y-5">
          <Card className="p-5">
            <CardHeader
              icon={<ListOrdered className="h-4 w-4" aria-hidden />}
              title="Queue at a glance"
              description="Upcoming tokens in order."
            />
            <div className="mt-4">
              {appointments === null ? (
                <div className="space-y-2">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : upcoming.length === 0 ? (
                <p className="rounded-lg border border-dashed border-line/80 px-3 py-5 text-center text-[11px] text-ink-soft">
                  Nothing queued right now.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {upcoming.slice(0, 3).map((item) => (
                    <li key={item.id}>
                      <Link
                        to={`/app/appointments/${item.id}`}
                        className="group flex items-center justify-between gap-3 rounded-lg border border-transparent px-2 py-2 transition hover:border-line/80 hover:bg-paper"
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-brand/10 bg-brand-soft/60 text-[10px] font-extrabold tabular-nums text-brand">
                            #{item.tokenNo}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-[11.5px] font-extrabold text-ink">
                              {item.doctorName}
                            </span>
                            <span className="block text-[9.5px] text-ink-soft">
                              {formatDate(item.appointmentDate)} · {formatTime(item.slotTime)}
                            </span>
                          </span>
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink-soft/35 transition group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <Link
              to="/app/appointments"
              className="mt-3 inline-flex items-center gap-1.5 border-t border-line/65 pt-3 text-[10.5px] font-extrabold text-brand"
            >
              All appointments
              <ArrowRight className="h-3 w-3" aria-hidden />
            </Link>
          </Card>

          <Card className="p-5">
            <CardHeader
              icon={<UserRound className="h-4 w-4" aria-hidden />}
              title="Your details"
              description="From your patient profile."
            />
            <dl className="mt-4 divide-y divide-line/60 text-[11px]">
              <div className="flex justify-between gap-4 py-2 first:pt-0">
                <dt className="text-ink-soft">Name</dt>
                <dd className="truncate font-bold text-ink">{me?.patient?.fullName ?? '—'}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2">
                <dt className="text-ink-soft">Phone</dt>
                <dd className="truncate font-bold text-ink">{me?.patient?.phone ?? '—'}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2">
                <dt className="text-ink-soft">Blood group</dt>
                <dd className="font-bold text-ink">{me?.patient?.bloodGroup ?? '—'}</dd>
              </div>
            </dl>
            <Link
              to="/app/profile"
              className="mt-2 inline-flex items-center gap-1.5 border-t border-line/65 pt-3 text-[10.5px] font-extrabold text-brand"
            >
              Edit profile
              <ArrowRight className="h-3 w-3" aria-hidden />
            </Link>
          </Card>
        </div>
      </div>

      {recentCompleted.length > 0 ? (
        <Card className="overflow-hidden">
          <div className="border-b border-line/70 px-5 py-4 sm:px-6">
            <CardHeader
              icon={<Star className="h-4 w-4" aria-hidden />}
              title={pendingRatings > 0 ? 'How was your consultation?' : 'Your visit ratings'}
              description={
                pendingRatings > 0
                  ? 'Rate the visit if you’d like. Ratings are optional.'
                  : 'The feedback you have shared after recent visits.'
              }
            />
          </div>
          <ul className="divide-y divide-line/60">
            {recentCompleted.map((item) => (
              <li key={item.id} className="px-5 py-4 sm:px-6">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-extrabold text-brand-dark">{item.doctorName}</p>
                    <p className="mt-0.5 text-[10px] text-ink-soft">
                      {item.specialization} · {formatDate(item.appointmentDate)} ·{' '}
                      {formatTime(item.slotTime)}
                    </p>
                  </div>
                </div>
                <div className="mt-2">
                  <RatingPrompt
                    appointment={item}
                    compact
                    onRated={(appointmentId, rating) =>
                      setAppointments((previous) =>
                        previous
                          ? previous.map((appointment) =>
                              appointment.id === appointmentId
                                ? { ...appointment, rating }
                                : appointment,
                            )
                          : previous,
                      )
                    }
                  />
                </div>
              </li>
            ))}
          </ul>
          <div className="border-t border-line/60 px-5 py-3 sm:px-6">
            <Link
              to="/app/appointments"
              className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold text-brand"
            >
              All appointments
              <ArrowRight className="h-3 w-3" aria-hidden />
            </Link>
          </div>
        </Card>
      ) : null}

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-line/70 px-5 py-4 sm:px-6">
          <CardHeader
            icon={<ClipboardList className="h-4 w-4" aria-hidden />}
            title="Medical records"
            description="Consultation notes and prescriptions saved by your doctors."
          />
          {records && records.length > 0 ? (
            <span className="grid h-7 min-w-7 place-items-center rounded-md border border-brand/10 bg-brand-soft px-2 text-[10px] font-extrabold text-brand">
              {records.length}
            </span>
          ) : null}
        </div>

        {records === null ? (
          <div className="space-y-2 p-5 sm:p-6">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : records.length === 0 ? (
          <div className="p-5 sm:p-6">
            <EmptyState
              icon={<ClipboardList className="h-5 w-5" aria-hidden />}
              title="No consultation records yet"
              description="After a visit, your doctor’s notes and prescribed medicines appear here automatically."
            />
          </div>
        ) : (
          <ul className="divide-y divide-line/60">
            {records.map((record) => (
              <li
                key={record.id}
                className="flex flex-col gap-3 px-5 py-4 transition hover:bg-paper/70 sm:flex-row sm:items-center sm:justify-between sm:px-6"
              >
                <div className="min-w-0">
                  <p className="text-[12.5px] font-extrabold text-brand-dark">{record.doctorName}</p>
                  <p className="mt-0.5 text-[10px] text-ink-soft">
                    {record.specialization} · {formatDate(record.appointmentDate)} ·{' '}
                    {formatTime(record.slotTime)}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-ink-soft">
                    <Pill className="h-3 w-3 text-aqua" aria-hidden />
                    {record.medicines.length} medicine{record.medicines.length === 1 ? '' : 's'}
                    {record.diagnosis ? ` · ${record.diagnosis}` : ''}
                  </p>
                </div>
                <Link
                  to={`/app/records/${record.id}`}
                  className={buttonClasses({ size: 'sm', variant: 'secondary' })}
                >
                  View record
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
