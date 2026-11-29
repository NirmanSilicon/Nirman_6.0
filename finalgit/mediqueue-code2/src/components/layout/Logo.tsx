import { Activity } from 'lucide-react'
import { Link } from 'react-router-dom'

import { cn } from '@/lib/cn'

export function Logo({
  to = '/',
  compact = false,
  inverse = false,
  className,
}: {
  to?: string
  compact?: boolean
  inverse?: boolean
  className?: string
}) {
  return (
    <Link
      to={to}
      className={cn('group flex items-center gap-3', className)}
      aria-label="MediQueue home"
    >
      <span className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-[11px] bg-brand-gradient text-white shadow-[0_12px_26px_-16px_rgba(0,60,74,0.9)] transition-transform duration-300 group-hover:-translate-y-0.5">
        <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-white/35" />
        <Activity className="h-[18px] w-[18px]" aria-hidden />
        <span aria-hidden className="absolute -bottom-2 -right-2 h-5 w-5 rounded-full bg-aqua/35 blur-[6px]" />
      </span>
      <span className="leading-none">
        <span
          className={cn(
            'block text-[17px] font-extrabold tracking-[-0.04em]',
            inverse ? 'text-white' : 'text-brand-dark',
          )}
        >
          MediQueue
        </span>
        {compact ? null : (
          <span
            className={cn(
              'mt-1 block whitespace-nowrap text-[8.5px] font-bold uppercase tracking-[0.22em]',
              inverse ? 'text-aqua/90' : 'text-brand/75',
            )}
          >
            Care, in order
          </span>
        )}
      </span>
    </Link>
  )
}
