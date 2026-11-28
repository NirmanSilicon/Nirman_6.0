import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

import { FullPageLoader } from '@/components/ui/Feedback'
import { useSession } from '@/lib/session'

export function RequireAuth({ children }: { children: ReactNode }) {
  const { me, loading, error } = useSession()
  const location = useLocation()

  if (loading) return <FullPageLoader />
  if (error && !me) {
    return (
      <div className="grid min-h-screen place-items-center px-6">
        <div className="max-w-md text-center">
          <h1 className="text-xl font-semibold text-ink">We could not reach the MediQueue API</h1>
          <p className="mt-2 text-sm text-ink-soft">{error}</p>
        </div>
      </div>
    )
  }
  if (!me) {
    const next = encodeURIComponent(`${location.pathname}${location.search}`)
    return <Navigate to={`/signin?next=${next}`} replace />
  }
  if (!me.user.role) return <Navigate to="/onboarding" replace />

  return <>{children}</>
}

export function RequireSession({ children }: { children: ReactNode }) {
  const { me, loading } = useSession()
  const location = useLocation()

  if (loading) return <FullPageLoader />
  if (!me) {
    const next = encodeURIComponent(location.pathname)
    return <Navigate to={`/signin?next=${next}`} replace />
  }
  return <>{children}</>
}
