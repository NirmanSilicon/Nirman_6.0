import { ArrowUpRight, CircleHelp } from 'lucide-react'
import { Link } from 'react-router-dom'

import { buttonClasses } from '@/components/ui/Button'
import { useSession } from '@/lib/session'
import { Logo } from './Logo'

export function SiteHeader() {
  const { me, loading } = useSession()

  return (
    <header className="sticky top-0 z-30 border-b border-line/65 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex min-h-[4.25rem] w-full max-w-[76rem] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex" aria-label="Public navigation">
          <a
            href="#how-it-works"
            className="rounded-lg px-3 py-2 text-[12px] font-bold text-ink-soft transition hover:bg-brand-soft/50 hover:text-brand"
          >
            How it works
          </a>
          <a
            href="#features"
            className="rounded-lg px-3 py-2 text-[12px] font-bold text-ink-soft transition hover:bg-brand-soft/50 hover:text-brand"
          >
            Platform
          </a>
          <Link
            to="/help"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[12px] font-bold text-ink-soft transition hover:bg-brand-soft/50 hover:text-brand"
          >
            <CircleHelp className="h-3.5 w-3.5" aria-hidden />
            Help
          </Link>
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          {!loading && me?.user.role ? (
            <Link
              to={me.user.role === 'doctor' ? '/app/doctor' : '/app'}
              className={buttonClasses({ size: 'sm' })}
            >
              <span className="hidden sm:inline">Open dashboard</span>
              <span className="sm:hidden">Dashboard</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          ) : !loading && me ? (
            <Link to="/onboarding" className={buttonClasses({ size: 'sm', variant: 'secondary' })}>
              Finish setup
            </Link>
          ) : (
            <>
              <Link
                to="/signin"
                className="hidden rounded-lg px-3 py-2 text-[12px] font-bold text-ink-soft transition hover:bg-brand-soft/50 hover:text-brand sm:inline-flex"
              >
                Sign in
              </Link>
              <Link to="/" className={buttonClasses({ size: 'sm' })}>
                Get started
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
