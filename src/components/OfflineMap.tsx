import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import {
  Crosshair,
  Layers,
  Minus,
  Plus,
  X,
  AlertTriangle,
  Building2,
  MapPin,
} from 'lucide-react';
import {
  OFFLINE_MAP_PACKAGE,
  OFFLINE_VECTOR_LAYERS,
} from '../data/regionBhubaneswar';
import {
  INCIDENT_CATEGORY_META,
  type Facility,
  type IncidentCategory,
  type ResqReport,
} from '../types/resqnet';
import { getDeliveryStatusLabel, getFreshnessState } from '../utils/reportLogic';

maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');

interface OfflineMapProps {
  facilities: Facility[];
  reports: ResqReport[];
  isDark?: boolean;
  pickMode?: boolean;
  pickedCoords?: { lat: number; lng: number } | null;
  onPickCoords?: (lat: number, lng: number) => void;
  onSelectFacilityForReport?: (facility: Facility) => void;
  onInspectReport?: (report: ResqReport) => void;
  compactHeight?: boolean;
}

type MapFilter = 'ALL' | 'CRITICAL' | 'FACILITIES' | 'UNVERIFIED';

const FACILITY_SHORT: Record<Facility['category'], { code: string; bg: string }> = {
  HOSPITAL: { code: 'H', bg: '#DC2626' },
  WAREHOUSE: { code: 'W', bg: '#D97706' },
  RELIEF_SHELTER: { code: 'S', bg: '#059669' },
  POLICE_STATION: { code: 'P', bg: '#1D4ED8' },
  FIRE_STATION: { code: 'F', bg: '#EA580C' },
  CONTROL_CENTRE: { code: 'C', bg: '#0F172A' },
};

const SEVERITY_COLOR: Record<ResqReport['severity'], string> = {
  CRITICAL: '#DC2626',
  HIGH: '#EA580C',
  MEDIUM: '#D97706',
  LOW: '#2563EB',
};

export const OfflineMap: React.FC<OfflineMapProps> = ({
  facilities,
  reports,
  isDark = false,
  pickMode = false,
  pickedCoords = null,
  onPickCoords,
  onSelectFacilityForReport,
  onInspectReport,
  compactHeight = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const pickMarkerRef = useRef<maplibregl.Marker | null>(null);

  const [mapFailedWebGL, setMapFailedWebGL] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [filter, setFilter] = useState<MapFilter>('ALL');
  const [showLegend, setShowLegend] = useState(false);
  const [selectedFacility, setSelectedFacility] = useState<Facility | null>(null);
  const [selectedReport, setSelectedReport] = useState<ResqReport | null>(null);
  const [zoomLevel, setZoomLevel] = useState(OFFLINE_MAP_PACKAGE.center.zoom);

  const filteredReports = useMemo(() => {
    if (filter === 'FACILITIES') return [];
    if (filter === 'CRITICAL') {
      return reports.filter((r) => r.severity === 'CRITICAL' || r.severity === 'HIGH');
    }
    if (filter === 'UNVERIFIED') {
      return reports.filter(
        (r) => r.verification_status === 'UNREVIEWED' || r.verification_status === 'CONFLICTING'
      );
    }
    return reports;
  }, [reports, filter]);

  const visibleFacilities = useMemo(() => {
    if (filter === 'CRITICAL' || filter === 'UNVERIFIED') return facilities.slice(0, 4);
    return facilities;
  }, [facilities, filter]);

  // Initialize MapLibre GL with 100% local GeoJSON offline style (zero external tile requests)
  useEffect(() => {
    if (!containerRef.current) return;

    const bgColor = isDark ? '#0B1220' : '#EEF2F6';
    const sectorFill = isDark ? '#131F33' : '#E2E8F0';
    const floodFill = isDark ? 'rgba(14, 116, 144, 0.28)' : 'rgba(56, 189, 248, 0.22)';
    const waterColor = isDark ? '#0369A1' : '#38BDF8';
    const primaryRoad = isDark ? '#475569' : '#94A3B8';
    const secondaryRoad = isDark ? '#334155' : '#CBD5E1';

    let map: maplibregl.Map | null = null;
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        center: [OFFLINE_MAP_PACKAGE.center.lng, OFFLINE_MAP_PACKAGE.center.lat],
        zoom: OFFLINE_MAP_PACKAGE.center.zoom,
        minZoom: 11.5,
        maxZoom: 17,
        maxBounds: [
          [OFFLINE_MAP_PACKAGE.bounds.minLng - 0.02, OFFLINE_MAP_PACKAGE.bounds.minLat - 0.02],
          [OFFLINE_MAP_PACKAGE.bounds.maxLng + 0.02, OFFLINE_MAP_PACKAGE.bounds.maxLat + 0.02],
        ],
        attributionControl: false,
        style: {
          version: 8,
          name: 'RESQNET Offline Bhubaneswar Vector',
          sources: {
            sectors: { type: 'geojson', data: OFFLINE_VECTOR_LAYERS.sectors },
            floodZones: { type: 'geojson', data: OFFLINE_VECTOR_LAYERS.floodZones },
            waterways: { type: 'geojson', data: OFFLINE_VECTOR_LAYERS.waterways },
            roads: { type: 'geojson', data: OFFLINE_VECTOR_LAYERS.roads },
          },
          layers: [
            {
              id: 'background',
              type: 'background',
              paint: { 'background-color': bgColor },
            },
            {
              id: 'sectors-fill',
              type: 'fill',
              source: 'sectors',
              paint: { 'fill-color': sectorFill, 'fill-opacity': 0.55 },
            },
            {
              id: 'flood-zones-fill',
              type: 'fill',
              source: 'floodZones',
              paint: { 'fill-color': floodFill },
            },
            {
              id: 'flood-zones-outline',
              type: 'line',
              source: 'floodZones',
              paint: {
                'line-color': '#0284C7',
                'line-width': 1.2,
                'line-dasharray': [3, 2],
              },
            },
            {
              id: 'waterways-line',
              type: 'line',
              source: 'waterways',
              paint: { 'line-color': waterColor, 'line-width': 5, 'line-opacity': 0.75 },
            },
            {
              id: 'roads-local',
              type: 'line',
              source: 'roads',
              filter: ['==', ['get', 'class'], 'local'],
              paint: { 'line-color': secondaryRoad, 'line-width': 2.5 },
            },
            {
              id: 'roads-secondary',
              type: 'line',
              source: 'roads',
              filter: ['==', ['get', 'class'], 'secondary'],
              paint: { 'line-color': secondaryRoad, 'line-width': 4 },
            },
            {
              id: 'roads-primary',
              type: 'line',
              source: 'roads',
              filter: ['==', ['get', 'class'], 'primary'],
              paint: { 'line-color': primaryRoad, 'line-width': 6 },
            },
          ],
        },
      });

      map.on('load', () => {
        setMapReady(true);
      });
      map.on('zoomend', () => {
        if (map) setZoomLevel(Number(map.getZoom().toFixed(1)));
      });
      map.on('error', () => {
        // Only fallback if map failed before loading
        if (!map?.loaded()) {
          setMapFailedWebGL(true);
        }
      });

      mapRef.current = map;
    } catch {
      setMapFailedWebGL(true);
    }

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      pickMarkerRef.current?.remove();
      pickMarkerRef.current = null;
      map?.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, [isDark]);

  // Handle click-to-pick coordinates in pickMode
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !pickMode || !onPickCoords) return;

    const handleClick = (e: maplibregl.MapMouseEvent) => {
      onPickCoords(Number(e.lngLat.lat.toFixed(5)), Number(e.lngLat.lng.toFixed(5)));
    };
    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [pickMode, onPickCoords]);

  // Sync markers on MapLibre map
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || mapFailedWebGL) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const facilityIdsWithIncidents = new Set(
      filteredReports.map((r) => r.facility_id).filter(Boolean)
    );

    for (const fac of visibleFacilities) {
      const style = FACILITY_SHORT[fac.category];
      const el = document.createElement('button');
      el.type = 'button';
      el.setAttribute('aria-label', `Facility: ${fac.name}`);
      el.className =
        'flex h-8 w-8 items-center justify-center rounded-lg border-2 border-white text-xs font-bold text-white shadow-md transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-slate-900';
      el.style.backgroundColor = style.bg;
      el.textContent = style.code;
      el.onclick = (e) => {
        e.stopPropagation();
        setSelectedReport(null);
        setSelectedFacility(fac);
      };

      const hasIncident = facilityIdsWithIncidents.has(fac.facility_id);
      const marker = new maplibregl.Marker({
        element: el,
        offset: hasIncident ? [-12, 6] : [0, 0],
      })
        .setLngLat([fac.longitude, fac.latitude])
        .addTo(map);
      markersRef.current.push(marker);
    }

    for (const rep of filteredReports) {
      const meta = INCIDENT_CATEGORY_META[rep.incident_type];
      const el = document.createElement('button');
      el.type = 'button';
      el.setAttribute('aria-label', `Incident ${rep.report_id}: ${rep.title}`);
      const isUnverified = rep.verification_status === 'UNREVIEWED' || rep.verification_status === 'CONFLICTING';
      el.className = `flex h-8 min-w-[32px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold text-white shadow-md transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-slate-900 ${
        isUnverified ? 'border-2 border-dashed border-white' : 'border-2 border-white'
      }`;
      el.style.backgroundColor = SEVERITY_COLOR[rep.severity];
      el.textContent = meta.code;
      el.onclick = (e) => {
        e.stopPropagation();
        setSelectedFacility(null);
        setSelectedReport(rep);
      };

      const marker = new maplibregl.Marker({
        element: el,
        offset: rep.facility_id ? [16, -10] : [0, 0],
      })
        .setLngLat([rep.longitude, rep.latitude])
        .addTo(map);
      markersRef.current.push(marker);
    }
  }, [visibleFacilities, filteredReports, mapReady, mapFailedWebGL]);

  // Picked coordinate marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || mapFailedWebGL) return;
    pickMarkerRef.current?.remove();
    pickMarkerRef.current = null;
    if (pickedCoords) {
      const el = document.createElement('div');
      el.className =
        'h-6 w-6 rounded-full border-4 border-slate-900 bg-orange-500 shadow-lg ring-4 ring-orange-500/30';
      pickMarkerRef.current = new maplibregl.Marker({ element: el })
        .setLngLat([pickedCoords.lng, pickedCoords.lat])
        .addTo(map);
    }
  }, [pickedCoords, mapReady, mapFailedWebGL]);

  const handleZoomIn = () => {
    mapRef.current?.zoomIn({ duration: 180 });
  };
  const handleZoomOut = () => {
    mapRef.current?.zoomOut({ duration: 180 });
  };
  const handleRecenter = () => {
    mapRef.current?.flyTo({
      center: [OFFLINE_MAP_PACKAGE.center.lng, OFFLINE_MAP_PACKAGE.center.lat],
      zoom: OFFLINE_MAP_PACKAGE.center.zoom,
      duration: 280,
    });
  };

  // Fallback SVG projection helper in case WebGL is disabled
  const projectToSvg = (lat: number, lng: number) => {
    const { minLat, maxLat, minLng, maxLng } = OFFLINE_MAP_PACKAGE.bounds;
    const x = ((lng - minLng) / (maxLng - minLng)) * 800;
    const y = (1 - (lat - minLat) / (maxLat - minLat)) * 520;
    return { x: Math.max(16, Math.min(784, x)), y: Math.max(16, Math.min(504, y)) };
  };

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900 ${
        compactHeight ? 'h-[300px] sm:h-[360px]' : 'h-[calc(100dvh-260px)] min-h-[360px] lg:h-[600px]'
      }`}
      data-testid="offline-map-surface"
    >
      {/* Top Filter & Package Info Bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-2 p-2.5 sm:p-3">
        <div className="pointer-events-auto flex items-center gap-0.5 rounded-xl border border-slate-200 bg-white/95 p-1 shadow-sm backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95">
          {(
            [
              { id: 'ALL', label: 'All' },
              { id: 'CRITICAL', label: 'Critical' },
              { id: 'UNVERIFIED', label: 'Unverified' },
              { id: 'FACILITIES', label: 'Facilities' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`min-h-[34px] rounded-lg px-2 text-[11px] font-medium transition-colors sm:min-h-[36px] sm:px-2.5 sm:text-xs whitespace-nowrap shrink-0 ${
                filter === item.id
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLegend((v) => !v)}
            aria-expanded={showLegend}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white/95 px-2.5 text-xs font-medium text-slate-800 shadow-sm backdrop-blur-md hover:bg-slate-50 sm:px-3 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-200 whitespace-nowrap shrink-0"
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Legend</span>
          </button>
        </div>
      </div>

      {/* Pick Mode Banner */}
      {pickMode && (
        <div className="pointer-events-none absolute inset-x-0 top-14 z-10 flex justify-center px-3">
          <div className="rounded-lg border border-orange-300 bg-orange-50/95 px-3 py-1.5 text-xs font-medium text-orange-900 shadow-sm backdrop-blur-sm dark:border-orange-800 dark:bg-orange-950/95 dark:text-orange-100">
            Tap anywhere on the offline map to set report coordinates
          </div>
        </div>
      )}

      {/* MapLibre WebGL Container OR Graceful Vector SVG Fallback */}
      {!mapFailedWebGL ? (
        <div ref={containerRef} className="h-full w-full" />
      ) : (
        <div
          className="relative h-full w-full cursor-crosshair bg-slate-100 dark:bg-slate-950"
          onClick={(e) => {
            if (!pickMode || !onPickCoords) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = (e.clientX - rect.left) / rect.width;
            const relY = (e.clientY - rect.top) / rect.height;
            const { minLat, maxLat, minLng, maxLng } = OFFLINE_MAP_PACKAGE.bounds;
            const lat = maxLat - relY * (maxLat - minLat);
            const lng = minLng + relX * (maxLng - minLng);
            onPickCoords(Number(lat.toFixed(5)), Number(lng.toFixed(5)));
          }}
        >
          <svg viewBox="0 0 800 520" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
            <rect width="800" height="520" fill={isDark ? '#0B1220' : '#EEF2F6'} />
            {OFFLINE_VECTOR_LAYERS.floodZones.features.map((f, idx) => (
              <polygon
                key={idx}
                points={f.geometry.coordinates[0]
                  .map(([lng, lat]) => {
                    const p = projectToSvg(lat, lng);
                    return `${p.x},${p.y}`;
                  })
                  .join(' ')}
                fill="rgba(56, 189, 248, 0.2)"
                stroke="#0284C7"
                strokeDasharray="4 3"
              />
            ))}
            {OFFLINE_VECTOR_LAYERS.waterways.features.map((f, idx) => (
              <polyline
                key={idx}
                fill="none"
                stroke="#38BDF8"
                strokeWidth="6"
                points={f.geometry.coordinates
                  .map(([lng, lat]) => {
                    const p = projectToSvg(lat, lng);
                    return `${p.x},${p.y}`;
                  })
                  .join(' ')}
              />
            ))}
            {OFFLINE_VECTOR_LAYERS.roads.features.map((f, idx) => (
              <polyline
                key={idx}
                fill="none"
                stroke={f.properties.class === 'primary' ? '#64748B' : '#CBD5E1'}
                strokeWidth={f.properties.class === 'primary' ? 5 : 3}
                points={f.geometry.coordinates
                  .map(([lng, lat]) => {
                    const p = projectToSvg(lat, lng);
                    return `${p.x},${p.y}`;
                  })
                  .join(' ')}
              />
            ))}
          </svg>
          {visibleFacilities.map((fac) => {
            const p = projectToSvg(fac.latitude, fac.longitude);
            const style = FACILITY_SHORT[fac.category];
            return (
              <button
                key={fac.facility_id}
                type="button"
                aria-label={`Facility: ${fac.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedReport(null);
                  setSelectedFacility(fac);
                }}
                style={{
                  left: `${(p.x / 800) * 100}%`,
                  top: `${(p.y / 520) * 100}%`,
                  backgroundColor: style.bg,
                }}
                className="absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-lg border-2 border-white text-xs font-bold text-white shadow"
              >
                {style.code}
              </button>
            );
          })}
          {filteredReports.map((rep) => {
            const p = projectToSvg(rep.latitude, rep.longitude);
            return (
              <button
                key={rep.report_id}
                type="button"
                aria-label={`Incident ${rep.report_id}: ${rep.title}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedFacility(null);
                  setSelectedReport(rep);
                }}
                style={{
                  left: `${(p.x / 800) * 100}%`,
                  top: `${(p.y / 520) * 100}%`,
                  backgroundColor: SEVERITY_COLOR[rep.severity],
                }}
                className="absolute flex h-8 min-w-[32px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white px-1.5 text-[11px] font-bold text-white shadow"
              >
                {INCIDENT_CATEGORY_META[rep.incident_type].code}
              </button>
            );
          })}
        </div>
      )}

      {/* Zoom & Recenter Controls */}
      <div className="absolute bottom-11 right-3 z-10 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={handleZoomIn}
          aria-label="Zoom in map"
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white/95 text-slate-800 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          aria-label="Zoom out map"
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white/95 text-slate-800 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={handleRecenter}
          aria-label="Recenter regional map"
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white/95 text-slate-800 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100"
        >
          <Crosshair className="h-4 w-4" />
        </button>
      </div>

      {/* Offline Attribution & Package Version Strip */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-center justify-between gap-2 bg-white/90 px-3 py-1.5 text-[11px] text-slate-600 backdrop-blur-sm dark:bg-slate-900/90 dark:text-slate-400">
        <span className="truncate font-mono tabular-nums">
          {OFFLINE_MAP_PACKAGE.regionName} · Pack v{OFFLINE_MAP_PACKAGE.version} · Z{zoomLevel}
        </span>
        <span className="hidden sm:inline truncate">{OFFLINE_MAP_PACKAGE.attribution}</span>
      </div>

      {/* Legend Popover */}
      {showLegend && (
        <div className="absolute right-3 top-14 z-20 w-64 rounded-xl border border-slate-200 bg-white p-3.5 shadow-lg dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h4 className="font-display text-xs font-bold text-slate-900 dark:text-white">
              Map Symbols &amp; Package
            </h4>
            <button
              type="button"
              onClick={() => setShowLegend(false)}
              aria-label="Close legend"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-2.5 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-red-600 text-[10px] font-bold text-white">H</span>
              <span>Hospital / Medical</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-amber-600 text-[10px] font-bold text-white">W</span>
              <span>Supply Warehouse</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-emerald-600 text-[10px] font-bold text-white">S</span>
              <span>Relief Shelter</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-orange-600 text-[10px] font-bold text-white">F</span>
              <span>Fire / Rescue Post</span>
            </div>
            <div className="mt-2 border-t border-slate-200 pt-2 dark:border-slate-800">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Solid outline: Verified incident · Dashed outline: Unreviewed / Conflicting
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Selected Facility Detail Sheet */}
      {selectedFacility && (
        <div
          role="region"
          aria-label="Facility details"
          className="absolute inset-x-3 bottom-10 z-20 rounded-xl border border-slate-200 bg-white p-4 shadow-xl sm:left-3 sm:right-auto sm:w-96 dark:border-slate-700 dark:bg-slate-900"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {selectedFacility.category.replace('_', ' ')} · {selectedFacility.facility_id}
              </p>
              <h4 className="mt-0.5 font-display text-sm font-bold text-slate-900 dark:text-white">
                {selectedFacility.name}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setSelectedFacility(null)}
              aria-label="Close facility details"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
            {selectedFacility.address}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
            <span>
              {selectedFacility.latitude.toFixed(4)}, {selectedFacility.longitude.toFixed(4)}
            </span>
            {selectedFacility.capacity && (
              <>
                <span aria-hidden="true">·</span>
                <span>Cap: {selectedFacility.capacity}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{selectedFacility.public_approved ? 'Public Approved' : 'Internal Ops Only'}</span>
          </div>
          {onSelectFacilityForReport && (
            <button
              type="button"
              onClick={() => {
                onSelectFacilityForReport(selectedFacility);
                setSelectedFacility(null);
              }}
              className="mt-3 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-3 text-xs font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
            >
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Report Status / Shortage for Facility</span>
            </button>
          )}
        </div>
      )}

      {/* Selected Report Detail Sheet */}
      {selectedReport && (
        <div
          role="region"
          aria-label="Incident details"
          className="absolute inset-x-3 bottom-10 z-20 rounded-xl border border-slate-200 bg-white p-4 shadow-xl sm:left-3 sm:right-auto sm:w-96 dark:border-slate-700 dark:bg-slate-900"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {INCIDENT_CATEGORY_META[selectedReport.incident_type].label} ·{' '}
                <span className="font-semibold text-red-600 dark:text-red-400">
                  {selectedReport.severity}
                </span>
              </p>
              <h4 className="mt-0.5 font-display text-sm font-bold text-slate-900 dark:text-white">
                {selectedReport.title}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setSelectedReport(null)}
              aria-label="Close incident details"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-1.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
            {selectedReport.description}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
            <span className="font-mono">{selectedReport.report_id}</span>
            <span aria-hidden="true">·</span>
            <span>{getDeliveryStatusLabel(selectedReport).label}</span>
            <span aria-hidden="true">·</span>
            <span>{getFreshnessState(selectedReport.observed_at).label}</span>
          </div>
          <div className="mt-3 flex gap-2">
            {onInspectReport && (
              <button
                type="button"
                onClick={() => {
                  onInspectReport(selectedReport);
                  setSelectedReport(null);
                }}
                className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
              >
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open Full Record</span>
              </button>
            )}
            {onPickCoords && (
              <button
                type="button"
                onClick={() => {
                  onPickCoords(selectedReport.latitude, selectedReport.longitude);
                  setSelectedReport(null);
                }}
                className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Use Spot</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
