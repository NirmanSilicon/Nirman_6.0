import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

import type { ConfigResponse, MeResponse } from '@shared/api'
import { ApiError, api } from './api'

interface SessionValue {
  me: MeResponse | null
  config: ConfigResponse | null
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

const SessionContext = createContext<SessionValue | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<MeResponse | null>(null)
  const [config, setConfig] = useState<ConfigResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const [nextMe, nextConfig] = await Promise.all([
        api.me().catch((cause: unknown) => {
          if (cause instanceof ApiError && cause.status === 401) return null
          throw cause
        }),
        api.config().catch(() => null),
      ])
      setMe(nextMe)
      if (nextConfig) setConfig(nextConfig)
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load your session')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const value = useMemo<SessionValue>(
    () => ({ me, config, loading, error, refresh }),
    [me, config, loading, error, refresh],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext)
  if (!value) throw new Error('useSession must be used inside <SessionProvider>')
  return value
}
