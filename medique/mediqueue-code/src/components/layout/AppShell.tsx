import {
  Building2,
  CalendarCheck2,
  CalendarClock,
  CircleHelp,
  LayoutDashboard,
  ListOrdered,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'

import { cn } from '@/lib/cn'
import { initials } from '@/lib/format'
import { useSession } from '@/lib/session'
import { ProfilePictureModal } from '@/components/domain/ProfilePictureModal'
import { Logo } from './Logo'
import { SignOutButton } from './SignOutButton'

const PATIENT_NAV = [
  { to: '/app', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard, end: true },
  { to: '/app/doctors', label: 'Doctors', shortLabel: 'Doctors', icon: Stethoscope },
  { to: '/app/care', label: 'Hospitals', shortLabel: 'Care', icon: Building2 },
  { to: '/app/appointments', label: 'Appointments', shortLabel: 'Visits', icon: CalendarCheck2 },
  { to: '/app/profile', label: 'Profile', shortLabel: 'Profile', icon: UserRound },
]

const DOCTOR_NAV = [
  { to: '/app/doctor', label: 'Patient queue', shortLabel: 'Queue', icon: ListOrdered, end: true },
  { to: '/app/doctor/availability', label: 'Availability', shortLabel: 'Hours', icon: CalendarClock },
  { to: '/app/profile', label: 'Profile', shortLabel: 'Profile', icon: UserRound },
]

const TITLES: Record<string, string> = {
  '/app': 'Overview',
  '/app/doctors': 'Doctor directory',
  '/app/care': 'Hospitals & care',
  '/app/appointments': 'Appointments',
  '/app/profile': 'Profile',
  '/app/doctor': 'Patient queue',
  '/app/doctor/availability': 'Availability',
}

function sectionTitle(pathname: string): string {
  if (TITLES[pathname]) return TITLES[pathname]
  if (pathname.startsWith('/app/appointments/')) return 'Appointment'
  if (pathname.startsWith('/app/doctors/')) return 'Doctor profile'
  if (pathname.startsWith('/app/hospitals/')) return 'Hospital'
  if (pathname.startsWith('/app/doctor/claim')) return 'Link profile'
  if (pathname.startsWith('/app/doctor/consultation/')) return 'Consultation'
  if (pathname.startsWith('/app/records/')) return 'Medical record'
  return 'MediQueue'
}

export function AppShell() {
  const { me, refresh } = useSession()
  const [pictureOpen, setPictureOpen] = useState(false)
  const [pictureFailed, setPictureFailed] = useState(false)
  useEffect(() => setPictureFailed(false), [me?.user.picture])
  const location = useLocation()
  const isDoctor = me?.user.role === 'doctor'
  const nav = isDoctor ? DOCTOR_NAV : PATIENT_NAV
  const displayName = me?.doctor?.name ?? me?.patient?.fullName ?? me?.user.name ?? 'MediQueue user'
  const roleLabel = isDoctor ? 'Doctor workspace' : 'Patient workspace'
  const currentTitle = sectionTitle(location.pathname)
  const today = new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date())

  return (
    <div className="min-h-screen">
      <div className="mx-auto flex w-full max-w-[1480px]">
        <aside className="sticky top-0 hidden h-screen w-[17rem] shrink-0 flex-col border-r border-line/75 bg-white/78 px-5 py-6 backdrop-blur-xl lg:flex">
          <div className="flex items-center justify-between">
            <Logo />
            <span className="h-1.5 w-1.5 rounded-full bg-aqua shadow-[0_0_0_4px_rgba(37,184,176,0.1)]" />
          </div>

          <div className="mt-9 flex items-center gap-2.5">
            <span className="text-[9px] font-extrabold uppercase tracking-[0.19em] text-ink-soft/70">
              Workspace
            </span>
            <span className="h-px flex-1 bg-line/80" />
          </div>

          <nav className="mt-3 space-y-0.5" aria-label="Main">
            {nav.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-bold transition-colors duration-200',
                      isActive
                        ? 'bg-brand-soft/80 text-brand-dark'
                        : 'text-ink-soft hover:bg-mist hover:text-ink',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        aria-hidden
                        className={cn(
                          'absolute left-0 top-1/2 h-5 w-[2.5px] -translate-y-1/2 rounded-full bg-brand transition-all duration-300',
                          isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-40',
                        )}
                      />
                      <Icon
                        className={cn(
                          'h-[17px] w-[17px] transition-colors',
                          isActive ? 'text-brand' : 'text-ink-soft/75 group-hover:text-brand/80',
                        )}
                        aria-hidden
                      />
                      <span>{item.label}</span>
                      {isActive ? (
                        <span className="ml-auto h-1 w-1 rounded-full bg-aqua" aria-hidden />
                      ) : null}
                    </>
                  )}
                </NavLink>
              )
            })}
          </nav>

          <div className="mt-8">
            <div className="flex items-center gap-2.5">
              <span className="text-[9px] font-extrabold uppercase tracking-[0.19em] text-ink-soft/70">
                Support
              </span>
              <span className="h-px flex-1 bg-line/80" />
            </div>
            <Link
              to="/help"
              className="mt-3 flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[12.5px] font-bold text-ink-soft transition hover:bg-mist hover:text-brand"
            >
              <CircleHelp className="h-[16px] w-[16px] text-ink-soft/75" aria-hidden />
              Help &amp; care
            </Link>
          </div>

          <div className="mt-auto space-y-3 pt-6">
            <Link
              to={
                isDoctor
                  ? me?.doctor
                    ? '/app/doctor/availability'
                    : '/app/doctor/claim'
                  : '/app/doctors'
              }
              className="group relative block overflow-hidden rounded-xl border border-brand/10 bg-brand-soft/55 p-3.5 transition hover:border-brand/25 hover:bg-brand-soft"
            >
              <span aria-hidden className="absolute -right-5 -top-6 h-16 w-16 rounded-full border border-brand/10" />
              <span className="flex items-center gap-2 text-[9px] font-extrabold uppercase tracking-[0.15em] text-brand/75">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                Quick action
              </span>
              <span className="mt-2 flex items-center justify-between gap-2 text-[12.5px] font-bold leading-snug text-brand-dark">
                {isDoctor
                  ? me?.doctor
                    ? 'Manage weekly availability'
                    : 'Link a doctor profile'
                  : 'Search the doctor directory'}
                <span aria-hidden className="text-brand transition-transform group-hover:translate-x-0.5">→</span>
              </span>
            </Link>

            <div className="rounded-xl border border-line/80 bg-white p-2.5">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setPictureOpen(true)}
                  className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-brand-gradient text-[11px] font-extrabold text-white ring-1 ring-brand/10 transition hover:ring-2 hover:ring-aqua/45"
                  aria-label="Change profile picture"
                >
                  {me?.user.picture && !pictureFailed ? (
                    <img
                      src={me.user.picture}
                      alt=""
                      className="h-full w-full object-cover"
                      onError={() => setPictureFailed(true)}
                    />
                  ) : (
                    initials(displayName)
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-extrabold text-ink">{displayName}</p>
                  <p className="mt-0.5 truncate text-[10px] font-semibold text-ink-soft">{roleLabel}</p>
                </div>
                <SignOutButton compact />
              </div>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-line/70 bg-white/82 backdrop-blur-xl lg:hidden">
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <Logo compact to={isDoctor ? '/app/doctor' : '/app'} />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPictureOpen(true)}
                  className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-lg bg-brand-gradient text-[10px] font-extrabold text-white ring-1 ring-brand/10"
                  aria-label="Change profile picture"
                >
                  {me?.user.picture && !pictureFailed ? (
                    <img
                      src={me.user.picture}
                      alt=""
                      className="h-full w-full object-cover"
                      onError={() => setPictureFailed(true)}
                    />
                  ) : (
                    initials(displayName)
                  )}
                </button>
                <SignOutButton compact />
              </div>
            </div>
          </header>

          <div className="hidden items-center justify-between border-b border-line/65 px-10 py-3.5 lg:flex">
            <div className="flex items-center gap-2.5 text-[11px] font-semibold text-ink-soft">
              <span className="text-brand">{currentTitle}</span>
              <span className="text-line-strong">/</span>
              <span>{isDoctor ? 'Clinical workspace' : 'Personal health'}</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-[10.5px] font-semibold tabular-nums text-ink-soft">{today}</span>
              <span className="h-3.5 w-px bg-line" aria-hidden />
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-brand">
                <span className="h-1.5 w-1.5 rounded-full bg-aqua pulse-dot" aria-hidden />
                Live queue connected
              </span>
            </div>
          </div>

          <main
            className="page-enter mx-auto w-full max-w-[1220px] flex-1 px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-10 lg:pt-8"
            key={location.pathname}
          >
            <Outlet />
          </main>

          <footer className="mx-auto hidden w-full max-w-[1220px] items-center justify-between gap-4 px-10 pb-7 text-[10.5px] font-medium text-ink-soft/80 lg:flex">
            <p>© {new Date().getFullYear()} MediQueue · Appointments and queue management</p>
            <p className="flex items-center gap-1.5">
              <span className="h-1 w-1 rounded-full bg-emerald-500" aria-hidden />
              Secure session
            </p>
          </footer>
        </div>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line/80 bg-white/94 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
        aria-label="Mobile navigation"
      >
        <div className="mx-auto flex max-w-md items-stretch justify-around px-2">
          {nav.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'relative flex min-w-0 flex-1 flex-col items-center gap-1 px-1 pb-2.5 pt-2 text-[9.5px] font-bold transition-colors',
                    isActive ? 'text-brand' : 'text-ink-soft/80',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      aria-hidden
                      className={cn(
                        'absolute top-0 h-[2px] w-7 rounded-b-full bg-brand transition-opacity',
                        isActive ? 'opacity-100' : 'opacity-0',
                      )}
                    />
                    <Icon
                      className={cn('h-[19px] w-[19px]', isActive ? 'text-brand' : 'text-ink-soft/70')}
                      strokeWidth={isActive ? 2.3 : 1.9}
                      aria-hidden
                    />
                    <span className="truncate">{item.shortLabel}</span>
                  </>
                )}
              </NavLink>
            )
          })}
        </div>
      </nav>

      <ProfilePictureModal
        open={pictureOpen}
        onClose={() => setPictureOpen(false)}
        currentPicture={me?.user.picture ?? null}
        displayName={displayName}
        onSaved={refresh}
      />
    </div>
  )
}
