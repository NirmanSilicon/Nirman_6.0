import React, { useEffect, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { ChevronRight, Compass, RotateCcw } from 'lucide-react'

const ODISHA_BOUNDS = [
  [80.8, 17.4],
  [88.1, 22.9],
]

const VERDICT_COLORS = {
  illegal: '#ef4444',
  'over-mined': '#f97316',
  depleted: '#a855f7',
  caution: '#eab308',
  safe: '#10b981',
}

function buildLegend(activeLayer) {
  if (activeLayer === 'ndvi') {
    return {
      title: 'NDVI Vegetation Loss (ha)',
      items: [
        { color: '#ef4444', label: 'Severe Loss (≥ 1.5 ha)' },
        { color: '#f97316', label: 'Moderate Loss (0.35–1.5 ha)' },
        { color: '#10b981', label: 'Stable / Regrowth' },
      ],
    }
  }
  if (activeLayer === 'extraction') {
    return {
      title: 'Extraction vs Approved Plan',
      items: [
        { color: '#ef4444', label: 'Outside Lease (Illegal)' },
        { color: '#f97316', label: 'Over-mined (> Plan)' },
        { color: '#06b6d4', label: 'Under-mined (Within Plan)' },
        { color: '#475569', label: 'Untouched' },
      ],
    }
  }
  if (activeLayer === 'mineral') {
    return {
      title: 'Mineral-Indicative (RF · Surface Only)',
      items: [
        { color: '#dc2626', label: 'Iron / Laterite' },
        { color: '#a855f7', label: 'Chromite / Ultramafic' },
        { color: '#f59e0b', label: 'Bauxite / Aluminous' },
        { color: '#334155', label: 'Coal / Carbonaceous' },
        { color: '#10b981', label: 'Vegetation Background' },
      ],
    }
  }
  if (activeLayer === 'safety') {
    return {
      title: 'Slope Stability (InSAR: Roadmap)',
      items: [
        { color: '#ef4444', label: 'Red — High Slope / Steep Pit' },
        { color: '#eab308', label: 'Yellow — Moderate Bench' },
        { color: '#10b981', label: 'Green — Stable' },
      ],
    }
  }
  return {
    title: 'Zone / Mine Verdict',
    items: [
      { color: '#ef4444', label: 'Illegal (Outside Lease)' },
      { color: '#f97316', label: 'Over-mined' },
      { color: '#a855f7', label: 'Depleted' },
      { color: '#eab308', label: 'Caution (Forest / Slope)' },
      { color: '#10b981', label: 'Safe' },
    ],
  }
}

function getZoneColorExpression(activeLayer) {
  if (activeLayer === 'ndvi') {
    return [
      'case',
      ['>=', ['get', 'forest_loss_ha'], 1.5], '#ef4444',
      ['>=', ['get', 'forest_loss_ha'], 0.35], '#f97316',
      '#10b981',
    ]
  }
  if (activeLayer === 'extraction') {
    return [
      'match',
      ['get', 'extraction_status'],
      'outside_lease', '#ef4444',
      'over-mined', '#f97316',
      'under-mined', '#06b6d4',
      '#475569',
    ]
  }
  if (activeLayer === 'mineral') {
    return [
      'match',
      ['get', 'mineral_class'],
      'iron_laterite', '#dc2626',
      'chromite_ultramafic', '#a855f7',
      'bauxite_aluminous', '#f59e0b',
      'coal_carbonaceous', '#334155',
      '#10b981',
    ]
  }
  if (activeLayer === 'safety') {
    return [
      'match',
      ['get', 'safety_tier'],
      'red', '#ef4444',
      'yellow', '#eab308',
      '#10b981',
    ]
  }
  return [
    'match',
    ['get', 'verdict'],
    'illegal', '#ef4444',
    'over-mined', '#f97316',
    'depleted', '#a855f7',
    'caution', '#eab308',
    '#10b981',
  ]
}

export default function OdishaMap({
  odishaBoundary,
  minesGeojson,
  mines,
  selectedMine,
  zonesGeojson,
  selectedZone,
  activeLayer,
  showRasterOverlay,
  rasterMeta,
  selectedDistrict,
  districts,
  onSelectDistrict,
  onSelectMine,
  onSelectZone,
  onResetStateView,
}) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const popupRef = useRef(null)
  const [mapReady, setMapReady] = useState(false)

  // Initialize MapLibre once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {
          esriDark: {
            type: 'raster',
            tiles: [
              'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
            ],
            tileSize: 256,
            attribution: '© Esri · OpenStreetMap contributors',
          },
        },
        layers: [
          {
            id: 'background',
            type: 'background',
            paint: { 'background-color': '#070b14' },
          },
          {
            id: 'esri-tiles',
            type: 'raster',
            source: 'esriDark',
            paint: { 'raster-opacity': 0.88 },
          },
        ],
      },
      center: [84.6, 20.3],
      zoom: 6.4,
      minZoom: 5.8,
      maxZoom: 16.5,
      maxBounds: ODISHA_BOUNDS,
    })

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
    // Suppress tile network errors if user runs 100% offline
    map.on('error', () => {})

    map.on('load', () => {
      map.addSource('odisha-state', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
      map.addLayer({
        id: 'odisha-state-fill',
        type: 'fill',
        source: 'odisha-state',
        paint: { 'fill-color': '#0ea5e9', 'fill-opacity': 0.04 },
      })
      map.addLayer({
        id: 'odisha-state-line',
        type: 'line',
        source: 'odisha-state',
        paint: { 'line-color': '#38bdf8', 'line-width': 2.2, 'line-opacity': 0.85 },
      })

      map.addSource('odisha-districts', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
      map.addLayer({
        id: 'districts-fill',
        type: 'fill',
        source: 'odisha-districts',
        paint: { 'fill-color': '#1e293b', 'fill-opacity': 0.14 },
      })
      map.addLayer({
        id: 'districts-line',
        type: 'line',
        source: 'odisha-districts',
        paint: {
          'line-color': '#64748b',
          'line-width': 1.1,
          'line-dasharray': [3, 2],
        },
      })

      // Mine lease polygons
      map.addSource('mines-polys', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
      map.addLayer({
        id: 'mines-fill',
        type: 'fill',
        source: 'mines-polys',
        paint: {
          'fill-color': [
            'match',
            ['get', 'verdict'],
            'illegal', '#ef4444',
            'over-mined', '#f97316',
            'depleted', '#a855f7',
            'caution', '#eab308',
            '#10b981',
          ],
          'fill-opacity': 0.35,
        },
      })
      map.addLayer({
        id: 'mines-outline',
        type: 'line',
        source: 'mines-polys',
        paint: { 'line-color': '#f8fafc', 'line-width': 1.6 },
      })

      // Mine centroid markers for state-level visibility
      map.addSource('mines-points', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
      map.addLayer({
        id: 'mines-circles',
        type: 'circle',
        source: 'mines-points',
        maxzoom: 12.2,
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['get', 'risk_score'], 0, 7, 100, 14],
          'circle-color': [
            'match',
            ['get', 'verdict'],
            'illegal', '#ef4444',
            'over-mined', '#f97316',
            'depleted', '#a855f7',
            'caution', '#eab308',
            '#10b981',
          ],
          'circle-stroke-width': 2,
          'circle-stroke-color': '#0f172a',
          'circle-opacity': 0.92,
        },
      })

      // 250m Zone Grid Layer
      map.addSource('mine-zones', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
      map.addLayer({
        id: 'zones-fill',
        type: 'fill',
        source: 'mine-zones',
        paint: {
          'fill-color': getZoneColorExpression('verdict'),
          'fill-opacity': 0.62,
        },
      })
      map.addLayer({
        id: 'zones-line',
        type: 'line',
        source: 'mine-zones',
        paint: {
          'line-color': ['case', ['get', 'in_lease'], '#e2e8f0', '#ef4444'],
          'line-width': ['case', ['get', 'in_lease'], 0.8, 1.5],
          'line-opacity': 0.75,
        },
      })

      // Selected mine click / zone click handlers
      map.on('click', 'mines-circles', (e) => {
        const feat = e.features?.[0]
        if (feat?.properties?.id) {
          onSelectMine(feat.properties.id)
        }
      })
      map.on('click', 'mines-fill', (e) => {
        const feat = e.features?.[0]
        if (feat?.properties?.id) {
          onSelectMine(feat.properties.id)
        }
      })
      map.on('click', 'zones-fill', (e) => {
        const feat = e.features?.[0]
        if (!feat) return
        const props = feat.properties
        onSelectZone(props.id)

        if (popupRef.current) popupRef.current.remove()
        const html = `
          <div style="font-size:11px;min-width:190px;">
            <div style="font-weight:700;color:#fff;margin-bottom:4px;">Zone ${String(props.id).split('__').pop()}</div>
            <div>Verdict: <strong style="color:${VERDICT_COLORS[props.verdict] || '#fff'};text-transform:uppercase;">${props.verdict}</strong> (Risk ${props.risk_score})</div>
            <div>Confidence: <strong>${props.confidence}%</strong></div>
            <div>Forest loss: <strong>${props.forest_loss_ha} ha</strong></div>
            <div>Extracted: <strong>${Number(props.vol_extracted_m3).toLocaleString()} m³</strong></div>
            <div>Remaining: <strong>${Number(props.remaining_t).toLocaleString()} t</strong></div>
            <div>Slope: <strong>${props.slope_deg}° (${props.safety_tier})</strong></div>
            <div style="color:#fbbf24;margin-top:4px;font-size:10px;">${props.mineral_class} · Not sub-surface proof</div>
          </div>
        `
        popupRef.current = new maplibregl.Popup({ closeButton: true })
          .setLngLat(e.lngLat)
          .setHTML(html)
          .addTo(map)
      })

      map.on('click', 'districts-fill', (e) => {
        // Only drill to district if user didn't click a mine/zone
        const mineHits = map.queryRenderedFeatures(e.point, { layers: ['mines-circles', 'mines-fill', 'zones-fill'] })
        if (mineHits.length > 0) return
        const feat = e.features?.[0]
        if (feat?.properties?.id) {
          onSelectDistrict(feat.properties.id)
        }
      })

      ;['mines-circles', 'mines-fill', 'zones-fill', 'districts-fill'].forEach((lyr) => {
        map.on('mouseenter', lyr, () => {
          map.getCanvas().style.cursor = 'pointer'
        })
        map.on('mouseleave', lyr, () => {
          map.getCanvas().style.cursor = ''
        })
      })

      setMapReady(true)
    })

    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  // Sync Odisha state + district GeoJSON
  useEffect(() => {
    const map = mapRef.current
    if (!mapReady || !map || !odishaBoundary) return
    map.getSource('odisha-state')?.setData(odishaBoundary.state)
    map.getSource('odisha-districts')?.setData(odishaBoundary.districts)
  }, [mapReady, odishaBoundary])

  // Sync Mines polygons & centroid points
  useEffect(() => {
    const map = mapRef.current
    if (!mapReady || !map || !minesGeojson) return
    map.getSource('mines-polys')?.setData(minesGeojson)
    const ptFc = {
      type: 'FeatureCollection',
      features: (mines || []).map((m) => ({
        type: 'Feature',
        id: m.id,
        properties: {
          id: m.id,
          name: m.name,
          verdict: m.verdict,
          risk_score: m.risk_score,
          mineral_type: m.mineral_type,
        },
        geometry: {
          type: 'Point',
          coordinates: [m.centroid_lon, m.centroid_lat],
        },
      })),
    }
    map.getSource('mines-points')?.setData(ptFc)
  }, [mapReady, minesGeojson, mines])

  // Sync 250m zones & fly to selected mine or district
  useEffect(() => {
    const map = mapRef.current
    if (!mapReady || !map) return
    map.getSource('mine-zones')?.setData(zonesGeojson || { type: 'FeatureCollection', features: [] })
    if (selectedMine) {
      map.flyTo({
        center: [selectedMine.centroid_lon, selectedMine.centroid_lat],
        zoom: 13.6,
        duration: 850,
      })
    } else if (selectedDistrict && odishaBoundary?.districts?.features) {
      const distFeat = odishaBoundary.districts.features.find((f) => f.properties?.id === selectedDistrict)
      const ring = distFeat?.geometry?.coordinates?.[0]
      if (Array.isArray(ring) && ring.length > 0) {
        const lons = ring.map((c) => c[0])
        const lats = ring.map((c) => c[1])
        map.fitBounds(
          [
            [Math.min(...lons), Math.min(...lats)],
            [Math.max(...lons), Math.max(...lats)],
          ],
          { padding: 50, duration: 750 }
        )
      }
    }
  }, [mapReady, zonesGeojson, selectedMine?.id, selectedDistrict])

  // Update active layer color expression
  useEffect(() => {
    const map = mapRef.current
    if (!mapReady || !map || !map.getLayer('zones-fill')) return
    map.setPaintProperty('zones-fill', 'fill-color', getZoneColorExpression(activeLayer))
  }, [mapReady, activeLayer])

  // Manage optional raster PNG overlay on selected mine
  useEffect(() => {
    const map = mapRef.current
    if (!mapReady || !map) return
    if (map.getLayer('mine-raster-layer')) map.removeLayer('mine-raster-layer')
    if (map.getSource('mine-raster-src')) map.removeSource('mine-raster-src')

    if (showRasterOverlay && selectedMine && rasterMeta?.image_url && rasterMeta?.coordinates) {
      map.addSource('mine-raster-src', {
        type: 'image',
        url: rasterMeta.image_url,
        coordinates: rasterMeta.coordinates,
      })
      map.addLayer(
        {
          id: 'mine-raster-layer',
          type: 'raster',
          source: 'mine-raster-src',
          paint: { 'raster-opacity': 0.65 },
        },
        'zones-fill'
      )
    }
  }, [mapReady, showRasterOverlay, selectedMine?.id, rasterMeta])

  const handleResetView = () => {
    onResetStateView()
    mapRef.current?.flyTo({ center: [84.6, 20.3], zoom: 6.4, duration: 750 })
  }

  const activeDistrictObj = districts.find((d) => d.id === selectedDistrict)
  const legend = buildLegend(activeLayer)

  return (
    <div className="relative flex-1 h-full bg-[#070b14] overflow-hidden">
      <div ref={containerRef} className="w-full h-full" />

      {/* Hierarchy Drill-down Breadcrumbs */}
      <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-1.5 bg-[#0b1120]/90 backdrop-blur border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs shadow-lg">
        <button
          onClick={handleResetView}
          className="inline-flex items-center gap-1 font-semibold text-cyan-300 hover:text-cyan-200"
        >
          <Compass className="w-3.5 h-3.5" />
          Odisha
        </button>

        {activeDistrictObj && (
          <>
            <ChevronRight className="w-3 h-3 text-slate-500" />
            <button
              onClick={() => onSelectDistrict(activeDistrictObj.id, true)}
              className="font-medium text-slate-200 hover:text-white"
            >
              {activeDistrictObj.name}
            </button>
          </>
        )}

        {selectedMine && (
          <>
            <ChevronRight className="w-3 h-3 text-slate-500" />
            <span className="font-semibold text-emerald-300">{selectedMine.name}</span>
          </>
        )}

        {selectedZone && (
          <>
            <ChevronRight className="w-3 h-3 text-slate-500" />
            <span className="font-mono text-[11px] text-amber-300">
              {selectedZone.id.split('__').pop()}
            </span>
          </>
        )}

        {(selectedDistrict || selectedMine) && (
          <button
            onClick={handleResetView}
            title="Reset to State View"
            className="ml-1 p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Empty Filter Banner on Map */}
      {mines && mines.length === 0 && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 bg-[#0b1120]/95 border border-amber-500/40 rounded-xl px-4 py-2.5 text-xs text-amber-200 shadow-2xl flex items-center gap-3">
          <span>No mines match the active District / Mineral / Verdict filter combination.</span>
          <button
            onClick={handleResetView}
            className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[11px] shrink-0"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* Dynamic Legend */}
      <div className="absolute bottom-3 left-3 z-10 bg-[#0b1120]/90 backdrop-blur border border-slate-700/80 rounded-lg p-2.5 text-[11px] shadow-lg max-w-[235px]">
        <div className="font-bold text-slate-200 mb-1.5">{legend.title}</div>
        <div className="space-y-1">
          {legend.items.map((it) => (
            <div key={it.label} className="flex items-center gap-2 text-slate-300">
              <span
                className="w-3 h-3 rounded-sm shrink-0 border border-white/20"
                style={{ backgroundColor: it.color }}
              />
              <span className="leading-tight">{it.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

