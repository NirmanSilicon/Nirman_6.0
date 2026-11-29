import { useCallback, useRef, useState } from 'react'

export type GeoStatus = 'idle' | 'locating' | 'ready' | 'denied' | 'unavailable'

export interface UserLocation {
  lat: number
  lng: number
  accuracyMeters: number
}

/**
 * Browser geolocation for optional distance sorting. The coordinates stay in
 * component state: they are never persisted or sent anywhere except the
 * hospital directory request that needs them.
 */
export function useGeolocation() {
  const [status, setStatus] = useState<GeoStatus>('idle')
  const [location, setLocation] = useState<UserLocation | null>(null)
  const inFlight = useRef(false)

  const locate = useCallback(() => {
    if (inFlight.current) return
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setStatus('unavailable')
      return
    }

    inFlight.current = true
    setStatus('locating')
    navigator.geolocation.getCurrentPosition(
      (position) => {
        inFlight.current = false
        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracyMeters: Math.round(position.coords.accuracy),
        })
        setStatus('ready')
      },
      (error) => {
        inFlight.current = false
        setStatus(error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable')
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    )
  }, [])

  const clear = useCallback(() => {
    setLocation(null)
    setStatus('idle')
  }, [])

  return { status, location, locate, clear }
}
