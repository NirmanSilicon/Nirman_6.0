import type { ButtonHTMLAttributes } from 'react'

import { cn } from '@/lib/cn'

type Variant = 'primary' | 'secondary' | 'ghost' | 'soft' | 'danger'
type Size = 'sm' | 'md' | 'lg'

const BASE =
  'group/button inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] font-bold tracking-[-0.01em] transition-[transform,background-color,border-color,color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/45 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:translate-y-px'

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-brand text-white shadow-[0_12px_24px_-14px_rgba(8,127,140,0.8)] hover:-translate-y-0.5 hover:bg-[#076e79] hover:shadow-[0_18px_30px_-16px_rgba(8,127,140,0.7)]',
  secondary:
    'border border-line-strong bg-white text-brand-dark shadow-[0_1px_2px_rgba(16,42,67,0.04)] hover:-translate-y-0.5 hover:border-brand/45 hover:bg-brand-soft/35',
  ghost: 'text-ink-soft hover:bg-brand-soft/55 hover:text-brand',
  soft: 'bg-brand-soft text-brand hover:bg-[#d9f2ee] active:bg-[#cfeee9]',
  danger:
    'bg-[#b4233a] text-white shadow-[0_10px_20px_-14px_rgba(180,35,58,0.65)] hover:-translate-y-0.5 hover:bg-[#9e1e32]',
}

const SIZES: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-[12.5px]',
  md: 'h-11 px-4.5 text-[13.5px]',
  lg: 'h-12 px-6 text-sm',
}

export function buttonClasses(
  options: {
    variant?: Variant
    size?: Size
    fullWidth?: boolean
    className?: string
  } = {},
): string {
  const { variant = 'primary', size = 'md', fullWidth, className } = options
  return cn(BASE, VARIANTS[variant], SIZES[size], fullWidth && 'w-full', className)
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  fullWidth?: boolean
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth,
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses({ variant, size, fullWidth, className })}
      {...props}
    />
  )
}
