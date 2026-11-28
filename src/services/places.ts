import type { Place, PlaceType } from '../types'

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

const FILTER_NAME = '(e-?waste|recycl|scrap|second ?hand|used|spare|component|electronic|mobile|computer|laptop)'

export async function fetchNearby({ lat, lng }: { lat: number; lng: number }, radius = 7000, signal?: AbortSignal): Promise<Place[]> {
  const cacheKey = `ob_nearby_${lat.toFixed(2)}_${lng.toFixed(2)}_${radius}`
  try {
    const c = JSON.parse(sessionStorage.getItem(cacheKey) || 'null')
    if (c && Date.now() - c.t < 30 * 60 * 1000) return c.items
  } catch { /* ignore */ }

  const a = `(around:${radius},${lat},${lng})`
  const q = `[out:json][timeout:25];(
    nwr["amenity"="recycling"]["recycling:electrical_items"="yes"]${a};
    nwr["amenity"="recycling"]["recycling:small_appliances"="yes"]${a};
    nwr["name"~"e-?waste|ewaste|recycl",i]${a};
    nwr["shop"="second_hand"]["name"~"${FILTER_NAME}",i]${a};
    nwr["shop"="electronics"]${a};
    nwr["shop"="mobile_phone"]${a};
    nwr["shop"="computer"]${a};
    nwr["craft"="electronics_repair"]${a};
  );out center tags 120;`

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let json: any, lastErr: unknown
  for (const ep of OVERPASS) {
    try {
      const res = await fetch(ep, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal })
      if (!res.ok) throw new Error('Overpass ' + res.status)
      json = await res.json()
      break
    } catch (e) { if ((e as Error).name === 'AbortError') throw e; lastErr = e }
  }
  if (!json) throw lastErr || new Error('Could not load places')

  const seen = new Set()
  const items = (json.elements || [])
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((el: any): Place | null => {
      const tags: Tags = el.tags || {}
      const p = { lat: el.lat ?? el.center?.lat, lng: el.lon ?? el.center?.lon } as { lat: number; lng: number }
      if (!tags.name || p.lat == null) return null
      const key = tags.name.toLowerCase() + p.lat.toFixed(3) + p.lng.toFixed(3)
      if (seen.has(key)) return null
      seen.add(key)
      return {
        id: el.type[0] + el.id,
        name: tags.name,
        type: classify(tags),
        lat: p.lat, lng: p.lng,
        address: addressOf(tags),
        phone: tags.phone || tags['contact:phone'] || '',
        hours: tags.opening_hours || '',
        website: tags.website || tags['contact:website'] || '',
        km: haversineKm({ lat, lng }, p),
      }
    })
    .filter((x: Place | null): x is Place => !!x)
    .sort((x: Place, y: Place) => (x.type === 'recycler' ? -0.4 : 0) + x.km / 10 - ((y.type === 'recycler' ? -0.4 : 0) + y.km / 10))
    .sort((x: Place, y: Place) => x.km - y.km)

  try { sessionStorage.setItem(cacheKey, JSON.stringify({ t: Date.now(), items })) } catch { /* ignore */ }
  return items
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
