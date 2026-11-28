import { cn } from '@/lib/cn'

export function TokenBadge({
  token,
  size = 'md',
  className,
}: {
  token: number
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const sizes = {
    sm: { box: 'min-w-[3.25rem] px-2.5 py-1.5', label: 'text-[8px]', value: 'text-sm' },
    md: { box: 'min-w-[4.25rem] px-3.5 py-2', label: 'text-[9px]', value: 'text-xl' },
    lg: { box: 'min-w-[5.5rem] px-5 py-3', label: 'text-[10px]', value: 'text-3xl' },
  } as const
  const selected = sizes[size]

  return (
    <span
      className={cn(
        'relative inline-flex flex-col items-center justify-center overflow-hidden rounded-[10px] border border-brand/15 bg-gradient-to-b from-white to-brand-soft/70 leading-none text-brand-dark shadow-[0_2px_8px_-4px_rgba(16,42,67,0.22)]',
        selected.box,
        className,
      )}
    >
      <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-aqua/70" />
      <span className={cn('font-extrabold uppercase tracking-[0.2em] text-brand/65', selected.label)}>
        Token
      </span>
      <span className={cn('mt-1.5 font-extrabold tabular-nums tracking-[-0.04em]', selected.value)}>
        #{token}
      </span>
    </span>
  )
}
