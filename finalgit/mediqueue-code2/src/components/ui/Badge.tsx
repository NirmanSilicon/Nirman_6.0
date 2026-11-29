import type { HTMLAttributes } from 'react'

import { cn } from '@/lib/cn'

export type BadgeTone = 'brand' | 'aqua' | 'mint' | 'amber' | 'rose' | 'outline'

const TONES: Record<BadgeTone, string> = {
  brand: 'bg-brand-soft text-brand ring-1 ring-brand/10',
  aqua: 'bg-aqua-soft text-brand-dark ring-1 ring-aqua/20',
  mint: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  rose: 'bg-rose-50 text-rose-600',
  outline: 'border border-line bg-white/80 text-ink-soft',
}

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone
}

export function Badge({ tone = 'brand', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border border-transparent px-2 py-1 text-[10.5px] font-bold uppercase tracking-[0.08em]',
        TONES[tone],
        className,
      )}
      {...props}
    />
  )
}
