import type { AppointmentStatus } from '@shared/api'

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const WEEKDAY_LONG = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]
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

function parseDate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1))
}

export function formatDate(iso: string): string {
  const date = parseDate(iso)
  return `${WEEKDAY_SHORT[date.getUTCDay()]}, ${date.getUTCDate()} ${MONTH_SHORT[date.getUTCMonth()]}`
}

export function formatDateLong(iso: string): string {
  const date = parseDate(iso)
  return `${WEEKDAY_LONG[date.getUTCDay()]}, ${date.getUTCDate()} ${MONTH_SHORT[date.getUTCMonth()]} ${date.getUTCFullYear()}`
}

export function weekdayShort(weekday: number): string {
  return WEEKDAY_SHORT[weekday] ?? ''
}

export function weekdayLong(weekday: number): string {
  return WEEKDAY_LONG[weekday] ?? ''
}

export function dayOfMonth(iso: string): string {
  return String(parseDate(iso).getUTCDate())
}

/** '09:15' -> '9:15 AM' */
export function formatTime(time: string): string {
  const [hourRaw, minute] = time.split(':').map(Number)
  const hour = hourRaw ?? 0
  const suffix = hour >= 12 ? 'PM' : 'AM'
  const display = hour % 12 === 0 ? 12 : hour % 12
  return `${display}:${String(minute ?? 0).padStart(2, '0')} ${suffix}`
}

export function formatCurrency(value: number): string {
  return `₹${value.toLocaleString('en-IN')}`
}

/** Approximate distance for display: 0.4 -> '400 m', 2.35 -> '2.4 km'. */
export function formatDistance(km: number): string {
  if (km < 1) return `${Math.max(100, Math.round((km * 1000) / 100) * 100)} m`
  return `${km.toFixed(1)} km`
}

/** Joins address parts once each, so a city shared by two fields is not repeated. */
export function formatAddress(parts: Array<string | null | undefined>): string {
  const seen = new Set<string>()
  const values: string[] = []
  for (const part of parts) {
    const value = part?.trim()
    if (!value) continue
    const key = value.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    values.push(value)
  }
  return values.join(', ')
}

export function initials(name: string): string {
  return name
    .replace(/^Dr\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

/** Clinic-local (Asia/Kolkata) calendar date, matching the server. */
export function clinicToday(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

export function greeting(): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      hourCycle: 'h23',
    }).format(new Date()),
  )
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export const STATUS_LABEL: Record<AppointmentStatus, string> = {
  scheduled: 'Scheduled',
  waiting: 'Waiting',
  checked_in: 'Checked in',
  in_consultation: 'In consultation',
  completed: 'Completed',
  cancelled: 'Cancelled',
  no_show: 'No show',
}

export function isActiveStatus(status: AppointmentStatus): boolean {
  return (
    status === 'scheduled' ||
    status === 'waiting' ||
    status === 'checked_in' ||
    status === 'in_consultation'
  )
}

/** 1 -> '1st', 8 -> '8th', 12 -> '12th'. */
export function ordinal(value: number): string {
  const mod100 = value % 100
  if (mod100 >= 11 && mod100 <= 13) return `${value}th`
  switch (value % 10) {
    case 1:
      return `${value}st`
    case 2:
      return `${value}nd`
    case 3:
      return `${value}rd`
    default:
      return `${value}th`
  }
}

export function isUpcoming(appointmentDate: string): boolean {
  return appointmentDate >= clinicToday()
}
