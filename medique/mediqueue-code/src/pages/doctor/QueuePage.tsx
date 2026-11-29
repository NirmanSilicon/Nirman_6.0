import {
  ArrowRight,
  CheckCircle2,
  Clock,
  ListOrdered,
  Play,
  RefreshCw,
  RotateCcw,
  SkipForward,
  Stethoscope,
  Ticket,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import type { DoctorQueueResponse } from '@shared/api'
import { Badge } from '@/components/ui/Badge'
import { Button, buttonClasses } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState, ErrorNote, FullPageLoader } from '@/components/ui/Feedback'
import { Input } from '@/components/ui/Field'
import { PageHeader, StatCard } from '@/components/ui/Layout'
import { StatusPill } from '@/components/ui/StatusPill'
import { TokenBadge } from '@/components/ui/TokenBadge'
import { ApiError, api } from '@/lib/api'
import { cn } from '@/lib/cn'
import { clinicToday, formatDateLong, formatTime } from '@/lib/format'

type Action = 'check-in' | 'start' | 'complete' | 'no-show'

export function DoctorQueuePage() {
  const [date, setDate] = useState<string>(() => clinicToday())
  const [queue, setQueue] = useState<DoctorQueueResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [needsClaim, setNeedsClaim] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true)
      else setRefreshing(true)
      try {
        const response = await api.doctorQueue(date)
        setQueue(response)
        setNeedsClaim(false)
        setUpdatedAt(new Date())
        setError(null)
      } catch (cause) {
        if (cause instanceof ApiError && cause.code === 'no_doctor_profile') {
          setNeedsClaim(true)
        } else {
          setError(cause instanceof Error ? cause.message : 'Could not load the queue')
        }
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [date],
  )

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (needsClaim) return
    const timer = window.setInterval(() => void load(true), 5000)
    return () => window.clearInterval(timer)
  }, [load, needsClaim])

  async function runAction(appointmentId: string, action: Action) {
    setBusyId(appointmentId)
    setError(null)
    try {
      await api.updateStatus(appointmentId, action)
      await load(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update this appointment')
    } finally {
      setBusyId(null)
    }
  }

  async function callNext() {
    if (!date) return
    setBusyId('next')
    setError(null)
    try {
      await api.nextPatient(date)
      await load(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not call the next patient')
    } finally {
      setBusyId(null)
    }
  }

  async function resetDemoQueue() {
    setBusyId('reset')
    setError(null)
    try {
      await api.resetDemoQueue(date ?? undefined)
      setConfirmReset(false)
      await load(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not reset the demo queue')
    } finally {
      setBusyId(null)
    }
  }

  if (loading) return <FullPageLoader label="Loading your queue" />

  if (needsClaim) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Doctor workspace"
          title="Patient queue."
          description="Link a doctor profile to open your queue."
        />
        <Card className="p-6">
          <EmptyState
            icon={<Stethoscope className="h-5 w-5" aria-hidden />}
            title="No doctor profile linked yet"
            description="Doctor profiles created through registration are linked automatically. If you already have a profile, you can link it to this account."
            action={
              <Link to="/app/doctor/claim" className={buttonClasses({ size: 'sm' })}>
                Link a doctor profile
              </Link>
            }
          />
        </Card>
      </div>
    )
  }

  const waitingCount = queue
    ? queue.stats.scheduled + queue.stats.waiting + queue.stats.checkedIn
    : 0

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Doctor workspace"
        title="Today’s queue."
        description={
          queue
            ? `${queue.doctor.name} · ${queue.doctor.specialization} at ${queue.doctor.hospitalName}. Tokens are issued in booking order.`
            : 'Your OPD queue for the selected day.'
        }
        action={
          <Button
            onClick={() => void callNext()}
            disabled={busyId !== null || !queue?.nextToken || queue.servingToken !== null}
          >
            <SkipForward className="h-3.5 w-3.5" aria-hidden />
            {queue?.nextToken ? `Call token #${queue.nextToken}` : 'No one waiting'}
          </Button>
        }
      />

      <div className="flex flex-col gap-3 rounded-xl border border-line/85 bg-white p-3.5 shadow-card lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <label
            htmlFor="queue-date"
            className="text-[8.5px] font-extrabold uppercase tracking-[0.12em] text-ink-soft/65"
          >
            Queue date
          </label>
          <Input
            id="queue-date"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value || clinicToday())}
            className="h-8 w-auto border-line/80 bg-paper px-2.5 text-[10.5px] font-bold"
          />
          <Button variant="ghost" size="sm" onClick={() => setDate(clinicToday())}>
            Today
          </Button>
          {queue?.appointments.some((appointment) => appointment.isDemo) && date !== clinicToday() ? (
            <span className="rounded border border-amber-200/70 bg-amber-50 px-1.5 py-1 text-[8.5px] font-extrabold uppercase tracking-[0.06em] text-amber-700">
              Demo session
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-[9.5px] font-semibold text-ink-soft">
            <span className="h-1.5 w-1.5 rounded-full bg-aqua pulse-dot" aria-hidden />
            {updatedAt
              ? `Updated ${updatedAt.toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}`
              : 'Live'}
          </span>
          <Button variant="secondary" size="sm" onClick={() => void load(true)} disabled={refreshing}>
            <RefreshCw className={cn('h-3.5 w-3.5', refreshing && 'animate-spin')} aria-hidden />
            Refresh
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setConfirmReset(true)}
            disabled={busyId !== null}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
            Reset demo
          </Button>
        </div>
      </div>

      {error ? <ErrorNote message={error} /> : null}

      <section className="bg-ticket-gradient relative overflow-hidden rounded-2xl border border-white/10 p-5 text-white shadow-lift sm:p-6">
        <div aria-hidden className="rule-grid absolute inset-0 opacity-30" />
        <div aria-hidden className="absolute -right-24 -top-24 h-64 w-64 rounded-full border border-white/10" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[9px] font-extrabold uppercase tracking-[0.18em] text-aqua">
              <span className="h-1.5 w-1.5 rounded-full bg-aqua pulse-dot" aria-hidden />
              {queue?.servingToken ? 'Now serving' : 'Consultation room'}
            </p>
            <p className="mt-3 font-display text-[2.7rem] leading-none text-white sm:text-[3.4rem]">
              {queue?.servingToken
                ? `Token ${String(queue.servingToken).padStart(2, '0')}`
                : 'Room is ready'}
            </p>
            <p className="mt-2 text-[10.5px] text-white/55">
              {queue?.servingToken
                ? 'A patient is currently in consultation.'
                : queue?.nextToken
                  ? `Token #${queue.nextToken} is next in the waiting room.`
                  : 'No patient is waiting for this session.'}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-5 rounded-xl border border-white/12 bg-white/[0.06] px-4 py-3 backdrop-blur-sm">
            <div>
              <p className="text-[8px] font-extrabold uppercase tracking-[0.14em] text-white/38">
                Up next
              </p>
              <p className="mt-1 text-[1.9rem] font-extrabold leading-none tabular-nums text-aqua">
                {queue?.nextToken ? `#${String(queue.nextToken).padStart(2, '0')}` : '—'}
              </p>
            </div>
            <span className="h-9 w-px bg-white/12" />
            <div>
              <p className="text-[8px] font-extrabold uppercase tracking-[0.14em] text-white/38">
                Waiting
              </p>
              <p className="mt-1 text-[1.3rem] font-extrabold leading-none tabular-nums text-white">
                {waitingCount}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Now serving"
          value={queue?.servingToken ? `#${String(queue.servingToken).padStart(2, '0')}` : '—'}
          icon={Clock}
          tone="aqua"
          hint={queue?.servingToken ? 'In consultation' : 'No active consultation'}
        />
        <StatCard
          label="Tokens issued"
          value={queue?.stats.lastIssuedToken ?? 0}
          icon={Ticket}
          hint={queue ? formatDateLong(queue.date) : undefined}
        />
        <StatCard
          label="Waiting"
          value={waitingCount}
          icon={Users}
          tone="amber"
          hint="Scheduled, waiting or checked in"
        />
        <StatCard
          label="Completed"
          value={queue?.stats.completed ?? 0}
          icon={CheckCircle2}
          tone="emerald"
          hint="Closed visits"
        />
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/75 bg-paper px-4 py-3.5 sm:px-5">
          <CardHeader
            icon={<ListOrdered className="h-4 w-4" aria-hidden />}
            title="Tokens in order"
            description="Sequential per doctor and date. Demo entries are fictional sample patients."
          />
          <span className="text-[9px] font-extrabold uppercase tracking-[0.1em] text-ink-soft">
            {queue?.appointments.length ?? 0} total
          </span>
        </div>

        {!queue || queue.appointments.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<ListOrdered className="h-5 w-5" aria-hidden />}
              title="No appointments on this date"
              description="This doctor has no queue for the selected day. Try another date, or book one as a patient."
            />
          </div>
        ) : (
          <ul className="divide-y divide-line/60">
            {queue.appointments.map((appointment) => {
              const busy = busyId === appointment.id
              const canCheckIn = appointment.status === 'scheduled' || appointment.status === 'waiting'
              const canStart =
                appointment.status === 'scheduled' ||
                appointment.status === 'waiting' ||
                appointment.status === 'checked_in'
              const canComplete = appointment.status === 'in_consultation'
              return (
                <li
                  key={appointment.id}
                  className={cn(
                    'flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-mist/20 sm:px-5 xl:flex-row xl:items-center xl:justify-between',
                    appointment.status === 'in_consultation' && 'bg-brand-soft/25',
                  )}
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <TokenBadge token={appointment.tokenNo} size="sm" className="mt-0.5" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-[11.5px] font-extrabold text-brand-dark">
                          {appointment.patientName}
                        </p>
                        {appointment.isDemo ? (
                          <Badge tone="outline" className="border-dashed border-aqua/60 text-brand">
                            Demo
                          </Badge>
                        ) : null}
                      </div>
                      <p className="mt-1 text-[9.5px] text-ink-soft">
                        {appointment.isDemo
                          ? 'Demo queue entry · sample data'
                          : `${formatTime(appointment.slotTime)}${appointment.patientPhone ? ` · ${appointment.patientPhone}` : ''}`}
                      </p>
                      {appointment.reason && !appointment.isDemo ? (
                        <p className="mt-1 line-clamp-1 text-[9.5px] text-ink-soft">{appointment.reason}</p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pl-12 xl:justify-end xl:pl-0">
                    <StatusPill status={appointment.status} />
                    {canCheckIn ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busy}
                        onClick={() => void runAction(appointment.id, 'check-in')}
                      >
                        <UserCheck className="h-3 w-3" aria-hidden />
                        {busy ? 'Updating…' : 'Check in'}
                      </Button>
                    ) : null}
                    {canStart ? (
                      <>
                        <Button size="sm" disabled={busy} onClick={() => void runAction(appointment.id, 'start')}>
                          <Play className="h-3 w-3" aria-hidden />
                          {busy ? 'Updating…' : 'Start'}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={busy}
                          onClick={() => void runAction(appointment.id, 'no-show')}
                        >
                          <UserX className="h-3 w-3" aria-hidden />
                          No-show
                        </Button>
                      </>
                    ) : null}
                    {canComplete ? (
                      <Button size="sm" disabled={busy} onClick={() => void runAction(appointment.id, 'complete')}>
                        <CheckCircle2 className="h-3 w-3" aria-hidden />
                        {busy ? 'Updating…' : 'Complete'}
                      </Button>
                    ) : null}
                    {!appointment.isDemo ? (
                      <Link
                        to={`/app/doctor/appointments/${appointment.id}/consultation`}
                        className="inline-flex items-center gap-1 rounded-md border border-brand/15 bg-brand-soft/40 px-2 py-1.5 text-[9px] font-extrabold text-brand transition hover:bg-brand-soft"
                      >
                        <Stethoscope className="h-3 w-3" aria-hidden />
                        Notes
                      </Link>
                    ) : null}
                    <Link
                      to={`/app/doctor/appointments/${appointment.id}`}
                      className="inline-flex items-center gap-0.5 rounded-md px-1.5 py-1.5 text-[9px] font-extrabold text-ink-soft transition hover:bg-mist hover:text-brand"
                    >
                      Details
                      <ArrowRight className="h-3 w-3" aria-hidden />
                    </Link>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      <p className="flex items-center gap-2 text-[9.5px] leading-relaxed text-ink-soft">
        <span className="h-1 w-1 shrink-0 rounded-full bg-aqua" aria-hidden />
        Token actions save immediately. This queue and the patient’s ticket refresh from the
        database every five seconds.
      </p>

      {confirmReset ? (
        <ConfirmDialog
          titleId="reset-title"
          title="Reset demo queue?"
          subtitle="Five demo patients per doctor"
          description="All five demo patients will return to Waiting status. Tokens and sample bookings stay exactly as they are; only their queue state is reset."
          icon={RotateCcw}
          tone="amber"
          busy={busyId === 'reset'}
          cancelLabel="Keep as is"
          confirmLabel="Reset queue"
          busyLabel="Resetting…"
          confirmIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden />}
          onConfirm={() => void resetDemoQueue()}
          onClose={() => setConfirmReset(false)}
        />
      ) : null}
    </div>
  )
}
