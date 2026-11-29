import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/cn'

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
  className,
}: {
  eyebrow?: string
  title: string
  description?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <header
      className={cn(
        'flex flex-col gap-5 border-b border-line/70 pb-6 sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <div className="min-w-0">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1 className="mt-3 font-display text-[2.15rem] leading-[1.02] text-brand-dark sm:text-[2.65rem]">
          {title}
        </h1>
        {description ? (
          <p className="mt-2.5 max-w-2xl text-[13px] leading-relaxed text-ink-soft">{description}</p>
        ) : null}
      </div>
      {action ? <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div> : null}
    </header>
  )
}

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  tone = 'brand',
}: {
  label: string
  value: ReactNode
  icon: LucideIcon
  hint?: string
  tone?: 'brand' | 'aqua' | 'amber' | 'emerald'
}) {
  const tones = {
    brand: { icon: 'border-brand/10 bg-brand-soft/75 text-brand', line: 'bg-brand/55' },
    aqua: { icon: 'border-aqua/20 bg-aqua-soft text-brand-dark', line: 'bg-aqua/65' },
    amber: { icon: 'border-amber-200/70 bg-amber-50 text-amber-700', line: 'bg-amber-400/70' },
    emerald: { icon: 'border-emerald-200/70 bg-emerald-50 text-emerald-700', line: 'bg-emerald-400/70' },
  } as const
  const selected = tones[tone]

  return (
    <div className="relative overflow-hidden rounded-xl border border-line/80 bg-white p-3 shadow-card sm:rounded-2xl sm:p-5">
      <span aria-hidden className={cn('absolute inset-x-0 top-0 h-[2px]', selected.line)} />
      <div className="flex items-start justify-between gap-1.5 sm:gap-3">
        <div className="min-w-0">
          <p className="text-[8px] font-extrabold uppercase leading-snug tracking-[0.1em] text-ink-soft sm:text-[9.5px] sm:tracking-[0.15em]">
            {label}
          </p>
          <p className="mt-1.5 truncate text-[1.3rem] font-extrabold leading-none tracking-[-0.05em] text-brand-dark tabular-nums sm:mt-2.5 sm:text-[1.6rem]">
            {value}
          </p>
          {hint ? (
            <p className="mt-2 hidden text-[10px] font-medium leading-snug text-ink-soft sm:block">
              {hint}
            </p>
          ) : null}
        </div>
        <span
          className={cn(
            'grid h-7 w-7 shrink-0 place-items-center rounded-md border sm:h-9 sm:w-9 sm:rounded-[9px]',
            selected.icon,
          )}
        >
          <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden />
        </span>
      </div>
    </div>
  )
}

export function SectionCard({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn('rounded-2xl border border-line/80 bg-white p-5 shadow-card sm:p-6', className)}>
      {children}
    </section>
  )
}
