import {
  ArrowRight,
  CalendarCheck2,
  Check,
  Headset,
  HeartPulse,
  ListOrdered,
  Lock,
  ShieldCheck,
  Stethoscope,
  Ticket,
  UserRound,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import type { Role } from '@shared/api'
import { Logo } from '@/components/layout/Logo'
import { SignOutButton } from '@/components/layout/SignOutButton'
import { buttonClasses } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Feedback'
import { cn } from '@/lib/cn'
import { initials } from '@/lib/format'
import { ROLE_LABELS, rememberRole, roleHome } from '@/lib/roles'
import { useSession } from '@/lib/session'

interface RoleOption {
  role: Role
  index: string
  title: string
  description: string
  icon: typeof UserRound
  accentIcon: typeof HeartPulse
  highlights: Array<{ icon: typeof UserRound; label: string }>
}

const ROLES: RoleOption[] = [
  {
    role: 'patient',
    index: '01',
    title: 'I’m here for care',
    description:
      'Find trusted doctors, book a real appointment slot and follow your live queue without an unnecessary wait.',
    icon: UserRound,
    accentIcon: HeartPulse,
    highlights: [
      { icon: CalendarCheck2, label: 'Book a real time slot' },
      { icon: Ticket, label: 'Get a unique queue token' },
      { icon: ListOrdered, label: 'Follow your position live' },
    ],
  },
  {
    role: 'doctor',
    index: '02',
    title: 'I’m here to provide care',
    description:
      'Publish your clinic hours, manage every appointment and move your own patient queue forward from one workspace.',
    icon: Stethoscope,
    accentIcon: ShieldCheck,
    highlights: [
      { icon: ListOrdered, label: 'Run your own OPD queue' },
      { icon: Check, label: 'Start and complete visits' },
      { icon: ShieldCheck, label: 'A secure clinical workspace' },
    ],
  },
]

export function RoleSelectionPage() {
  const { me, loading } = useSession()
  const navigate = useNavigate()
  const [selected, setSelected] = useState<Role | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    }
  }, [])

  const accountRole = me?.user.role ?? null

  function choose(role: Role) {
    if (selected) return

    // An account can only ever use the role the server locked for it.
    if (accountRole && accountRole !== role) {
      setNotice(
        `You are signed in as a ${ROLE_LABELS[accountRole].toLowerCase()}. Sign out first to use a ${ROLE_LABELS[
          role
        ].toLowerCase()} account.`,
      )
      return
    }

    setNotice(null)
    rememberRole(role)

    if (accountRole === role) {
      navigate(roleHome(role))
      return
    }

    setSelected(role)
    const target = me ? `/onboarding?role=${role}` : `/signin?role=${role}`
    timer.current = window.setTimeout(() => navigate(target), 380)
  }

  const displayName = me?.doctor?.name ?? me?.patient?.fullName ?? me?.user.name ?? 'MediQueue user'

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 top-20 h-96 w-96 rounded-full bg-aqua/8 blur-3xl" />
        <div className="absolute -right-32 top-1/3 h-[26rem] w-[26rem] rounded-full border border-brand/5" />
        <div className="absolute right-24 top-1/3 h-40 w-40 rounded-full border border-aqua/10" />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-[76rem] items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
        <Logo />
        <div className="flex items-center gap-4">
          <p className="hidden items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.14em] text-ink-soft/70 sm:flex">
            Smarter healthcare
            <span className="h-3 w-px bg-line-strong" />
            <span className="text-brand">Shorter waits</span>
          </p>
          <Link
            to="/help"
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white/70 px-2.5 py-2 text-[11px] font-bold text-ink-soft transition hover:border-brand/25 hover:text-brand"
          >
            <Headset className="h-3.5 w-3.5" aria-hidden />
            <span className="hidden sm:inline">Help</span>
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-[76rem] px-4 pb-14 pt-6 sm:px-6 sm:pt-10 lg:px-8 lg:pb-20">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:gap-14 xl:gap-20">
          <div className="page-enter lg:pt-8">
            <p className="eyebrow">Welcome to MediQueue</p>
            <h1 className="mt-5 max-w-md font-display text-[3.1rem] leading-[0.92] text-brand-dark sm:text-[4rem] xl:text-[4.55rem]">
              Care begins
              <br />
              with the
              <br />
              <span className="italic text-brand">right door.</span>
            </h1>
            <p className="mt-6 max-w-sm text-[13px] leading-relaxed text-ink-soft">
              One platform for both sides of the consultation. Choose how you&apos;ll continue and
              MediQueue will take you to the right workspace.
            </p>

            <div className="mt-8 flex max-w-sm items-center gap-4 border-y border-line/80 py-4">
              <span className="font-display text-[2.1rem] leading-none text-brand">01</span>
              <span className="h-8 w-px bg-line" />
              <p className="text-[10.5px] font-bold uppercase leading-relaxed tracking-[0.11em] text-ink-soft">
                One account.
                <br />
                One locked role.
              </p>
            </div>

            {me && !loading ? (
              <div className="page-enter mt-6 max-w-md rounded-xl border border-brand/15 bg-white/80 p-3.5 shadow-card backdrop-blur">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-gradient text-[10px] font-extrabold text-white">
                    {initials(displayName)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-extrabold text-ink">
                      Signed in as {displayName}
                    </p>
                    <p className="mt-0.5 text-[10px] font-semibold text-ink-soft">
                      {accountRole
                        ? `${ROLE_LABELS[accountRole]} account · role locked`
                        : 'Finish choosing a role to set up your account'}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/70 pt-3">
                  {accountRole ? (
                    <Link to={roleHome(accountRole)} className={buttonClasses({ size: 'sm' })}>
                      Open dashboard
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </Link>
                  ) : (
                    <span className="text-[10px] font-semibold text-ink-soft">Role not set yet</span>
                  )}
                  <SignOutButton compact />
                </div>
              </div>
            ) : null}

            <p className="mt-7 hidden items-center gap-2 text-[10px] font-semibold text-ink-soft lg:flex">
              <ShieldCheck className="h-3.5 w-3.5 text-aqua" aria-hidden />
              Your dashboard is protected on the server.
            </p>
          </div>

          <div className="space-y-4">
            {ROLES.map((option, index) => {
              const Icon = option.icon
              const AccentIcon = option.accentIcon
              const isAccountRole = accountRole === option.role
              const isLocked = Boolean(accountRole && accountRole !== option.role)
              const isSelected = selected === option.role
              const dark = option.role === 'doctor'

              return (
                <button
                  key={option.role}
                  type="button"
                  onClick={() => choose(option.role)}
                  aria-disabled={isLocked}
                  aria-label={`Continue as ${ROLE_LABELS[option.role]}`}
                  style={{ animationDelay: `${index * 100}ms` }}
                  className={cn(
                    'group animate-rise relative flex w-full flex-col overflow-hidden rounded-2xl border p-5 text-left transition-all duration-300 ease-out sm:p-7',
                    'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-aqua/25',
                    dark
                      ? 'border-brand-dark bg-brand-dark text-white shadow-[0_28px_54px_-30px_rgba(16,42,67,0.7)]'
                      : 'border-line/90 bg-white shadow-card',
                    !isLocked && 'hover:-translate-y-1 hover:shadow-lift',
                    dark && !isLocked && 'hover:border-brand',
                    !dark && !isLocked && 'hover:border-brand/35',
                    isSelected && 'ring-4 ring-aqua/20',
                    isLocked && 'opacity-55',
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      'absolute inset-x-0 top-0 h-[2px]',
                      dark ? 'bg-gradient-to-r from-aqua via-aqua/60 to-transparent' : 'bg-gradient-to-r from-brand via-brand/50 to-transparent',
                    )}
                  />
                  <span
                    aria-hidden
                    className={cn(
                      'pointer-events-none absolute -right-2 -top-7 font-display text-[7.5rem] leading-none',
                      dark ? 'text-white/[0.055]' : 'text-brand/[0.055]',
                    )}
                  >
                    {option.index}
                  </span>

                  <div className="relative flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <span
                        className={cn(
                          'relative grid h-12 w-12 shrink-0 place-items-center rounded-xl border',
                          dark
                            ? 'border-white/15 bg-white/[0.07] text-aqua'
                            : 'border-brand/10 bg-brand-soft/70 text-brand',
                        )}
                      >
                        <Icon className="h-5 w-5" aria-hidden />
                      </span>
                      <div>
                        <p
                          className={cn(
                            'text-[9px] font-extrabold uppercase tracking-[0.18em]',
                            dark ? 'text-aqua/85' : 'text-brand/65',
                          )}
                        >
                          {option.role === 'patient' ? 'For patients' : 'For clinicians'}
                        </p>
                        <h2
                          className={cn(
                            'mt-2 font-display text-[1.85rem] leading-[1.02] sm:text-[2.15rem]',
                            dark ? 'text-white' : 'text-brand-dark',
                          )}
                        >
                          {option.title}
                        </h2>
                      </div>
                    </div>
                    <span
                      className={cn(
                        'mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full border transition-transform duration-300 group-hover:translate-x-0.5',
                        dark
                          ? 'border-white/15 bg-white/[0.06] text-white'
                          : 'border-line bg-paper text-brand',
                      )}
                    >
                      <AccentIcon className="h-3.5 w-3.5" aria-hidden />
                    </span>
                  </div>

                  <p
                    className={cn(
                      'relative mt-4 max-w-xl text-[12px] leading-relaxed',
                      dark ? 'text-white/60' : 'text-ink-soft',
                    )}
                  >
                    {option.description}
                  </p>

                  <div className="relative mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {option.highlights.map((item) => {
                      const HighlightIcon = item.icon
                      return (
                        <span
                          key={item.label}
                          className={cn(
                            'flex items-center gap-2 rounded-lg border px-2.5 py-2 text-[10px] font-semibold leading-tight',
                            dark
                              ? 'border-white/[0.08] bg-white/[0.045] text-white/68'
                              : 'border-line/65 bg-paper text-ink-soft',
                          )}
                        >
                          <HighlightIcon
                            className={cn('h-3.5 w-3.5 shrink-0', dark ? 'text-aqua' : 'text-brand')}
                            aria-hidden
                          />
                          {item.label}
                        </span>
                      )
                    })}
                  </div>

                  <div
                    className={cn(
                      'relative mt-5 flex items-center justify-between gap-4 border-t pt-4',
                      dark ? 'border-white/10' : 'border-line/70',
                    )}
                  >
                    <span
                      className={cn(
                        'inline-flex items-center gap-2 text-[11.5px] font-extrabold',
                        isLocked ? 'text-ink-soft' : dark ? 'text-white' : 'text-brand',
                      )}
                    >
                      {isSelected ? (
                        <>
                          <Spinner className={dark ? 'text-white' : undefined} />
                          Opening {ROLE_LABELS[option.role].toLowerCase()} sign in…
                        </>
                      ) : isLocked ? (
                        <>
                          <Lock className="h-3.5 w-3.5" aria-hidden />
                          Signed in as a {ROLE_LABELS[accountRole!].toLowerCase()}
                        </>
                      ) : (
                        <>
                          {isAccountRole
                            ? 'Continue to dashboard'
                            : `Continue as ${ROLE_LABELS[option.role].toLowerCase()}`}
                        </>
                      )}
                    </span>
                    <span
                      className={cn(
                        'grid h-8 w-8 place-items-center rounded-lg transition-transform duration-300 group-hover:translate-x-1',
                        dark ? 'bg-white text-brand-dark' : 'bg-brand text-white',
                      )}
                    >
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </span>
                  </div>
                </button>
              )
            })}

            {notice ? (
              <p
                role="status"
                className="animate-scale-in rounded-lg border border-amber-200/80 bg-amber-50 px-4 py-3 text-[11.5px] font-semibold leading-relaxed text-amber-800"
              >
                {notice}
              </p>
            ) : null}

            <p className="px-1 text-[10.5px] leading-relaxed text-ink-soft">
              New here? Choosing a role opens registration.{' '}
              <Link
                to="/about"
                className="font-bold text-brand underline decoration-brand/20 underline-offset-4"
              >
                How MediQueue works
              </Link>
            </p>
          </div>
        </div>

        <section
          aria-labelledby="support-heading"
          className="mt-14 border-t border-line/70 pt-8 sm:mt-20"
        >
          <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-brand/10 bg-brand-soft/60 text-brand">
                <Headset className="h-4 w-4" aria-hidden />
              </span>
              <div>
                <h2 id="support-heading" className="text-[13px] font-extrabold text-brand-dark">
                  Need a hand?
                </h2>
                <p className="mt-1 max-w-md text-[11.5px] leading-relaxed text-ink-soft">
                  Questions about an account, booking or queue? The MediQueue care desk can help.
                </p>
              </div>
            </div>
            <Link to="/help" className={buttonClasses({ size: 'md', variant: 'secondary' })}>
              Help &amp; customer care
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}
