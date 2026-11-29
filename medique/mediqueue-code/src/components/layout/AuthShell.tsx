import type { LucideIcon } from 'lucide-react'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { cn } from '@/lib/cn'
import { Logo } from './Logo'

export function AuthActionLink({
  to,
  children,
  icon,
}: {
  to: string
  children: ReactNode
  icon?: ReactNode
}) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-2 text-[11.5px] font-bold text-ink-soft transition hover:border-brand/30 hover:text-brand"
    >
      {icon}
      {children}
    </Link>
  )
}

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
  asideBody,
  asidePoints,
  action,
  wide = false,
  footer,
}: {
  eyebrow: string
  title: ReactNode
  description?: ReactNode
  children: ReactNode
  asideBody: string
  asidePoints: ReadonlyArray<{ icon: LucideIcon; text: string }>
  action?: ReactNode
  wide?: boolean
  footer?: ReactNode
}) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)]">
      <aside className="bg-deep-gradient relative hidden min-h-screen flex-col justify-between overflow-hidden px-10 py-10 text-white lg:flex xl:px-14 xl:py-12">
        <div aria-hidden className="rule-grid absolute inset-0 opacity-60" />
        <div
          aria-hidden
          className="absolute -right-32 top-1/4 h-[28rem] w-[28rem] rounded-full border border-white/[0.07]"
        />
        <div
          aria-hidden
          className="absolute -right-20 top-[30%] h-[20rem] w-[20rem] rounded-full border border-aqua/15"
        />
        <div
          aria-hidden
          className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-aqua/10 blur-3xl"
        />

        <div className="relative">
          <Logo inverse to="/" />
        </div>

        <div className="relative max-w-[27rem] py-12">
          <p className="eyebrow eyebrow-plain text-aqua">Care, in order</p>
          <h2 className="mt-5 font-display text-[2.9rem] leading-[0.98] text-white xl:text-[3.35rem]">
            A calmer way
            <br />
            to be cared for.
          </h2>
          <p className="mt-5 text-[13px] leading-relaxed text-white/62">{asideBody}</p>

          <ul className="mt-9 space-y-4">
            {asidePoints.map((point, index) => {
              const Icon = point.icon
              return (
                <li key={point.text} className="flex items-start gap-3.5">
                  <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.06] text-aqua">
                    <Icon className="h-4 w-4" aria-hidden />
                    <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-aqua text-[8px] font-extrabold text-brand-dark">
                      {index + 1}
                    </span>
                  </span>
                  <span className="pt-1 text-[12px] font-medium leading-relaxed text-white/72">
                    {point.text}
                  </span>
                </li>
              )
            })}
          </ul>
        </div>

        <div className="relative flex items-center justify-between border-t border-white/10 pt-5 text-[10px] font-bold uppercase tracking-[0.13em] text-white/40">
          <span className="flex items-center gap-2">
            <ShieldCheck className="h-3.5 w-3.5 text-aqua/80" aria-hidden />
            Private health workspace
          </span>
          <span>MediQueue © {new Date().getFullYear()}</span>
        </div>
      </aside>

      <div className="page-enter relative flex min-h-screen flex-col bg-mist/80">
        <header className="flex items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-12 lg:py-6">
          <div className="lg:invisible">
            <Logo compact to="/" />
          </div>
          {action ?? (
            <AuthActionLink to="/" icon={<ArrowLeft className="h-3.5 w-3.5" aria-hidden />}>
              Back
            </AuthActionLink>
          )}
        </header>

        <main className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8 sm:py-10 lg:px-12">
          <div className={cn('w-full', wide ? 'max-w-[43rem]' : 'max-w-[27.5rem]')}>
            <p className="eyebrow">{eyebrow}</p>
            <h1 className="mt-3 font-display text-[2.55rem] leading-[1.02] text-brand-dark sm:text-[3rem]">
              {title}
            </h1>
            {description ? (
              <p className="mt-3 max-w-lg text-[12.5px] leading-relaxed text-ink-soft">{description}</p>
            ) : null}
            <div className="mt-7">{children}</div>
            {footer ? <div className="mt-6">{footer}</div> : null}
          </div>
        </main>

        <footer className="flex items-center justify-between gap-4 px-5 pb-6 text-[10px] font-semibold text-ink-soft/70 sm:px-8 lg:px-12">
          <span>MediQueue · Appointments and queue management</span>
          <Link to="/help" className="font-bold text-brand/80 transition hover:text-brand">
            Need help?
          </Link>
        </footer>
      </div>
    </div>
  )
}
