import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'

import { cn } from '@/lib/cn'

const CONTROL =
  'min-h-11 w-full rounded-[10px] border border-line-strong/80 bg-white px-3.5 py-2.5 text-[13.5px] font-medium text-ink shadow-[0_1px_1px_rgba(16,42,67,0.02)] outline-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:font-normal placeholder:text-ink-soft/55 hover:border-line-strong focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10 disabled:cursor-not-allowed disabled:bg-mist/70 disabled:text-ink-soft'

export function Field(props: {
  label: string
  htmlFor?: string
  hint?: string
  error?: string | null
  children: ReactNode
  className?: string
}) {
  const { label, htmlFor, hint, error, children, className } = props
  const help = error ?? hint
  return (
    <div className={cn('space-y-2', className)}>
      <label
        htmlFor={htmlFor}
        className="flex items-center justify-between gap-2 text-[11.5px] font-bold text-ink"
      >
        <span>{label}</span>
      </label>
      {children}
      {help ? (
        <p
          className={cn(
            'text-[11px] leading-relaxed',
            error ? 'font-semibold text-rose-600' : 'text-ink-soft',
          )}
          role={error ? 'alert' : undefined}
        >
          {help}
        </p>
      ) : null}
    </div>
  )
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(CONTROL, className)} {...props} />
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(CONTROL, 'select-control appearance-none pr-10', className)} {...props}>
      {children}
    </select>
  )
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(CONTROL, 'min-h-[112px] resize-y leading-relaxed', className)} {...props} />
}
