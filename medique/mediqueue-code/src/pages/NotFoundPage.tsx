import { ArrowLeft, ArrowRight, Compass } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Logo } from '@/components/layout/Logo'
import { buttonClasses } from '@/components/ui/Button'

export function NotFoundPage() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 top-16 h-96 w-96 rounded-full bg-aqua/8 blur-3xl" />
        <div className="absolute -right-24 bottom-0 h-[28rem] w-[28rem] rounded-full border border-brand/[0.06]" />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
        <Logo />
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white/70 px-3 py-2 text-[11.5px] font-bold text-ink-soft transition hover:border-brand/30 hover:text-brand"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          Home
        </Link>
      </header>

      <main className="page-enter relative z-10 mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8">
        <div>
          <p className="eyebrow">Page not found</p>
          <h1 className="mt-5 font-display text-[5.5rem] leading-[0.78] text-brand-dark sm:text-[8rem]">
            4<span className="italic text-brand">0</span>4
          </h1>
          <h2 className="mt-8 max-w-md font-display text-[2rem] leading-[1.05] text-brand-dark">
            This page is not in the queue.
          </h2>
          <p className="mt-3 max-w-md text-[12.5px] leading-relaxed text-ink-soft">
            The link may be outdated, or the hospital or appointment no longer exists. Your dashboard
            is still where you left it.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/app" className={buttonClasses({ size: 'md' })}>
              Go to dashboard
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link to="/" className={buttonClasses({ size: 'md', variant: 'secondary' })}>
              Choose a role
            </Link>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-sm">
          <div className="relative overflow-hidden rounded-2xl border border-line/85 bg-white/85 p-6 shadow-lift backdrop-blur sm:p-8">
            <span aria-hidden className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-brand via-aqua to-transparent" />
            <div className="flex items-center justify-between">
              <span className="grid h-11 w-11 place-items-center rounded-xl border border-brand/10 bg-brand-soft/70 text-brand">
                <Compass className="h-5 w-5" aria-hidden />
              </span>
              <span className="font-display text-[2.5rem] leading-none text-brand/15">?</span>
            </div>
            <div className="mt-7 space-y-3">
              {[
                { label: 'Check the address', detail: 'A missing character can break a link.' },
                { label: 'Return to your dashboard', detail: 'Appointments and records are still there.' },
                { label: 'Ask the care desk', detail: 'Help is available if a visit seems missing.' },
              ].map((item, index) => (
                <div key={item.label} className="flex gap-3 border-t border-line/65 pt-3 first:border-0 first:pt-0">
                  <span className="font-display text-[1.1rem] leading-none text-brand/45">0{index + 1}</span>
                  <div>
                    <p className="text-[11.5px] font-extrabold text-brand-dark">{item.label}</p>
                    <p className="mt-0.5 text-[10.5px] leading-relaxed text-ink-soft">{item.detail}</p>
                  </div>
                </div>
              ))}
            </div>
            <Link
              to="/help"
              className="mt-6 inline-flex items-center gap-1.5 border-t border-line/65 pt-4 text-[11px] font-bold text-brand"
            >
              Contact support
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
          <p className="mt-4 text-center text-[9px] font-extrabold uppercase tracking-[0.16em] text-ink-soft/55">
            MediQueue · Care, in order
          </p>
        </div>
      </main>
    </div>
  )
}
