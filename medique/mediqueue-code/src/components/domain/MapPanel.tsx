import L from 'leaflet'
import { Info } from 'lucide-react'
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet'

const markerIcon = L.divIcon({
  className: '',
  html: '<span style="display:block;width:18px;height:18px;border-radius:9999px;background:#25B8B0;border:3px solid #ffffff;box-shadow:0 0 0 4px rgba(37,184,176,0.25)"></span>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
})

/**
 * Keyless OpenStreetMap view. Clinic coordinates are supplied by the doctor at
 * registration, so the marker is labelled as approximate.
 */
export function MapPanel({
  latitude,
  longitude,
  name,
  height = 280,
}: {
  latitude: number
  longitude: number
  name: string
  height?: number
}) {
  return (
    <div>
      <div className="overflow-hidden rounded-lg border border-line/70" style={{ height }}>
        <MapContainer
          center={[latitude, longitude]}
          zoom={14}
          scrollWheelZoom={false}
          style={{ height: '100%', width: '100%' }}
          attributionControl
        >
          <TileLayer
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          <Marker position={[latitude, longitude]} icon={markerIcon}>
            <Popup>
              <span className="font-semibold">{name}</span>
              <br />
              Approximate location
            </Popup>
          </Marker>
        </MapContainer>
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-[9px] text-ink-soft/80">
        <Info className="h-3 w-3 shrink-0" aria-hidden />
        Approximate location · based on the registered clinic address
      </p>
    </div>
  )
}
