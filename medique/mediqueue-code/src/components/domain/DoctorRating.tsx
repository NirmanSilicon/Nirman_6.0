import { Star } from 'lucide-react'
import { useState } from 'react'

import type { AppointmentView } from '@shared/api'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { api } from '@/lib/api'

export function RatingSummary({
  average,
  count,
  className,
}: {
  average: number | null
  count: number
  className?: string
}) {
  if (count === 0 || average === null) {
    return (
      <span className={cn('inline-flex items-center gap-1 text-[9.5px] font-semibold text-ink-soft/75', className)}>
        No ratings yet
      </span>
    )
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded border border-amber-200/70 bg-amber-50/80 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-700',
        className,
      )}
      title={`${average.toFixed(1)} out of 5 from ${count} rating${count === 1 ? '' : 's'}`}
    >
      <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden />
      <span className="text-ink">{average.toFixed(1)}</span>
      <span className="font-semibold text-amber-700/70">
        · {count} rating{count === 1 ? '' : 's'}
      </span>
    </span>
  )
}

function StarPicker({
  value,
  onChange,
  disabled,
}: {
  value: number
  onChange: (rating: number) => void
  disabled?: boolean
}) {
  const [hovered, setHovered] = useState(0)
  const active = hovered || value

  return (
    <div className="flex items-center gap-0.5" role="radiogroup" aria-label="Star rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} star${star === 1 ? '' : 's'}`}
          disabled={disabled}
          onMouseEnter={() => setHovered(star)}
          onMouseLeave={() => setHovered(0)}
          onFocus={() => setHovered(star)}
          onBlur={() => setHovered(0)}
          onClick={() => onChange(star)}
          className={cn(
            'rounded-md p-0.5 transition duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aqua/70 disabled:opacity-60',
            star <= active ? 'scale-110 text-amber-400' : 'text-line hover:scale-105 hover:text-amber-300',
          )}
        >
          <Star
            className={cn('h-7 w-7 sm:h-8 sm:w-8', star <= active && 'fill-current')}
            aria-hidden
          />
        </button>
      ))}
    </div>
  )
}

export function RatingPrompt({
  appointment,
  onRated,
  compact = false,
}: {
  appointment: AppointmentView
  onRated?: (appointmentId: string, rating: number) => void
  compact?: boolean
}) {
  const [selected, setSelected] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(appointment.rating !== null)
  const [dismissed, setDismissed] = useState(false)

  async function submit() {
    if (!selected || submitting) return
    setSubmitting(true)
    try {
      await api.rateAppointment(appointment.id, selected)
      setSubmitted(true)
      setError(null)
      onRated?.(appointment.id, selected)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not submit your rating')
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    const rating = selected || appointment.rating
    return (
      <p className="inline-flex flex-wrap items-center gap-1.5 text-xs font-semibold text-emerald-700">
        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden />
        {selected
          ? 'Thank you! Your rating has been submitted successfully.'
          : `You rated this visit ${rating}/5.`}
      </p>
    )
  }

  if (dismissed) {
    return (
      <Button variant="ghost" size="sm" onClick={() => setDismissed(false)}>
        <Star className="h-3.5 w-3.5 text-amber-400" aria-hidden />
        Rate this visit
      </Button>
    )
  }

  return (
    <div
      className={cn(
        'rounded-xl border border-amber-200/70 bg-amber-50/55 p-4',
        compact && 'p-3',
      )}
    >
      <p className="text-[12.5px] font-extrabold text-ink">How was your consultation?</p>
      <p className="mt-0.5 text-[10.5px] text-ink-soft">
        Share your experience by rating {appointment.doctorName}.
      </p>
      <div className="mt-2">
        <StarPicker value={selected} onChange={setSelected} disabled={submitting} />
      </div>
      {error ? <p className="mt-2 text-xs font-medium text-rose-600">{error}</p> : null}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={() => void submit()} disabled={!selected || submitting}>
          {submitting ? 'Submitting…' : 'Submit Rating'}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setDismissed(true)} disabled={submitting}>
          Maybe Later
        </Button>
      </div>
    </div>
  )
}
