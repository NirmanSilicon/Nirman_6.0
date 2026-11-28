import { ArrowRight, CalendarDays, Clock, History, MapPin, Ticket } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import type { AppointmentView } from '@shared/api'
import { buttonClasses } from '@/components/ui/Button'
import { EmptyState, ErrorNote, FullPageLoader } from '@/components/ui/Feedback'
import { PageHeader } from '@/components/ui/Layout'
import { StatusPill } from '@/components/ui/StatusPill'
import { TokenBadge } from '@/components/ui/TokenBadge'
import { api } from '@/lib/api'
import { formatDate, formatTime, isActiveStatus, isUpcoming } from '@/lib/format'

function AppointmentRow({ appointment }: { appointment: AppointmentView }) {
  return (
    <Link
      to={`/app/appointments/${appointment.id}`}
      className="lift group relative flex flex-col gap-3 overflow-hidden rounded-xl border border-line/85 bg-white p-4 shadow-card hover:border-brand/25 sm:flex-row sm:items-center sm:justify-between"
    >
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 w-[2px] origin-top scale-y-0 bg-gradient-to-b from-brand to-aqua transition-transform duration-300 group-hover:scale-y-100"
      />
      <div className="flex items-start gap-3.5">
        <TokenBadge token={appointment.tokenNo} size="md" className="mt-0.5" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="text-[12.5px] font-extrabold tracking-[-0.01em] text-brand-dark">
              {appointment.doctorName}
            </p>
            <span className="text-[9px] font-extrabold uppercase tracking-[0.09em] text-brand">
              {appointment.specialization}
            </span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-ink-soft">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3 w-3 text-brand/55" aria-hidden />
              {appointment.hospitalName}, {appointment.hospitalLocality}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3 w-3 text-brand/55" aria-hidden />
              {formatDate(appointment.appointmentDate)} · {formatTime(appointment.slotTime)}
            </span>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-line/60 pt-2.5 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
        <StatusPill status={appointment.status} />
        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-brand">
          View ticket
          <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" aria-hidden />
        </span>
      </div>
    </Link>
  )
}

export function AppointmentsPage() {
  const [appointments, setAppointments] = useState<AppointmentView[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api
      .appointments()
      .then((response) => setAppointments(response.appointments))
      .catch((cause: unknown) =>
        setError(cause instanceof Error ? cause.message : 'Could not load your appointments'),
      )
  }, [])

  if (appointments === null && !error) return <FullPageLoader label="Loading appointments" />

  const all = appointments ?? []
  const upcoming = all
    .filter((item) => isUpcoming(item.appointmentDate) && isActiveStatus(item.status))
    .sort((a, b) => `${a.appointmentDate}${a.slotTime}`.localeCompare(`${b.appointmentDate}${b.slotTime}`))
  const past = all.filter((item) => !upcoming.includes(item))

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Appointments"
        title="Your bookings."
        description="Every visit, token and live queue position in one place."
        action={
          <Link to="/app/care" className={buttonClasses({ size: 'md' })}>
            <CalendarDays className="h-3.5 w-3.5" aria-hidden />
            Book another
          </Link>
        }
      />

      <div className="grid grid-cols-3 divide-x divide-line/75 overflow-hidden rounded-xl border border-line/85 bg-white shadow-card">
        {[
          { label: 'Upcoming', value: upcoming.length, icon: CalendarDays },
          { label: 'Past & closed', value: past.length, icon: History },
          { label: 'Total bookings', value: all.length, icon: Ticket },
        ].map((stat) => {
          const Icon = stat.icon
          return (
            <div key={stat.label} className="px-3 py-3.5 sm:px-4">
              <p className="flex items-center gap-1.5 text-[8px] font-extrabold uppercase tracking-[0.1em] text-ink-soft/65 sm:text-[8.5px]">
                <Icon className="h-3 w-3 text-brand/55" aria-hidden />
                <span className="truncate">{stat.label}</span>
              </p>
              <p className="mt-1 text-[1.3rem] font-extrabold leading-none tabular-nums text-brand-dark">
                {stat.value}
              </p>
            </div>
          )
        })}
      </div>

      {error ? <ErrorNote message={error} /> : null}

      <section>
        <div className="mb-3 flex items-center justify-between gap-3 border-b border-line/75 pb-2.5">
          <h2 className="flex items-center gap-2 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-brand-dark">
            <CalendarDays className="h-3.5 w-3.5 text-brand" aria-hidden />
            Upcoming
          </h2>
          <span className="text-[9.5px] font-bold tabular-nums text-ink-soft">{upcoming.length}</span>
        </div>
        {upcoming.length === 0 ? (
          <EmptyState
            icon={<CalendarDays className="h-5 w-5" aria-hidden />}
            title="No upcoming appointments"
            description="Book a slot with a doctor to create your first queue token."
            action={
              <Link to="/app/care" className={buttonClasses({ size: 'sm' })}>
                Find care
              </Link>
            }
          />
        ) : (
          <div className="space-y-2.5">
            {upcoming.map((appointment) => (
              <AppointmentRow key={appointment.id} appointment={appointment} />
            ))}
          </div>
        )}
      </section>

      {past.length > 0 ? (
        <section>
          <div className="mb-3 flex items-center justify-between gap-3 border-b border-line/75 pb-2.5">
            <h2 className="flex items-center gap-2 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-brand-dark">
              <History className="h-3.5 w-3.5 text-brand/60" aria-hidden />
              Past and closed
            </h2>
            <span className="text-[9.5px] font-bold tabular-nums text-ink-soft">{past.length}</span>
          </div>
          <div className="space-y-2.5 opacity-90">
            {past.map((appointment) => (
              <AppointmentRow key={appointment.id} appointment={appointment} />
            ))}
          </div>
        </section>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-4">
        <p className="max-w-lg text-[10px] leading-relaxed text-ink-soft">
          Each doctor has an independent queue, and every token is unique to that doctor and date.
        </p>
        <Link
          to="/help"
          className="text-[10px] font-extrabold text-brand transition hover:text-brand-dark"
        >
          Need help with a booking?
        </Link>
      </div>
    </div>
  )
}
