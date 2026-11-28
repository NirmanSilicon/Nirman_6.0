import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { Place, PlaceType } from '../types'

const icon = (type: PlaceType | undefined, sel: boolean) =>
  L.divIcon({ className: 'pin ' + (type || '') + (sel ? ' sel' : ''), html: '<span></span>', iconSize: [28, 28], iconAnchor: [14, 28] })

interface Props { center: { lat: number; lng: number }; items: Place[]; selectedId: string | null; onSelect: (id: string) => void; label: string }

export default function MapView({ center, items, selectedId, onSelect, label }: Props) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const layer = useRef<L.LayerGroup | null>(null)
  const markers = useRef<Record<string, L.Marker>>({})
  const home = useRef<L.CircleMarker | null>(null)

  useEffect(() => {
    if (!el.current) return
    const m = L.map(el.current, { zoomControl: false, attributionControl: false }).setView([center.lat, center.lng], 13)
    L.control.zoom({ position: 'bottomright' }).addTo(m)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', { subdomains: 'abcd', maxZoom: 19 }).addTo(m)
    L.control.attribution({ position: 'bottomleft', prefix: false }).addAttribution('© OpenStreetMap contributors © CARTO').addTo(m)
    layer.current = L.layerGroup().addTo(m)
    map.current = m
    setTimeout(() => m.invalidateSize(), 250)
    return () => { m.remove(); map.current = null }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const m = map.current
    if (!m) return
    m.flyTo([center.lat, center.lng], 13, { duration: 0.9 })
    home.current?.remove()
    home.current = L.circleMarker([center.lat, center.lng], { radius: 8, color: '#0B0B0C', weight: 2, fillColor: '#F2F2F3', fillOpacity: 1, className: 'home-dot' }).addTo(m).bindTooltip(label || '')
  }, [center.lat, center.lng, label])

  useEffect(() => {
    if (!layer.current) return
    layer.current.clearLayers()
    markers.current = {}
    items.forEach((p) => {
      const mk = L.marker([p.lat, p.lng], { icon: icon(p.type, false) }).on('click', () => onSelect(p.id)).bindTooltip(p.name)
      mk.addTo(layer.current!)
      markers.current[p.id] = mk
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items])

  useEffect(() => {
    Object.entries(markers.current).forEach(([id, mk]) => {
      const p = items.find((x) => x.id === id)
      mk.setIcon(icon(p?.type, id === selectedId))
      mk.setZIndexOffset(id === selectedId ? 1000 : 0)
    })
    const sel = selectedId ? markers.current[selectedId] : null
    if (sel && map.current) map.current.flyTo(sel.getLatLng(), Math.max(map.current.getZoom(), 15), { duration: 0.6 })
  }, [selectedId, items])

  return <div ref={el} className="map-el" />
}
