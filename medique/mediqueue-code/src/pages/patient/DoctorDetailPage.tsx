import {
  ArrowLeft,
  BadgeIndianRupee,
  CalendarCheck2,
  Clock,
  GraduationCap,
  MapPin,
  ShieldCheck,
  Stethoscope,
  Ticket,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import type { BookingChallenge, DoctorDetail, SlotDay } from '@shared/api'
import { RatingSummary } from '@/components/domain/DoctorRating'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { ErrorNote, FullPageLoader } from '@/components/ui/Feedback'
import { Field, Input, Textarea } from '@/components/ui/Field'
import { api, ApiError } from '@/lib/api'
import { cn } from '@/lib/cn'
import {
  dayOfMonth,
  formatCurrency,
  formatDateLong,
  formatTime,
  initials,
  weekdayShort,
} from '@/lib/format'
import { useSession } from '@/lib/session'

export function DoctorDetailPage() {
  const { doctorId } = useParams()
  const navigate = useNavigate()
  const { me, refresh } = useSession()

  const [doctor, setDoctor] = useState<DoctorDetail | null>(null)
  const [imageFailed, setImageFailed] = useState(false)
  useEffect(() => setImageFailed(false), [doctor?.picture])
  const [days, setDays] = useState<SlotDay[]>([])
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [patientName, setPatientName] = useState(me?.patient?.fullName ?? me?.user.name ?? '')
  const [patientPhone, setPatientPhone] = useState(me?.patient?.phone ?? '')
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [bookingError, setBookingError] = useState<string | null>(null)
  const [challenge, setChallenge] = useState<BookingChallenge | null>(null)
  const [challengeAnswer, setChallengeAnswer] = useState('')
  // Honeypot for automated submissions; a real patient never sees or fills it.
  const [website, setWebsite] = useState('')
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID())
  const emailVerified = me?.user.emailVerified === true
  const [verifyBusy, setVerifyBusy] = useState(false)
  const [verifyNotice, setVerifyNotice] = useState<string | null>(null)
  const [devVerifyUrl, setDevVerifyUrl] = useState<string | null>(null)

  useEffect(() => {
    // A new slot is a new booking intent, so repeated clicks on one slot stay
    // idempotent without blocking a legitimate re-selection.
    setIdempotencyKey(crypto.randomUUID())
    setChallenge(null)
    setChallengeAnswer('')
  }, [selectedDate, selectedSlot])

  useEffect(() => {
    // The verification link opens in another tab. Re-read the session when the
    // patient comes back so the booking form unlocks without a manual reload.
    const onFocus = () => void refresh().catch(() => undefined)
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [refresh])

  const load = useCallback(
    async (keepDate?: string | null) => {
      if (!doctorId) return
      const response = await api.slots(doctorId)
      setDoctor(response.doctor)
      setDays(response.days)
      const firstAvailable = response.days.find((day) => day.slots.some((slot) => slot.available))
      const keep = keepDate && response.days.some((day) => day.date === keepDate)
      setSelectedDate(keep ? keepDate : firstAvailable?.date ?? response.days[0]?.date ?? null)
      setSelectedSlot(null)
    },
    [doctorId],
  )

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    load()
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : 'Could not load this doctor')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [load])

  const selectedDay = days.find((day) => day.date === selectedDate)
  const availableSlots = selectedDay?.slots.filter((slot) => slot.available) ?? []
  const canSubmit = Boolean(
    emailVerified && selectedDate && selectedSlot && patientName.trim().length > 1,
  )

  async function requestVerification() {
    setVerifyBusy(true)
    setVerifyNotice(null)
    setDevVerifyUrl(null)
    try {
      const result = await api.requestEmailVerification()
      if (result.alreadyVerified) {
        setVerifyNotice('This email is already verified. Refresh to book.')
      } else if (result.devVerifyUrl) {
        setDevVerifyUrl(result.devVerifyUrl)
        setVerifyNotice('Mail is not configured locally, so use the development link below.')
      } else {
        setVerifyNotice('Verification email sent. Open the link, then come back and book.')
      }
    } catch (cause) {
      setVerifyNotice(
        cause instanceof ApiError ? cause.message : 'Could not send the verification email.',
      )
    } finally {
      setVerifyBusy(false)
    }
  }

  async function requestChallenge(): Promise<BookingChallenge> {
    const next = await api.bookingChallenge()
    setChallenge(next)
    setChallengeAnswer('')
    return next
  }

  async function submitBooking() {
    if (!doctorId || !selectedDate || !selectedSlot) return
    setSubmitting(true)
    setBookingError(null)
    try {
      // Reuse the visible check when the patient is answering it; otherwise
      // fetch a fresh server-issued proof for this attempt.
      const proof =
        challenge && (!challenge.question || challengeAnswer.trim())
          ? challenge
          : await requestChallenge()

      if (proof.question && !challengeAnswer.trim()) {
        setSubmitting(false)
        return
      }

      const response = await api.book(
        {
          doctorId,
          date: selectedDate,
          slotTime: selectedSlot,
          patientName: patientName.trim(),
          patientPhone: patientPhone.trim() || undefined,
          reason: reason.trim() || undefined,
          challengeToken: proof.token,
          challengeAnswer: challengeAnswer.trim() || undefined,
          website: website || undefined,
        },
        idempotencyKey,
      )
      navigate(`/app/appointments/${response.appointment.id}`)
    } catch (cause) {
      setBookingError(cause instanceof Error ? cause.message : 'Could not book this slot')
      setSubmitting(false)
      setChallenge(null)
      if (
        cause instanceof ApiError &&
        (cause.code === 'verification_required' || cause.code === 'verification_failed')
      ) {
        await requestChallenge().catch(() => undefined)
      }
      if (selectedDate) void load(selectedDate).catch(() => undefined)
    }
  }

  if (loading) return <FullPageLoader label="Loading availability" />

  if (error || !doctor) {
    return (
      <div className="space-y-4">
        <Link to="/app/care" className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-brand">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          Back to find care
        </Link>
        <ErrorNote message={error ?? 'Doctor not found'} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Link
        to={`/app/hospitals/${doctor.hospital.id}`}
        className="inline-flex items-center gap-1.5 text-[11px] font-bold text-ink-soft transition hover:text-brand"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
        Back to {doctor.hospital.name}
      </Link>

      <section className="relative overflow-hidden rounded-2xl border border-line/85 bg-white shadow-card">
        <div aria-hidden className="h-16 bg-brand-gradient sm:h-20">
          <div aria-hidden className="rule-grid h-full w-full opacity-30" />
        </div>
        <div className="relative px-5 pb-5 sm:px-7 sm:pb-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-end gap-4">
              {doctor.picture && !imageFailed ? (
                <img
                  src={doctor.picture}
                  alt={doctor.name}
                  className="-mt-9 h-20 w-20 shrink-0 rounded-xl border-4 border-white object-cover shadow-card sm:h-24 sm:w-24"
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                />
              ) : (
                <span className="-mt-9 grid h-20 w-20 shrink-0 place-items-center rounded-xl border-4 border-white bg-brand-gradient text-xl font-extrabold text-white shadow-card sm:h-24 sm:w-24">
                  {initials(doctor.name)}
                </span>
              )}
              <div className="pb-1">
                <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-brand">
                  {doctor.specialization}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <RatingSummary average={doctor.ratingAverage} count={doctor.ratingCount} />
                  {doctor.isDemo ? <Badge tone="amber">Demo profile</Badge> : <Badge tone="outline">Unverified</Badge>}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-xl border border-line/80 bg-paper px-4 py-3 sm:mt-9">
              <div>
                <p className="text-[8.5px] font-extrabold uppercase tracking-[0.14em] text-ink-soft/65">
                  Consultation
                </p>
                <p className="mt-1 inline-flex items-center gap-1 text-[1.4rem] font-extrabold leading-none text-brand-dark">
                  <BadgeIndianRupee className="h-4 w-4 text-brand/65" aria-hidden />
                  {formatCurrency(doctor.consultationFee)}
                </p>
              </div>
              <span className="h-8 w-px bg-line" />
              <div>
                <p className="text-[8.5px] font-extrabold uppercase tracking-[0.14em] text-ink-soft/65">
                  Slot
                </p>
                <p className="mt-1 text-[13px] font-extrabold text-brand-dark">{doctor.slotMinutes} min</p>
              </div>
            </div>
          </div>

          <h1 className="mt-4 font-display text-[2.3rem] leading-none text-brand-dark sm:text-[2.8rem]">
            {doctor.name}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-ink-soft">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-brand/65" aria-hidden />
              {doctor.hospitalName}, {doctor.hospital.locality}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <GraduationCap className="h-3.5 w-3.5 text-brand/65" aria-hidden />
              {doctor.qualification} · {doctor.experienceYears} yrs
            </span>
            {doctor.roomNumber ? (
              <span className="inline-flex items-center gap-1.5">
                <Stethoscope className="h-3.5 w-3.5 text-brand/65" aria-hidden />
                {doctor.roomNumber}
              </span>
            ) : null}
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {doctor.languages ? <Badge tone="outline">{doctor.languages}</Badge> : null}
            {doctor.phone ? <Badge tone="outline">{doctor.phone}</Badge> : null}
            <Badge tone="outline">{doctor.slotMinutes} min slots</Badge>
          </div>

          {doctor.isDemo ? (
            <p className="mt-4 rounded-lg border border-amber-200/80 bg-amber-50/80 px-3.5 py-2.5 text-[10.5px] leading-relaxed text-amber-800">
              Fictional demo profile created for the MediQueue showcase. This doctor is not a real
              medical professional, and appointments booked here use sample demonstration data.
            </p>
          ) : null}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4">
          <Card className="p-5 sm:p-6">
            <CardHeader
              icon={<CalendarCheck2 className="h-4 w-4" aria-hidden />}
              title="Choose a date"
              description="Live availability from this doctor’s weekly schedule and existing bookings."
            />

            <div className="scrollbar-none mt-4 flex gap-2 overflow-x-auto pb-1">
              {days.map((day) => {
                const free = day.slots.filter((slot) => slot.available).length
                const active = day.date === selectedDate
                return (
                  <button
                    key={day.date}
                    type="button"
                    onClick={() => {
                      setSelectedDate(day.date)
                      setSelectedSlot(null)
                    }}
                    className={cn(
                      'relative flex min-w-[4.5rem] shrink-0 flex-col items-center overflow-hidden rounded-lg border px-2.5 py-2.5 transition duration-200',
                      active
                        ? 'border-brand-dark bg-brand-dark text-white shadow-[0_10px_20px_-16px_rgba(16,42,67,0.8)]'
                        : 'border-line/85 bg-white text-ink hover:border-brand/30 hover:bg-paper',
                    )}
                    aria-pressed={active}
                  >
                    {active ? <span aria-hidden className="absolute inset-x-0 top-0 h-[2px] bg-aqua" /> : null}
                    <span
                      className={cn(
                        'text-[8.5px] font-extrabold uppercase tracking-[0.12em]',
                        active ? 'text-white/55' : 'text-ink-soft/70',
                      )}
                    >
                      {weekdayShort(day.weekday)}
                    </span>
                    <span className="mt-1 text-[1.15rem] font-extrabold leading-none tabular-nums">
                      {dayOfMonth(day.date)}
                    </span>
                    <span
                      className={cn(
                        'mt-1 text-[8px] font-bold',
                        active ? 'text-aqua' : free > 0 ? 'text-brand' : 'text-ink-soft/60',
                      )}
                    >
                      {free > 0 ? `${free} free` : 'full'}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="mt-5 border-t border-line/70 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-[11.5px] font-extrabold text-brand-dark">
                  <Clock className="h-3.5 w-3.5 text-brand" aria-hidden />
                  {selectedDate ? formatDateLong(selectedDate) : 'Select a date'}
                </h3>
                <span className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-ink-soft">
                  {availableSlots.length} slot{availableSlots.length === 1 ? '' : 's'} available
                </span>
              </div>

              {availableSlots.length === 0 ? (
                <p className="mt-4 rounded-lg border border-dashed border-line-strong/70 bg-paper px-4 py-3 text-[11px] text-ink-soft">
                  No open slots on this day. Try another date from the row above.
                </p>
              ) : (
                <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {selectedDay?.slots.map((slot) => {
                    const active = slot.time === selectedSlot
                    return (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => setSelectedSlot(slot.time)}
                        className={cn(
                          'rounded-lg border px-2 py-2 text-[10.5px] font-bold transition duration-150',
                          active
                            ? 'border-brand bg-brand text-white shadow-[0_6px_14px_-10px_rgba(8,127,140,0.8)]'
                            : slot.available
                              ? 'border-line/85 bg-white text-ink hover:border-brand/35 hover:text-brand'
                              : 'cursor-not-allowed border-line/50 bg-mist/60 text-ink-soft/40 line-through',
                        )}
                        aria-pressed={active}
                      >
                        {formatTime(slot.time)}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </Card>

          {doctor.bio ? (
            <Card className="p-5 sm:p-6">
              <h2 className="flex items-center gap-2 text-[11.5px] font-extrabold text-brand-dark">
                <Stethoscope className="h-3.5 w-3.5 text-brand" aria-hidden />
                About this doctor
              </h2>
              <p className="mt-2.5 text-[11.5px] leading-relaxed text-ink-soft">{doctor.bio}</p>
            </Card>
          ) : null}
        </div>

        <div>
          <Card className="overflow-hidden lg:sticky lg:top-24">
            <div className="bg-ticket-gradient relative overflow-hidden px-5 py-4 text-white">
              <div aria-hidden className="rule-grid absolute inset-0 opacity-30" />
              <div className="relative flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/[0.06] text-aqua">
                  <Ticket className="h-3.5 w-3.5" aria-hidden />
                </span>
                <div>
                  <p className="text-[11.5px] font-extrabold text-white">Confirm your booking</p>
                  <p className="mt-0.5 text-[9px] font-semibold text-white/45">
                    A unique token is issued for this doctor and date.
                  </p>
                </div>
              </div>
              <div className="relative mt-4 border-t border-white/10 pt-3">
                {selectedSlot && selectedDate ? (
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p className="font-display text-[1.7rem] leading-none text-white">
                        {formatTime(selectedSlot)}
                      </p>
                      <p className="mt-1 text-[9.5px] text-white/55">
                        {formatDateLong(selectedDate)} · {doctor.name}
                      </p>
                    </div>
                    <span className="rounded-md border border-aqua/25 bg-aqua/10 px-2 py-1 text-[8px] font-extrabold uppercase tracking-[0.12em] text-aqua">
                      Selected
                    </span>
                  </div>
                ) : (
                  <p className="text-[10px] leading-relaxed text-white/50">
                    Pick a date and time slot to continue.
                  </p>
                )}
              </div>
            </div>

            <div className="p-5">
              <div className="space-y-3.5">
                <Field label="Patient name" htmlFor="booking-name">
                  <Input
                    id="booking-name"
                    value={patientName}
                    onChange={(event) => setPatientName(event.target.value)}
                    placeholder="Full name"
                    autoComplete="name"
                  />
                </Field>
                <Field label="Phone (optional)" htmlFor="booking-phone">
                  <Input
                    id="booking-phone"
                    value={patientPhone}
                    onChange={(event) => setPatientPhone(event.target.value)}
                    placeholder="+91 90000 00000"
                    inputMode="tel"
                  />
                </Field>
                <Field label="Reason for visit (optional)" htmlFor="booking-reason">
                  <Textarea
                    id="booking-reason"
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    placeholder="Briefly describe the concern"
                    maxLength={300}
                    className="min-h-[88px]"
                  />
                </Field>
              </div>

              <input
                type="text"
                name="website"
                value={website}
                onChange={(event) => setWebsite(event.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden
                className="pointer-events-none absolute -left-[9999px] h-0 w-0 opacity-0"
              />

              {challenge?.question ? (
                <div className="mt-4 rounded-lg border border-brand/25 bg-brand/[0.04] px-3.5 py-3">
                  <p className="text-[9px] font-extrabold uppercase tracking-[0.12em] text-brand">
                    Quick verification
                  </p>
                  <p className="mt-1 text-[11px] font-semibold text-ink">{challenge.question}</p>
                  <Input
                    value={challengeAnswer}
                    onChange={(event) => setChallengeAnswer(event.target.value)}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="Your answer"
                    aria-label="Verification answer"
                    className="mt-2 h-8"
                  />
                </div>
              ) : null}

                      {!emailVerified ? (
                <div className="mt-4 rounded-lg border border-amber-300/70 bg-amber-50 px-3.5 py-3">
                  <p className="text-[9px] font-extrabold uppercase tracking-[0.12em] text-amber-700">
                    Verify your email to book
                  </p>
                  <p className="mt-1 text-[10.5px] leading-relaxed text-amber-900/80">
                    Only patients with a confirmed email address can reserve a slot. We will send
                    a single-use link to {me?.user.email ?? 'your email'}.
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-2.5"
                    disabled={verifyBusy}
                    onClick={() => void requestVerification()}
                  >
                    {verifyBusy ? 'Sending…' : 'Send verification link'}
                  </Button>
                  {verifyNotice ? (
                    <p className="mt-2 text-[10px] leading-relaxed text-amber-900">{verifyNotice}</p>
                  ) : null}
                  {devVerifyUrl ? (
                    <a
                      href={devVerifyUrl}
                      className="mt-1 block break-all text-[10px] font-bold text-brand underline"
                    >
                      Open local verification link
                    </a>
                  ) : null}
                </div>
              ) : null}

              {bookingError ? <ErrorNote message={bookingError} className="mt-4" /> : null}

              <Button
                fullWidth
                className="mt-4"
                disabled={!canSubmit || submitting}
                onClick={() => void submitBooking()}
              >
                {submitting ? 'Issuing token…' : 'Confirm booking'}
              </Button>
              <p className="mt-3 flex items-start justify-center gap-1.5 text-center text-[9.5px] leading-relaxed text-ink-soft">
                <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-aqua" aria-hidden />
                Your slot is reserved as soon as you confirm.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
