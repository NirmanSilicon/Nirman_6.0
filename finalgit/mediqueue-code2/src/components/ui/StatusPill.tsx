import type { AppointmentStatus } from '@shared/api'

import { cn } from '@/lib/cn'
import { STATUS_LABEL } from '@/lib/format'

const STYLES: Record<AppointmentStatus, { className: string; dot: string; pulse?: boolean }> = {
  scheduled: { className: 'border-line-strong/80 bg-paper text-ink-soft', dot: 'bg-ink-soft/60' },
  waiting: { className: 'border-amber-200/80 bg-amber-50 text-amber-700', dot: 'bg-amber-500' },
  checked_in: { className: 'border-brand/20 bg-brand-soft/60 text-brand', dot: 'bg-brand' },
  in_consultation: {
    className: 'border-aqua/25 bg-aqua-soft text-brand-dark',
    dot: 'bg-aqua',
    pulse: true,
  },
  completed: { className: 'border-emerald-200/80 bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' },
  cancelled: { className: 'border-rose-200/80 bg-rose-50 text-rose-600', dot: 'bg-rose-400' },
  no_show: { className: 'border-line/80 bg-paper/80 text-ink-soft/75', dot: 'bg-ink-soft/35' },
}

export function StatusPill({
  status,
  className,
}: {
  status: AppointmentStatus
  className?: string
}) {
  const style = STYLES[status] ?? STYLES.scheduled
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10.5px] font-bold uppercase tracking-[0.06em]',
        style.className,
        className,
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', style.dot, style.pulse && 'pulse-dot')} />
      {STATUS_LABEL[status] ?? status}
    </span>
  )
}
