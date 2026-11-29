import {
  ArrowLeft,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  Ticket,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import type { AppointmentView } from '@shared/api'
import { RatingPrompt } from '@/components/domain/DoctorRating'
import { Button, buttonClasses } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { ErrorNote, FullPageLoader } from '@/components/ui/Feedback'
import { StatusPill } from '@/components/ui/StatusPill'
import { api } from '@/lib/api'
import { cn } from '@/lib/cn'
import {
  formatAddress,
  formatDateLong,
  formatTime,
  isActiveStatus,
  ordinal,
  STATUS_LABEL,
} from '@/lib/format'
import { useSession } from '@/lib/session'

export function AppointmentDetailPage() {
  const { appointmentId } = useParams()
  const { me } = useSession()
  const isDoctor = me?.user.role === 'doctor'
  const backTo = isDoctor ? '/app/doctor' : '/app/appointments'
  const backLabel = isDoctor ? 'Back to patient queue' : 'Back to appointments'
  const [appointment, setAppointment] = useState<AppointmentView | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  const load = useCallback(
    async (silent = false) => {
      if (!appointmentId) return
      if (!silent) setRefreshing(true)
      try {
        const response = await api.appointment(appointmentId)
        setAppointment(response.appointment)
        setUpdatedAt(new Date())
        setError(null)
      } catch (cause) {
        if (!silent) {
          setError(cause instanceof Error ? cause.message : 'Could not load this appointment')
        }
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [appointmentId],
  )

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!appointment || !isActiveStatus(appointment.status)) return
    const timer = window.setInterval(() => void load(true), 5000)
    return () => window.clearInterval(timer)
  }, [appointment, load])

  async function cancelBooking() {
    if (!appointmentId) return
    setCancelling(true)
    try {
      const response = await api.cancelAppointment(appointmentId)
      setAppointment(response.appointment)
      setConfirmCancel(false)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not cancel this appointment')
    } finally {
      setCancelling(false)
    }
  }

  if (loading) return <FullPageLoader label="Loading appointment" />

  if (error && !appointment) {
    return (
      <div className="space-y-4">
        <Link
          to="/app/appointments"
          className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-brand"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          Back to appointments
        </Link>
        <ErrorNote message={error} />
      </div>
    )
  }

  if (!appointment) return null

  const closed = appointment.status === 'cancelled' || appointment.status === 'no_show'
  const steps = [
    { label: 'Booked', detail: 'Token issued', done: true },
    {
      label: 'In queue',
      detail: 'Waiting for your turn',
      done: ['waiting', 'checked_in', 'in_consultation', 'completed'].includes(
        appointment.status,
      ),
    },
    {
      label: 'In consultation',
      detail: 'Doctor has called you',
      done: ['in_consultation', 'completed'].includes(appointment.status),
    },
    {
      label: 'Completed',
      detail: 'Visit closed by the doctor',
      done: appointment.status === 'completed',
    },
  ]

  return (
    <div className="space-y-6">
      <Link
        to={backTo}
        className="inline-flex items-center gap-1.5 text-[11px] font-bold text-ink-soft transition hover:text-brand"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
        {backLabel}
      </Link>

      {isDoctor && !appointment.isDemo ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-brand/15 bg-brand-soft/45 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand text-white">
              <Stethoscope className="h-4 w-4" aria-hidden />
            </span>
            <div>
              <p className="text-[12px] font-extrabold text-brand-dark">Consultation &amp; prescription</p>
              <p className="mt-0.5 text-[10px] text-ink-soft">
                Write notes and prescribe medicines for this patient.
              </p>
            </div>
          </div>
          <Link
            to={`/app/doctor/appointments/${appointment.id}/consultation`}
            className={buttonClasses({ size: 'sm' })}
          >
            Open consultation
          </Link>
        </div>
      ) : null}

      <section className="overflow-hidden rounded-2xl border border-line/85 bg-white shadow-lift">
        <div className="bg-ticket-gradient relative overflow-hidden p-5 text-white sm:p-7">
          <div aria-hidden className="rule-grid absolute inset-0 opacity-30" />
          <div aria-hidden className="absolute -right-20 -top-24 h-64 w-64 rounded-full border border-white/10" />
          <div aria-hidden className="absolute -bottom-28 right-1/3 h-56 w-56 rounded-full bg-aqua/12 blur-3xl" />

          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-[9px] font-extrabold uppercase tracking-[0.18em] text-aqua">
                <Ticket className="h-3.5 w-3.5" aria-hidden />
                Queue ticket
              </span>
              <StatusPill status={appointment.status} />
            </div>

            <div className="mt-5 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <h1 className="font-display text-[2.2rem] leading-[0.98] text-white sm:text-[2.75rem]">
                  {appointment.doctorName}
                </h1>
                <p className="mt-2 text-[10px] font-extrabold uppercase tracking-[0.13em] text-aqua/85">
                  {appointment.specialization}
                </p>
                <div className="mt-4 space-y-1.5 text-[11px] text-white/60">
                  <p className="flex items-center gap-2">
                    <CalendarCheck2 className="h-3.5 w-3.5 shrink-0 text-aqua/75" aria-hidden />
                    {formatDateLong(appointment.appointmentDate)} · {formatTime(appointment.slotTime)}
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-aqua/75" aria-hidden />
                    {appointment.hospitalName}, {appointment.hospitalLocality}
                  </p>
                </div>
              </div>

              <div className="relative flex shrink-0 items-center gap-4 rounded-xl border border-white/15 bg-white/[0.07] p-4 backdrop-blur-sm">
                <div>
                  <p className="text-[8.5px] font-extrabold uppercase tracking-[0.15em] text-white/38">
                    Your token
                  </p>
                  <p className="mt-1 text-[3.8rem] font-extrabold leading-[0.8] tracking-[-0.06em] text-white tabular-nums sm:text-[4.6rem]">
                    {String(appointment.tokenNo).padStart(2, '0')}
                  </p>
                </div>
                <span className="h-14 w-px bg-white/12" />
                <div className="max-w-[7rem]">
                  <p className="text-[8px] font-extrabold uppercase tracking-[0.13em] text-white/38">
                    Position
                  </p>
                  <p className="mt-1 font-display text-[1.5rem] leading-none text-aqua">
                    {appointment.queuePosition ? ordinal(appointment.queuePosition) : '—'}
                  </p>
                  <p className="mt-1 text-[8.5px] leading-tight text-white/40">
                    {appointment.queueAhead === 0
                      ? 'No one ahead'
                      : appointment.queueAhead
                        ? `${appointment.queueAhead} ahead`
                        : STATUS_LABEL[appointment.status]}
                  </p>
                </div>
              </div>
            </div>

            {isActiveStatus(appointment.status) ? (
              <p className="mt-5 border-t border-white/10 pt-3 text-[10.5px] text-white/60">
                {appointment.queuePosition
                  ? `You are ${ordinal(appointment.queuePosition)} in a queue of ${appointment.activeInQueue}.`
                  : 'You are in this queue.'}{' '}
                {appointment.queueAhead === 0
                  ? 'No patients are ahead of you.'
                  : appointment.queueAhead !== null
                    ? `${appointment.queueAhead} patient${appointment.queueAhead === 1 ? '' : 's'} ahead of you.`
                    : 'Queue position updates live.'}
              </p>
            ) : (
              <p className="mt-5 border-t border-white/10 pt-3 text-[10.5px] text-white/55">
                This token is no longer part of the active queue.
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 divide-x divide-line/70 sm:grid-cols-4">
          {[
            { label: 'Status', value: STATUS_LABEL[appointment.status] },
            { label: 'Patients ahead', value: appointment.queueAhead ?? '—' },
            { label: 'Patient', value: appointment.patientName },
            {
              label: 'Live updates',
              value: isActiveStatus(appointment.status) ? 'Every 5 seconds' : 'Queue closed',
            },
          ].map((item, index) => (
            <div key={item.label} className={cn('px-4 py-3.5', index >= 2 && 'border-t border-line/70 sm:border-t-0')}>
              <p className="text-[8.5px] font-extrabold uppercase tracking-[0.12em] text-ink-soft/60">
                {item.label}
              </p>
              <p className="mt-1 truncate text-[11px] font-extrabold text-brand-dark">{item.value}</p>
            </div>
          ))}
        </div>
      </section>

      {error ? <ErrorNote message={error} /> : null}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="p-5 sm:p-6">
          <CardHeader
            icon={<Stethoscope className="h-4 w-4" aria-hidden />}
            title="Visit progress"
            description="Updated by the doctor’s workspace, not by this page."
            action={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void load()}
                disabled={refreshing}
                aria-label="Refresh appointment"
              >
                <RefreshCw className={cn('h-3.5 w-3.5', refreshing && 'animate-spin')} aria-hidden />
                Refresh
              </Button>
            }
          />

          {closed ? (
            <div className="mt-5 flex items-start gap-3 rounded-lg border border-rose-200/70 bg-rose-50/75 px-4 py-3.5">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden />
              <div>
                <p className="text-[11.5px] font-extrabold text-rose-700">
                  This appointment is {STATUS_LABEL[appointment.status].toLowerCase()}
                </p>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-rose-600/85">
                  The token is no longer part of the active queue.
                </p>
              </div>
            </div>
          ) : (
            <ol className="mt-5">
              {steps.map((step, index) => (
                <li key={step.label} className="flex gap-3.5">
                  <div className="flex flex-col items-center">
                    <span
                      className={cn(
                        'grid h-7 w-7 place-items-center rounded-full border transition-colors',
                        step.done
                          ? 'border-brand bg-brand text-white'
                          : 'border-line-strong/80 bg-white text-ink-soft',
                      )}
                    >
                      {step.done ? (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                      ) : (
                        <span className="text-[9px] font-extrabold">{index + 1}</span>
                      )}
                    </span>
                    {index < steps.length - 1 ? (
                      <span
                        className={cn('my-1 w-px flex-1', step.done ? 'bg-brand/35' : 'bg-line')}
                      />
                    ) : null}
                  </div>
                  <div className={cn('pb-5', index === steps.length - 1 && 'pb-0')}>
                    <p className={cn('text-[11.5px] font-extrabold', step.done ? 'text-brand-dark' : 'text-ink-soft')}>
                      {step.label}
                    </p>
                    <p className="mt-0.5 text-[10px] text-ink-soft">{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}

          {isActiveStatus(appointment.status) && !isDoctor ? (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-4">
              <p className="text-[10.5px] text-ink-soft">Can’t make it? Free the slot for someone else.</p>
              <Button variant="secondary" size="sm" onClick={() => setConfirmCancel(true)}>
                Cancel appointment
              </Button>
            </div>
          ) : null}

          {appointment.status === 'completed' && !isDoctor ? (
            <div className="mt-5 border-t border-line/70 pt-5">
              <RatingPrompt
                appointment={appointment}
                onRated={(_, rating) => setAppointment({ ...appointment, rating })}
              />
            </div>
          ) : null}
        </Card>

        <div className="space-y-5">
          <Card className="p-5 sm:p-6">
            <CardHeader
              icon={<MapPin className="h-4 w-4" aria-hidden />}
              title="Where to go"
              description={`${appointment.hospitalName} · ${formatAddress([appointment.hospitalLocality, appointment.hospitalCity])}`}
            />
            <div className="mt-4 rounded-lg border border-line/70 bg-paper px-3.5 py-3">
              <p className="flex items-start gap-2 text-[10.5px] leading-relaxed text-ink-soft">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand/65" aria-hidden />
                {formatAddress([appointment.hospitalLocality, appointment.hospitalCity])}
              </p>
            </div>
            <Link
              to={`/app/hospitals/${appointment.hospitalId}`}
              className={buttonClasses({ size: 'sm', variant: 'secondary', className: 'mt-3' })}
            >
              Hospital details
            </Link>
          </Card>

          <Card className="p-5 sm:p-6">
            <CardHeader icon={<Clock className="h-4 w-4" aria-hidden />} title="Booking details" />
            <dl className="mt-4 divide-y divide-line/60 text-[10.5px]">
              <div className="flex justify-between gap-3 py-2 first:pt-0">
                <dt className="text-ink-soft">Patient</dt>
                <dd className="truncate font-bold text-ink">{appointment.patientName}</dd>
              </div>
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-ink-soft">Date</dt>
                <dd className="font-bold text-ink">{formatDateLong(appointment.appointmentDate)}</dd>
              </div>
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-ink-soft">Time</dt>
                <dd className="font-bold text-ink">{formatTime(appointment.slotTime)}</dd>
              </div>
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-ink-soft">Token</dt>
                <dd className="font-bold text-ink tabular-nums">#{appointment.tokenNo}</dd>
              </div>
              {appointment.reason ? (
                <div className="py-2">
                  <dt className="text-ink-soft">Reason</dt>
                  <dd className="mt-1 rounded-md bg-paper px-2.5 py-2 text-[10px] leading-relaxed text-ink">
                    {appointment.reason}
                  </dd>
                </div>
              ) : null}
            </dl>
            {updatedAt ? (
              <p className="mt-3 flex items-center gap-1.5 border-t border-line/60 pt-3 text-[9px] text-ink-soft">
                <span className="h-1 w-1 rounded-full bg-aqua" aria-hidden />
                Last checked{' '}
                {updatedAt.toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </p>
            ) : null}
          </Card>
        </div>
      </div>

      {confirmCancel ? (
        <ConfirmDialog
          titleId="cancel-title"
          title="Cancel this appointment?"
          subtitle={`Token #${appointment.tokenNo}`}
          description="The slot will be released for another patient. This token will not be reissued, and the appointment cannot be restored."
          icon={XCircle}
          tone="danger"
          busy={cancelling}
          cancelLabel="Keep appointment"
          confirmLabel="Yes, cancel"
          busyLabel="Cancelling…"
          confirmVariant="danger"
          onConfirm={() => void cancelBooking()}
          onClose={() => setConfirmCancel(false)}
          footer={
            <div className="flex items-center gap-1.5 border-t border-line/60 bg-paper px-5 py-2.5 text-[8.5px] font-semibold uppercase tracking-[0.08em] text-ink-soft/65">
              <ShieldCheck className="h-3 w-3 text-aqua" aria-hidden />
              Cancellation is immediate
            </div>
          }
        />
      ) : null}
    </div>
  )
}
