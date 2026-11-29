import { badRequest } from './http'

export interface GeoPoint {
  lat: number
  lng: number
}

const EARTH_RADIUS_KM = 6371

const toRadians = (degrees: number) => (degrees * Math.PI) / 180

/**
 * Parses optional `lat`/`lng` query parameters. Both must be supplied together
 * as decimal degrees; `null` means the caller did not share a location.
 */
export function parseOrigin(latRaw?: string, lngRaw?: string): GeoPoint | null {
  if (latRaw === undefined && lngRaw === undefined) return null
  if (latRaw === undefined || lngRaw === undefined) {
    throw badRequest('Send `lat` and `lng` together')
  }

  const lat = Number(latRaw)
  const lng = Number(lngRaw)
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    throw badRequest('`lat` must be within -90..90 and `lng` within -180..180')
  }

  return { lat, lng }
}

/** Great-circle distance in kilometres. */
export function distanceKm(from: GeoPoint, to: GeoPoint): number {
  const dLat = toRadians(to.lat - from.lat)
  const dLng = toRadians(to.lng - from.lng)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.lat)) * Math.cos(toRadians(to.lat)) * Math.sin(dLng / 2) ** 2

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)))
}
