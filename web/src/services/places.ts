import type { Place, PlaceType } from '../types'
import { SHOPS } from '../data/shops'

// Nearby recyclers, resellers and repair shops from OpenStreetMap (Overpass API) – free, no key.
// Addresses missing from the map data are filled in lazily via Nominatim reverse geocoding.
// "Open in Google Maps" / "Directions" links go to Google Maps for each place.

const OVERPASS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
]

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371, rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(x))
}

type Tags = Record<string, string>

function classify(tags: Tags): PlaceType {
  const name = (tags.name || '').toLowerCase()
  if (tags.amenity === 'recycling' || /e-?waste|recycl|scrap/.test(name)) return 'recycler'
  if (tags.craft === 'electronics_repair' || /repair|service/.test(name)) return 'repair'
  return 'reseller'
}

function addressOf(t: Tags) {
  const line1 = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ')
  const parts = [t['addr:place'], line1, t['addr:suburb'] || t['addr:neighbourhood'], t['addr:city'] || t['addr:district'], t['addr:postcode']].filter(Boolean)
  return parts.length ? parts.join(', ') : ''
}

interface Recycler { id: number; name: string; address: string; phone: string; lat: number; lng: number; distance_km: number; cpcb_reg_no?: string }

async function registerNearby({ lat, lng }: { lat: number; lng: number }, radiusM: number, signal?: AbortSignal): Promise<Place[]> {
  const res = await fetch(`/v1/recyclers?lat=${lat}&lng=${lng}&radius=${Math.max(5, radiusM / 1000)}&limit=60`, { signal })
  if (!res.ok) throw new Error('register ' + res.status)
  const j = await res.json()
  return (j.items as Recycler[]).filter((r) => r.lat != null).map((r) => ({
    id: 'r' + r.id, name: r.name, type: 'recycler' as const, lat: r.lat, lng: r.lng,
    address: r.address || '', phone: r.phone || '', hours: '', website: '', km: r.distance_km,
  }))
}

function shopsNearby(c: { lat: number; lng: number }, radiusM: number): Place[] {
  return SHOPS.map((x, i) => ({ id: 's' + i, name: x.name, type: x.type, lat: x.lat, lng: x.lng, address: x.address, phone: '', hours: x.hours, website: '', km: haversineKm(c, x) }))
    .filter((x) => x.km * 1000 <= radiusM)
}

export async function fetchNearby(c: { lat: number; lng: number }, radius = 7000, signal?: AbortSignal): Promise<Place[]> {
  const [reg, osm] = await Promise.allSettled([registerNearby(c, radius, signal), fetchOsm(c, radius, signal)])
  if (signal?.aborted) throw new DOMException('aborted', 'AbortError')
  const seen = new Set<string>()
  const all = [...(reg.status === 'fulfilled' ? reg.value : []), ...shopsNearby(c, radius), ...(osm.status === 'fulfilled' ? osm.value : [])]
    .filter((p) => { const k = p.name.toLowerCase().slice(0, 18) + p.lat.toFixed(2) + p.lng.toFixed(2); if (seen.has(k)) return false; seen.add(k); return true })
    .sort((x, y) => x.km - y.km)
  if (!all.length && reg.status === 'rejected') throw reg.reason
  return all
}

async function fetchOsm({ lat, lng }: { lat: number; lng: number }, radius: number, signal?: AbortSignal): Promise<Place[]> {
  const cacheKey = `ob_nearby_${lat.toFixed(2)}_${lng.toFixed(2)}_${radius}`
  try {
    const c = JSON.parse(sessionStorage.getItem(cacheKey) || 'null')
    if (c && Date.now() - c.t < 30 * 60 * 1000) return c.items
  } catch { /* ignore */ }
  const a = `(around:${radius},${lat},${lng})`
  const q = `[out:json][timeout:8];(
    nwr["amenity"="recycling"]["recycling:electrical_items"="yes"]${a};
    nwr["shop"="electronics"]["name"]${a};
    nwr["shop"="mobile_phone"]["name"]${a};
    nwr["shop"="computer"]["name"]${a};
    nwr["craft"="electronics_repair"]["name"]${a};
  );out center tags 60;`
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), 5000)
  signal?.addEventListener('abort', () => ctl.abort())
  try {
    const res = await fetch(OVERPASS[0], { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: ctl.signal })
    if (!res.ok) throw new Error('osm')
    const json = await res.json()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const items: Place[] = (json.elements || []).map((el: any): Place | null => {
      const tags: Tags = el.tags || {}
      const p = { lat: el.lat ?? el.center?.lat, lng: el.lon ?? el.center?.lon } as { lat: number; lng: number }
      if (!tags.name || p.lat == null) return null
      return { id: el.type[0] + el.id, name: tags.name, type: classify(tags), lat: p.lat, lng: p.lng, address: addressOf(tags),
        phone: tags.phone || tags['contact:phone'] || '', hours: tags.opening_hours || '', website: tags.website || tags['contact:website'] || '',
        km: haversineKm({ lat, lng }, p) }
    }).filter((x: Place | null): x is Place => !!x)
    try { sessionStorage.setItem(cacheKey, JSON.stringify({ t: Date.now(), items })) } catch { /* ignore */ }
    return items
  } finally { clearTimeout(timer) }
}

// ---- address lookup (1 request/second, cached) ----
const ADDR_KEY = 'ob_addr_cache'
const readAddr = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(ADDR_KEY) || 'null') || {} } catch { return {} } }
let queue: Promise<string> = Promise.resolve('')

export function reverseAddress(item: Place): Promise<string> {
  const cache = readAddr()
  if (cache[item.id]) return Promise.resolve(cache[item.id])
  queue = queue.then(async () => {
    await new Promise((r) => setTimeout(r, 1100))
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&lat=${item.lat}&lon=${item.lng}`, { headers: { 'Accept-Language': 'en' } })
      const j = await res.json()
      const a = j.address || {}
      const short = [a.road, a.neighbourhood || a.suburb, a.city || a.town || a.village || a.county, a.postcode].filter(Boolean).join(', ') || (j.display_name || '').split(',').slice(0, 4).join(',')
      const c = readAddr(); c[item.id] = short
      try { localStorage.setItem(ADDR_KEY, JSON.stringify(c)) } catch { /* ignore */ }
      return short
    } catch { return '' }
  })
  return queue
}

export interface SearchHit { label: string; state: string; city: string; lat: number; lng: number }

export async function searchPlace(text: string): Promise<SearchHit[]> {
  const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&limit=5&addressdetails=1&q=${encodeURIComponent(text)}`)
  const j = await res.json()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return j.map((x: any) => ({
    label: x.display_name.split(',').slice(0, 3).join(',').trim(),
    state: x.address?.state || '',
    city: x.address?.city || x.address?.town || x.address?.village || x.name,
    lat: parseFloat(x.lat), lng: parseFloat(x.lon),
  }))
}

export async function placeName(lat: number, lng: number) {
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&lat=${lat}&lon=${lng}`)
    const j = await res.json()
    const a = j.address || {}
    const city = a.city || a.town || a.village || a.county || a.state_district || ''
    return { city, state: a.state || '', label: [city, a.state].filter(Boolean).join(', ') || 'Your location' }
  } catch { return { city: '', state: '', label: 'Your location' } }
}

export const gmapsPlace = (p: Place) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name + ' ' + p.lat + ',' + p.lng)}`
export const gmapsDirections = (p: Place) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`
export const gmapsFind = (city: string) => `https://www.google.com/maps/search/${encodeURIComponent('authorised e-waste recycler in ' + (city || 'my area'))}`
