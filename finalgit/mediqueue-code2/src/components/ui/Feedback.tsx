import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/cn'

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn('h-4 w-4 animate-spin', className)} aria-hidden />
}

export function FullPageLoader({ label = 'Loading MediQueue' }: { label?: string }) {
  return (
    <div className="grid min-h-[60vh] place-items-center" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-4 text-[12px] font-bold tracking-wide text-ink-soft">
        <span className="relative grid h-14 w-14 place-items-center overflow-hidden rounded-[14px] border border-line bg-white shadow-card">
          <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-white" />
          <Loader2 className="h-5 w-5 animate-spin text-brand" aria-hidden />
          <span aria-hidden className="absolute -bottom-3 -right-3 h-8 w-8 rounded-full bg-aqua/15 blur-md" />
        </span>
        {label}
      </div>
    </div>
  )
}

export function ErrorNote({ message, className }: { message: string; className?: string }) {
  return (
    <div
      className={cn(
        'flex items-start gap-3 rounded-xl border border-rose-200/80 bg-rose-50/80 px-4 py-3 text-[12.5px] font-semibold leading-relaxed text-rose-700',
        className,
      )}
      role="alert"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span>{message}</span>
    </div>
  )
}

export function SuccessNote({ message, className }: { message: string; className?: string }) {
  return (
    <div
      className={cn(
        'flex items-start gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/80 px-4 py-3 text-[12.5px] font-semibold leading-relaxed text-emerald-800',
        className,
      )}
      role="status"
    >
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span>{message}</span>
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton rounded-xl', className)} aria-hidden />
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-line-strong/80 bg-paper/80 px-6 py-12 text-center',
        className,
      )}
    >
      <span aria-hidden className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-brand/20 to-transparent" />
      <span className="grid h-12 w-12 place-items-center rounded-xl border border-brand/10 bg-brand-soft/70 text-brand">
        {icon}
      </span>
      <h3 className="mt-4 text-[15px] font-extrabold tracking-[-0.02em] text-ink">{title}</h3>
      {description ? (
        <p className="mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-ink-soft">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}
