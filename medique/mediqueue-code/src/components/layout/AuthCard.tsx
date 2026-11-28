import type { ReactNode } from 'react'

import { cn } from '@/lib/cn'

export function AuthCard({
  children,
  padded = true,
  className,
}: {
  children: ReactNode
  padded?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border border-line/90 bg-white shadow-lift',
        padded && 'p-5 sm:p-7',
        className,
      )}
    >
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-brand via-aqua to-transparent"
      />
      {children}
    </div>
  )
}
