/**
 * All appointment dates and times are clinic-local (Asia/Kolkata). Dates are
 * stored as 'YYYY-MM-DD' and times as 'HH:MM' so they sort and compare as text.
 */

const TIME_ZONE = 'Asia/Kolkata'

const dateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const timeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

export function clinicToday(now: Date = new Date()): string {
  return dateFormatter.format(now)
}

export function clinicNowMinutes(now: Date = new Date()): number {
  const parts = timeFormatter.formatToParts(now)
  const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? '0')
  const minute = Number(parts.find((part) => part.type === 'minute')?.value ?? '0')
  return hour * 60 + minute
}

export function parseClinicDate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(Date.UTC(year, (month ?? 1) - 1, day ?? 1))
}

export function weekdayOf(iso: string): number {
  return parseClinicDate(iso).getUTCDay()
}

export function addDays(iso: string, days: number): string {
  const date = parseClinicDate(iso)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function timeToMinutes(time: string): number {
  const [hour, minute] = time.split(':').map(Number)
  return (hour ?? 0) * 60 + (minute ?? 0)
}

export function minutesToTime(minutes: number): string {
  const hour = Math.floor(minutes / 60)
  const minute = minutes % 60
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

/** Human readable slot time, e.g. '09:15' -> '9:15 AM'. */
export function formatSlotTime(time: string): string {
  const [hourRaw, minute] = time.split(':').map(Number)
  const hour = hourRaw ?? 0
  const suffix = hour >= 12 ? 'PM' : 'AM'
  const displayHour = hour % 12 === 0 ? 12 : hour % 12
  return `${displayHour}:${String(minute ?? 0).padStart(2, '0')} ${suffix}`
}

const WEEKDAY_LABELS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

export function weekdayLabel(weekday: number): string {
  return WEEKDAY_LABELS[weekday] ?? ''
}

export function weekdayShort(weekday: number): string {
  return WEEKDAY_SHORT[weekday] ?? ''
}

/** '2026-11-23' -> 'Mon, 23 Nov' */
export function formatDateLabel(iso: string): string {
  const date = parseClinicDate(iso)
  return `${WEEKDAY_SHORT[date.getUTCDay()]}, ${date.getUTCDate()} ${MONTH_SHORT[date.getUTCMonth()]}`
}

export function isToday(iso: string, now: Date = new Date()): boolean {
  return iso === clinicToday(now)
}

/** A slot is bookable only if it starts at least `bufferMinutes` from now. */
export function isSlotInPast(iso: string, time: string, bufferMinutes = 15): boolean {
  const today = clinicToday()
  if (iso < today) return true
  if (iso > today) return false
  return timeToMinutes(time) <= clinicNowMinutes() + bufferMinutes
}
