import type { LucideIcon } from 'lucide-react'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { cn } from '@/lib/cn'
import { Button } from './Button'

const TONES = {
  brand: 'bg-brand-soft/70 text-brand',
  amber: 'bg-amber-50 text-amber-700',
  danger: 'bg-rose-50 text-rose-600',
} as const

export function ConfirmDialog({
  titleId,
  title,
  subtitle,
  description,
  icon: Icon,
  tone = 'brand',
  busy = false,
  cancelLabel,
  confirmLabel,
  busyLabel,
  confirmVariant = 'primary',
  confirmIcon,
  footer,
  onConfirm,
  onClose,
}: {
  titleId: string
  title: string
  subtitle?: string
  description: string
  icon: LucideIcon
  tone?: keyof typeof TONES
  busy?: boolean
  cancelLabel: string
  confirmLabel: string
  busyLabel: string
  confirmVariant?: 'primary' | 'danger'
  confirmIcon?: ReactNode
  footer?: ReactNode
  onConfirm: () => void
  onClose: () => void
}) {
  return createPortal(
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-brand-dark/45 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={() => {
        if (!busy) onClose()
      }}
    >
      <div
        className="animate-scale-in w-full max-w-sm overflow-hidden rounded-2xl border border-line/80 bg-white shadow-[0_40px_90px_-30px_rgba(16,42,67,0.55)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line/70 px-5 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-lg', TONES[tone])}>
              <Icon className="h-4 w-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <p id={titleId} className="text-[12.5px] font-extrabold text-brand-dark">
                {title}
              </p>
              {subtitle ? (
                <p className="mt-0.5 truncate text-[9.5px] text-ink-soft">{subtitle}</p>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-ink-soft transition hover:bg-mist hover:text-ink disabled:cursor-not-allowed disabled:opacity-60"
            aria-label="Close dialog"
          >
            <X className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
        <div className="px-5 py-4">
          <p className="text-[11px] leading-relaxed text-ink-soft">{description}</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={onClose} disabled={busy}>
              {cancelLabel}
            </Button>
            <Button variant={confirmVariant} size="sm" onClick={onConfirm} disabled={busy}>
              {busy ? null : confirmIcon}
              {busy ? busyLabel : confirmLabel}
            </Button>
          </div>
        </div>
        {footer}
      </div>
    </div>,
    document.body,
  )
}
