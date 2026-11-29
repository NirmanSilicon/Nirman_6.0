import { CalendarClock, Clock, Plus, RotateCcw, Save, Stethoscope, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import type { AvailabilityBlock, DoctorSchedule } from '@shared/api'
import { Button, buttonClasses } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState, ErrorNote, FullPageLoader, Spinner } from '@/components/ui/Feedback'
import { PageHeader, StatCard } from '@/components/ui/Layout'
import { ApiError, api } from '@/lib/api'
import { cn } from '@/lib/cn'
import { weekdayLong } from '@/lib/format'

/** Monday-first display order; weekday 0 is Sunday. */
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0]

const DAY_START = 9 * 60
const DAY_END = 22 * 60
const BLOCK_MINUTES = 120

const TIME_INPUT_CLASS =
  'h-8 rounded-md border border-line/85 bg-white px-2 text-[10.5px] font-bold text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/12'

function toMinutes(time: string): number {
  const [hour, minute] = time.split(':').map(Number)
  return (hour ?? 0) * 60 + (minute ?? 0)
}

function toTime(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

function normalize(blocks: AvailabilityBlock[]): AvailabilityBlock[] {
  return [...blocks]
    .map(({ weekday, startTime, endTime }) => ({ weekday, startTime, endTime }))
    .sort(
      (a, b) =>
        a.weekday - b.weekday ||
        toMinutes(a.startTime) - toMinutes(b.startTime) ||
        toMinutes(a.endTime) - toMinutes(b.endTime),
    )
}

/** Default for "Add hours": after the day's last block, or mid-morning when it is empty. */
function nextOpening(day: AvailabilityBlock[]): { startTime: string; endTime: string } {
  const lastEnd = day.reduce((latest, block) => Math.max(latest, toMinutes(block.endTime)), 0)
  const start = Math.min(Math.max(lastEnd, DAY_START), DAY_END - BLOCK_MINUTES)
  return { startTime: toTime(start), endTime: toTime(start + BLOCK_MINUTES) }
}

export function DoctorAvailabilityPage() {
  const [schedule, setSchedule] = useState<DoctorSchedule | null>(null)
  const [draft, setDraft] = useState<AvailabilityBlock[]>([])
  const [error, setError] = useState<string | null>(null)
  const [needsClaim, setNeedsClaim] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const response = await api.doctorSchedule()
      setSchedule(response)
      setDraft(normalize(response.availability))
      setNeedsClaim(false)
      setError(null)
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === 'no_doctor_profile') {
        setNeedsClaim(true)
      } else {
        setError(cause instanceof Error ? cause.message : 'Could not load your availability')
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const dirty = useMemo(
    () =>
      schedule !== null &&
      JSON.stringify(normalize(draft)) !== JSON.stringify(normalize(schedule.availability)),
    [draft, schedule],
  )

  // Mirrors the server rules so most mistakes are caught before the save request.
  const problems = useMemo(() => {
    const found = new Set<string>()
    const slotMinutes = schedule?.slotMinutes ?? 15
    for (const weekday of WEEKDAYS) {
      const day = normalize(draft.filter((block) => block.weekday === weekday))
      day.forEach((block, index) => {
        const start = toMinutes(block.startTime)
        const end = toMinutes(block.endTime)
        if (start >= end) found.add(`${weekdayLong(weekday)} has a block that ends before it starts.`)
        else if (end - start < slotMinutes) {
          found.add(`${weekdayLong(weekday)} has a block shorter than the ${slotMinutes}-minute slot length.`)
        }
        const previous = day[index - 1]
        if (previous && toMinutes(previous.endTime) > start) {
          found.add(`${weekdayLong(weekday)} has overlapping blocks.`)
        }
      })
    }
    return [...found]
  }, [draft, schedule])

  const openDays = useMemo(
    () => WEEKDAYS.filter((weekday) => draft.some((block) => block.weekday === weekday)).length,
    [draft],
  )

  const weeklyMinutes = useMemo(
    () =>
      draft.reduce(
        (total, block) =>
          total + Math.max(0, toMinutes(block.endTime) - toMinutes(block.startTime)),
        0,
      ),
    [draft],
  )

  function addBlock(weekday: number) {
    setDraft((current) => {
      const opening = nextOpening(current.filter((block) => block.weekday === weekday))
      return [...current, { weekday, ...opening }]
    })
  }

  function updateBlock(index: number, patch: Partial<AvailabilityBlock>) {
    setDraft((current) =>
      current.map((block, position) => (position === index ? { ...block, ...patch } : block)),
    )
  }

  function removeBlock(index: number) {
    setDraft((current) => current.filter((_, position) => position !== index))
  }

  function discard() {
    if (!schedule) return
    setDraft(normalize(schedule.availability))
    setError(null)
  }

  async function save() {
    if (!schedule || problems.length > 0 || !dirty) return
    setSaving(true)
    setError(null)
    try {
      const response = await api.saveDoctorSchedule(draft)
      setSchedule(response)
      setDraft(normalize(response.availability))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save your availability')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <FullPageLoader label="Loading your availability" />

  if (needsClaim) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Doctor workspace"
          title="Availability."
          description="Link a doctor profile before editing its weekly hours."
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

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Doctor workspace"
        title="Your weekly hours."
        description="These blocks drive every bookable slot and every booking check."
        action={
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-[9px] font-extrabold uppercase tracking-[0.08em]',
              dirty
                ? 'border-amber-200/80 bg-amber-50 text-amber-700'
                : 'border-line bg-white text-ink-soft',
            )}
          >
            <span
              className={cn('h-1.5 w-1.5 rounded-full', dirty ? 'bg-amber-500' : 'bg-emerald-500')}
              aria-hidden
            />
            {dirty ? 'Unsaved changes' : 'All changes saved'}
          </span>
        }
      />

      {error ? <ErrorNote message={error} /> : null}

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-line/85 bg-white px-3 py-3.5 shadow-card sm:hidden">
          <p className="text-[8px] font-extrabold uppercase tracking-[0.1em] text-ink-soft/65">Days</p>
          <p className="mt-1 text-[1.2rem] font-extrabold leading-none text-brand-dark">{openDays}/7</p>
        </div>
        <div className="rounded-xl border border-line/85 bg-white px-3 py-3.5 shadow-card sm:hidden">
          <p className="text-[8px] font-extrabold uppercase tracking-[0.1em] text-ink-soft/65">Hours</p>
          <p className="mt-1 text-[1.2rem] font-extrabold leading-none text-brand-dark">
            {Math.round((weeklyMinutes / 60) * 10) / 10}
          </p>
        </div>
        <div className="rounded-xl border border-line/85 bg-white px-3 py-3.5 shadow-card sm:hidden">
          <p className="text-[8px] font-extrabold uppercase tracking-[0.1em] text-ink-soft/65">Slot</p>
          <p className="mt-1 text-[1.2rem] font-extrabold leading-none text-brand-dark">
            {schedule?.slotMinutes ?? 15}m
          </p>
        </div>
      </div>

      <div className="hidden gap-3 sm:grid sm:grid-cols-3">
        <StatCard
          label="Days open"
          value={`${openDays} / 7`}
          icon={CalendarClock}
          hint="Days with at least one block"
        />
        <StatCard
          label="Weekly hours"
          value={`${Math.round((weeklyMinutes / 60) * 10) / 10} h`}
          icon={Clock}
          tone="aqua"
          hint="Sum of all blocks"
        />
        <StatCard
          label="Slot length"
          value={`${schedule?.slotMinutes ?? 15} min`}
          icon={Stethoscope}
          tone="amber"
          hint="Set by the doctor profile"
        />
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/75 bg-paper px-4 py-3.5 sm:px-5">
          <div>
            <h2 className="text-[12px] font-extrabold text-brand-dark">Weekly hours</h2>
            <p className="mt-0.5 text-[9.5px] leading-relaxed text-ink-soft">
              Times are clinic-local (IST). Slots run every {schedule?.slotMinutes ?? 15} minutes.
            </p>
          </div>
          <span className="text-[8.5px] font-extrabold uppercase tracking-[0.1em] text-ink-soft/65">
            {openDays} of 7 days open
          </span>
        </div>

        <ul className="divide-y divide-line/60">
          {WEEKDAYS.map((weekday, dayIndex) => {
            const dayBlocks = draft
              .map((block, index) => ({ block, index }))
              .filter((entry) => entry.block.weekday === weekday)
            const dayMinutes = dayBlocks.reduce(
              (total, entry) =>
                total + Math.max(0, toMinutes(entry.block.endTime) - toMinutes(entry.block.startTime)),
              0,
            )

            return (
              <li
                key={weekday}
                className={cn(
                  'grid gap-2.5 px-4 py-3.5 transition-colors sm:grid-cols-[7.5rem_1fr] sm:px-5',
                  dayBlocks.length === 0 ? 'bg-paper/40' : 'hover:bg-mist/20',
                )}
              >
                <div className="flex items-center gap-2.5 sm:pt-0.5">
                  <span
                    className={cn(
                      'grid h-6 w-6 place-items-center rounded-md text-[8px] font-extrabold',
                      dayBlocks.length > 0
                        ? 'bg-brand-soft/70 text-brand'
                        : 'bg-paper text-ink-soft/50',
                    )}
                  >
                    {String(dayIndex + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <p className="text-[11px] font-extrabold text-brand-dark">{weekdayLong(weekday)}</p>
                    <p className="text-[8.5px] font-semibold text-ink-soft/65">
                      {dayBlocks.length === 0
                        ? 'Closed'
                        : `${Math.round((dayMinutes / 60) * 10) / 10} h · ${dayBlocks.length} block${dayBlocks.length === 1 ? '' : 's'}`}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  {dayBlocks.length === 0 ? (
                    <p className="rounded-md border border-dashed border-line-strong/60 px-3 py-2 text-[9.5px] text-ink-soft/65">
                      No hours set
                    </p>
                  ) : null}
                  {dayBlocks.map(({ block, index }) => (
                    <div
                      key={index}
                      className="flex flex-wrap items-center gap-1.5 rounded-lg border border-line/70 bg-white px-2.5 py-1.5"
                    >
                      <input
                        type="time"
                        step={300}
                        value={block.startTime}
                        aria-label={`${weekdayLong(weekday)} start time`}
                        onChange={(event) =>
                          updateBlock(index, { startTime: event.target.value || block.startTime })
                        }
                        className={TIME_INPUT_CLASS}
                      />
                      <span className="text-[8px] font-extrabold uppercase tracking-[0.06em] text-ink-soft/55">
                        to
                      </span>
                      <input
                        type="time"
                        step={300}
                        value={block.endTime}
                        aria-label={`${weekdayLong(weekday)} end time`}
                        onChange={(event) =>
                          updateBlock(index, { endTime: event.target.value || block.endTime })
                        }
                        className={TIME_INPUT_CLASS}
                      />
                      <span className="ml-auto text-[8.5px] font-bold text-ink-soft/60">
                        {Math.round(
                          ((toMinutes(block.endTime) - toMinutes(block.startTime)) / 60) * 10,
                        ) / 10}{' '}
                        h
                      </span>
                      <button
                        type="button"
                        onClick={() => removeBlock(index)}
                        aria-label={`Remove the ${weekdayLong(weekday)} block starting ${block.startTime}`}
                        className="grid h-6 w-6 place-items-center rounded text-ink-soft/60 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <X className="h-3 w-3" aria-hidden />
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => addBlock(weekday)}
                    className="inline-flex w-fit items-center gap-1 rounded-md border border-dashed border-brand/25 px-2.5 py-1.5 text-[9px] font-extrabold text-brand transition hover:border-brand/50 hover:bg-brand-soft/35"
                  >
                    <Plus className="h-3 w-3" aria-hidden />
                    Add hours
                  </button>
                </div>
              </li>
            )
          })}
        </ul>

        <div className="flex flex-col gap-3 border-t border-line/75 bg-paper px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-[9.5px] leading-relaxed text-ink-soft" role="status" aria-live="polite">
            {problems.length > 0
              ? problems.join(' ')
              : dirty
                ? 'Unsaved changes.'
                : 'All changes saved.'}
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <Button variant="ghost" size="sm" onClick={discard} disabled={!dirty || saving}>
              <RotateCcw className="h-3 w-3" aria-hidden />
              Discard
            </Button>
            <Button size="sm" onClick={() => void save()} disabled={!dirty || saving || problems.length > 0}>
              {saving ? <Spinner /> : <Save className="h-3 w-3" aria-hidden />}
              {saving ? 'Saving…' : 'Save schedule'}
            </Button>
          </div>
        </div>
      </Card>

      <p className="flex items-start gap-2 text-[9px] leading-relaxed text-ink-soft">
        <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-aqua" aria-hidden />
        Saving pauses if upcoming tokens would fall outside the new hours, so existing appointments
        stay valid.
      </p>
    </div>
  )
}
