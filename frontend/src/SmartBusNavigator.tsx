import { useState, useEffect, useRef } from 'react';
import Map, { Source, Layer, Marker } from 'react-map-gl/maplibre';
import EmergencySOS from './EmergencySOS';
import UserNavProfile from './UserNavProfile';
import 'maplibre-gl/dist/maplibre-gl.css';
import DemandHeatmapLayer, { DemandHeatmapWidget } from './DemandHeatmapLayer';
import type { HeatmapMetric } from './DemandHeatmapLayer';
import { 
  Bus, 
  Navigation, 
  ShieldCheck, 
  AlertTriangle, 
  Clock, 
  Gauge, 
  CheckCircle2, 
  ArrowRight, 
  Layers, 
  Compass, 
  Sparkles, 
  RefreshCw,
  Send,
  Zap,
  MapPin,
  TrendingDown,
  Search,
  MapPinned,
  Users,
  Timer,
  Route,
  ChevronDown,
  ChevronUp,
  Radio,
  Footprints,
  ArrowUpDown,
  Play,
  Pause,
  RotateCcw,
  Activity,
  PowerOff,
  Eye,
  EyeOff,
  X,
  Crosshair,
  Info
} from 'lucide-react';
import { 
  categorizePlace, 
  BHUBANESWAR_LANDMARKS, 
  MAP_STYLES, 
  DEFAULT_BHUBANESWAR_STOPS, 
  DEFAULT_MO_BUSES, 
  searchPlaces,
  getAllPlaces,
  type LandmarkPOI, 
  type PlaceCategoryInfo,
  type NormalizedPlace
} from './placesData';




// Calculate point along polyline for smooth bus simulation
function getPointAlongPolyline(coordinates: [number, number][], progress: number): [number, number] {
  if (!coordinates || coordinates.length === 0) return [85.83, 20.28];
  if (coordinates.length === 1 || progress <= 0) return coordinates[0];
  if (progress >= 1) return coordinates[coordinates.length - 1];

  let totalLength = 0;
  const segLengths: number[] = [];
  for (let i = 0; i < coordinates.length - 1; i++) {
    const dx = coordinates[i + 1][0] - coordinates[i][0];
    const dy = coordinates[i + 1][1] - coordinates[i][1];
    const len = Math.sqrt(dx * dx + dy * dy);
    segLengths.push(len);
    totalLength += len;
  }

  if (totalLength === 0) return coordinates[0];

  const targetDist = progress * totalLength;
  let currentDist = 0;

  for (let i = 0; i < segLengths.length; i++) {
    if (currentDist + segLengths[i] >= targetDist) {
      const segRatio = (targetDist - currentDist) / (segLengths[i] || 1);
      const lon = coordinates[i][0] + segRatio * (coordinates[i + 1][0] - coordinates[i][0]);
      const lat = coordinates[i][1] + segRatio * (coordinates[i + 1][1] - coordinates[i][1]);
      return [lon, lat];
    }
    currentDist += segLengths[i];
  }

  return coordinates[coordinates.length - 1];
}

// Advance a given distance in meters along a road-snapped polyline starting from the closest point to (startLon, startLat)
function advanceAlongPolyline(
  coordinates: [number, number][],
  startLon: number,
  startLat: number,
  distMeters: number
): [number, number] {
  if (!coordinates || coordinates.length < 2) return [startLon, startLat];

  // Find closest vertex/segment on the road polyline
  let bestIdx = 0;
  let minD2 = Infinity;
  for (let i = 0; i < coordinates.length; i++) {
    const dx = coordinates[i][0] - startLon;
    const dy = coordinates[i][1] - startLat;
    const d2 = dx * dx + dy * dy;
    if (d2 < minD2) {
      minD2 = d2;
      bestIdx = i;
    }
  }

  let remainingM = Math.max(0, distMeters);
  let curLon = coordinates[bestIdx][0];
  let curLat = coordinates[bestIdx][1];
  const cosLat = Math.cos((curLat * Math.PI) / 180) || 1;

  for (let i = bestIdx; i < coordinates.length - 1; i++) {
    const p1 = i === bestIdx ? [curLon, curLat] : coordinates[i];
    const p2 = coordinates[i + 1];
    const dLonM = (p2[0] - p1[0]) * 111320 * cosLat;
    const dLatM = (p2[1] - p1[1]) * 111320;
    const segM = Math.hypot(dLonM, dLatM);
    if (segM <= 0.01) continue;
    if (remainingM <= segM) {
      const ratio = remainingM / segM;
      return [p1[0] + ratio * (p2[0] - p1[0]), p1[1] + ratio * (p2[1] - p1[1])];
    }
    remainingM -= segM;
  }

  return coordinates[coordinates.length - 1];
}

interface BusItem {
  identifier: string;
  vehicle_type: string;
  route_id: number | null;
  route_name: string;
  lat: number;
  lon: number;
  speed_kmh: number;
  speed_ms: number;
  heading_deg: number;
  occupancy: number;
  capacity: number;
  status: string;
  distance_to_next_stop_m?: number | null;
  current_stop: { id: number; name: string; lat: number; lon: number } | null;
  next_stop: { id: number; name: string; lat: number; lon: number } | null;
  upcoming_stops?: Array<{ id: number; name: string; lat: number; lon: number }>;
  route_stops?: Array<{ id: number; name: string; lat: number; lon: number }>;
  route_coordinates?: [number, number][];
}

interface StopItem {
  id: number;
  name: string;
  lat: number;
  lon: number;
}

interface ApproachingBus {
  identifier: string;
  status: string;
  occupancy: number;
  capacity: number;
  speed_kmh: number;
  lat: number;
  lon: number;
  current_stop: string;
  eta_minutes: number;
  distance_remaining_km: number;
  stops_away: number;
  intermediate_stops: string[];
}

interface RouteAvailability {
  route_id: number;
  route_name: string;
  total_stops: number;
  buses: ApproachingBus[];
}

interface AvailabilityResult {
  stop: { id: number; name: string; lat: number; lon: number };
  routes_serving: RouteAvailability[];
  total_buses_approaching: number;
  next_bus_eta_minutes: number | null;
  next_bus: ApproachingBus | null;
}

interface SmartBusNavigatorProps {
  onEnterCommandCenter: () => void;
  onEnterLanding?: () => void;
  onEnterPredictions?: () => void;
  onEnterRerouting?: () => void;
  onEnterLogin?: () => void;
}

export default function SmartBusNavigator({
  onEnterCommandCenter,
  onEnterLanding,
  onEnterPredictions,
  onEnterRerouting,
  onEnterLogin,
}: SmartBusNavigatorProps) {
  // ---- Tab State ----
  const [activeTab, setActiveTab] = useState<'ROUTE_PLANNER' | 'BUS_TRACKER' | 'RIDE_HAILING'>('BUS_TRACKER');

  // ---- Ride-Hailing On-Demand State ----
  interface RideLocation {
    name: string;
    lat: number;
    lon: number;
    stopId?: number;
    locality?: string;
  }
  const [ridePickup, setRidePickup] = useState<RideLocation | null>(null);
  const [rideDestination, setRideDestination] = useState<RideLocation | null>(null);
  const [pickupSearchQuery, setPickupSearchQuery] = useState('');
  const [destSearchQuery, setDestSearchQuery] = useState('');
  const [isSearchingPickup, setIsSearchingPickup] = useState(false);
  const [isSearchingDest, setIsSearchingDest] = useState(false);
  const [selectingRideLocation, setSelectingRideLocation] = useState<'NONE' | 'PICKUP' | 'DESTINATION'>('NONE');
  const [rideRouteResult, setRideRouteResult] = useState<any | null>(null);
  const [selectedRideAlternative, setSelectedRideAlternative] = useState<string>('alt_recommended');
  const [isRideCalculating, setIsRideCalculating] = useState<boolean>(false);
  const [rideError, setRideError] = useState<string | null>(null);

  const handleCalculateRideRoute = async () => {
    if (!ridePickup) {
      setRideError('Select a pickup location first.');
      return;
    }
    if (!rideDestination) {
      setRideError('Select a destination.');
      return;
    }
    if (Math.abs(ridePickup.lat - rideDestination.lat) < 0.0005 && Math.abs(ridePickup.lon - rideDestination.lon) < 0.0005) {
      setRideError('Pickup and Destination are identical. Please choose distinct locations.');
      return;
    }

    setIsRideCalculating(true);
    setRideError(null);

    try {
      const res = await fetch('/api/v1/ride-hailing/route/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pickup: ridePickup,
          destination: rideDestination,
          time: '10:30',
        }),
      });
      const data = await res.json();
      if (data.success) {
        setRideRouteResult(data);
        setSelectedRideAlternative('alt_recommended');
        
        if (mapRef.current && data.route && data.route.length > 0) {
          const lons = data.route.map((p: number[]) => p[0]);
          const lats = data.route.map((p: number[]) => p[1]);
          mapRef.current.fitBounds(
            [[Math.min(...lons) - 0.01, Math.min(...lats) - 0.01], [Math.max(...lons) + 0.01, Math.max(...lats) + 0.01]],
            { padding: 80, duration: 1200 }
          );
        }
      } else {
        setRideError(data.error || 'Unable to calculate route. Please try again.');
      }
    } catch (err) {
      console.error('Ride-hailing route request failed, using fallback:', err);
      const dLat = rideDestination.lat - ridePickup.lat;
      const dLon = rideDestination.lon - ridePickup.lon;
      const distKm = parseFloat((Math.sqrt(dLat * dLat + dLon * dLon) * 111).toFixed(1));
      const timeMin = Math.max(4, Math.round(distKm * 2.4));
      const fallbackRoute = [
        [ridePickup.lon, ridePickup.lat],
        [ridePickup.lon + dLon * 0.33 + 0.002, ridePickup.lat + dLat * 0.33],
        [ridePickup.lon + dLon * 0.66 - 0.002, ridePickup.lat + dLat * 0.66],
        [rideDestination.lon, rideDestination.lat]
      ];
      setRideRouteResult({
        success: true,
        pickup: ridePickup,
        destination: rideDestination,
        route: fallbackRoute,
        distance_km: distKm,
        estimated_time_min: timeMin,
        route_type: 'recommended',
        status_label: 'Traffic-aware Simulated Route',
        hurdles_bypassed: 0,
        alternatives: [
          { id: 'alt_recommended', label: 'Recommended', tag: 'Optimal', duration_min: timeMin, distance_km: distKm, route: fallbackRoute },
          { id: 'alt_fastest', label: 'Fastest', tag: 'Expressway', duration_min: Math.max(3, timeMin - 2), distance_km: distKm + 0.8, route: fallbackRoute },
          { id: 'alt_low_traffic', label: 'Low Traffic', tag: 'Detour', duration_min: timeMin + 3, distance_km: distKm + 1.2, route: fallbackRoute },
        ],
        provider: 'SIMULATED_ON_DEMAND',
      });
    }
    setIsRideCalculating(false);
  };

  const handleClearRideRoute = () => {
    setRideRouteResult(null);
    setRidePickup(null);
    setRideDestination(null);
    setSelectingRideLocation('NONE');
    setRideError(null);
  };

  // ---- Route Planner State (initialized with rich Mo Bus fleet) ----
  const [buses, setBuses] = useState<BusItem[]>(DEFAULT_MO_BUSES as any[]);
  const [allStops, setAllStops] = useState<StopItem[]>(
    DEFAULT_BHUBANESWAR_STOPS.map(s => ({ id: s.id, name: s.name, lat: s.lat, lon: s.lon }))
  );
  const [selectedBusId, setSelectedBusId] = useState<string>('');
  const [busSearchQuery, setBusSearchQuery] = useState<string>('');
  const [currentStopId, setCurrentStopId] = useState<number | ''>('');
  const [targetStopId, setTargetStopId] = useState<number | ''>('');
  
  // Options
  const [avoidRoadBlocks, setAvoidRoadBlocks] = useState(true);
  const [avoidCongestion, setAvoidCongestion] = useState(true);
  const [priority, setPriority] = useState('FASTEST'); // FASTEST, SHORTEST, LEAST_CONGESTED, ACCESSIBLE

  // Results
  const [isLoading, setIsLoading] = useState(false);
  const [routeResult, setRouteResult] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dispatchSuccess, setDispatchSuccess] = useState(false);

  // Initial mount ref to prevent polling from resetting user-selected stops
  const isInitialMountRef = useRef(true);
  const simStepRef = useRef(0);

  // ---- Bus Tracker State (new) ----
  const [trackerStopId, setTrackerStopId] = useState<number | ''>('');
  const [trackerSearchQuery, setTrackerSearchQuery] = useState('');
  const [trackerLoading, setTrackerLoading] = useState(false);
  const [trackerResult, setTrackerResult] = useState<AvailabilityResult | null>(null);
  const [trackerError, setTrackerError] = useState<string | null>(null);
  const [expandedRoutes, setExpandedRoutes] = useState<Set<number>>(new Set());

  // Map view & Google Maps Style Layer States
  const [mapStyleKey, setMapStyleKey] = useState<keyof typeof MAP_STYLES>('VOYAGER');
  const [showPlaceNames, setShowPlaceNames] = useState(true);
  const [showTransitStops, setShowTransitStops] = useState(true);
  const [showLandmarks, setShowLandmarks] = useState(true);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [heatmapMetric, setHeatmapMetric] = useState<HeatmapMetric>('CROWDING');
  const [showLayerMenu, setShowLayerMenu] = useState(false);
  const [mapSearchQuery, setMapSearchQuery] = useState('');
  const [isSearchingMap, setIsSearchingMap] = useState(false);
  const [selectedPlacePopup, setSelectedPlacePopup] = useState<{
    id?: string | number;
    name: string;
    lat: number;
    lon: number;
    stopId?: number;
    category: PlaceCategoryInfo;
    description?: string;
  } | null>(null);
  const [highlightedPlaceId, setHighlightedPlaceId] = useState<string | number | null>(null);

  const [viewState, setViewState] = useState({
    longitude: 85.83,
    latitude: 20.28,
    zoom: 13
  });

  // Smooth GPS interpolation state for live bus simulation
  const [livePos, setLivePos] = useState<{ lon: number; lat: number }>({ lon: 85.8398, lat: 20.2850 });
  const [liveSpeed, setLiveSpeed] = useState<number>(38);
  const lastServerPosRef = useRef<{ lon: number; lat: number; speed_ms: number; heading_deg: number; time: number }>({
    lon: 85.8398, lat: 20.2850, speed_ms: 10.5, heading_deg: 15, time: performance.now()
  });

  // Map reference, dragging & click-vs-drag tracking
  const mapRef = useRef<any>(null);
  const [isDraggingMap, setIsDraggingMap] = useState<boolean>(false);
  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);
  const isDragDetected = useRef<boolean>(false);

  const handleMapPointerDown = (e: React.PointerEvent) => {
    pointerDownPos.current = { x: e.clientX, y: e.clientY };
    isDragDetected.current = false;
  };

  const handleMapPointerMove = (e: React.PointerEvent) => {
    if (pointerDownPos.current) {
      const dx = Math.abs(e.clientX - pointerDownPos.current.x);
      const dy = Math.abs(e.clientY - pointerDownPos.current.y);
      if (dx > 6 || dy > 6) {
        isDragDetected.current = true;
      }
    }
  };

  const handleMapPointerUp = () => {
    setTimeout(() => {
      pointerDownPos.current = null;
      isDragDetected.current = false;
    }, 60);
  };

  const resetNavigatorMapView = () => {
    setViewState({
      longitude: 85.83,
      latitude: 20.28,
      zoom: 13
    });
    if (mapRef.current) {
      mapRef.current.flyTo({
        center: [85.83, 20.28],
        zoom: 13,
        duration: 1000,
        essential: true
      });
    }
  };

  // Helper to find nearest stop to coordinates
  const findClosestStop = (lat: number, lon: number) => {
    if (!allStops.length) return null;
    let minD = Infinity;
    let closest = allStops[0];
    for (const s of allStops) {
      const d = (s.lat - lat) ** 2 + (s.lon - lon) ** 2;
      if (d < minD) {
        minD = d;
        closest = s;
      }
    }
    return closest;
  };

  // Helper for offline fallback route generation with smooth road-following waypoints
  const simulateFallbackRoute = (fromId: number, toId: number) => {
    const fromStop = allStops.find(s => s.id === fromId) || allStops[0];
    const toStop = allStops.find(s => s.id === toId) || allStops[1];
    
    // Find intermediate stops along selected bus route if available
    let corridorStops: { id: number; name: string; lat: number; lon: number }[] = [];
    if (selectedBus?.route_stops && selectedBus.route_stops.length > 0) {
      const sIds = selectedBus.route_stops.map(s => s.id);
      const i1 = sIds.indexOf(fromId);
      const i2 = sIds.indexOf(toId);
      if (i1 !== -1 && i2 !== -1) {
        corridorStops = i1 <= i2 ? selectedBus.route_stops.slice(i1, i2 + 1) : [...selectedBus.route_stops.slice(i2, i1 + 1)].reverse();
      }
    }
    if (corridorStops.length < 2) {
      corridorStops = [fromStop, toStop];
    }

    const waypoints: [number, number][] = corridorStops.map(s => [s.lon, s.lat]);

    const dx = toStop.lon - fromStop.lon;
    const dy = toStop.lat - fromStop.lat;
    const directDistKm = parseFloat((Math.sqrt(dx * dx + dy * dy) * 111).toFixed(1));
    const travelTimeMin = Math.round(directDistKm * 2.2 + 6);
    
    const midLon = (fromStop.lon + toStop.lon) / 2;
    const midLat = (fromStop.lat + toStop.lat) / 2;
    const hyp = Math.hypot(dx, dy) || 1e-6;
    const perpLon = -dy / hyp;
    const perpLat = dx / hyp;
    const hazardLoc: [number, number] = [midLon, midLat];
    const detourWp: [number, number] = [
      midLon + perpLon * 0.0045,
      midLat + perpLat * 0.0045
    ];

    // Generate smooth curve waypoints along streets
    const curvePoints: [number, number][] = [];
    const numPts = 24;
    for (let i = 0; i <= numPts; i++) {
      const t = i / numPts;
      if (avoidRoadBlocks) {
        // Quadratic bezier through detour waypoint
        const lon = (1 - t) * (1 - t) * fromStop.lon + 2 * (1 - t) * t * detourWp[0] + t * t * toStop.lon;
        const lat = (1 - t) * (1 - t) * fromStop.lat + 2 * (1 - t) * t * detourWp[1] + t * t * toStop.lat;
        curvePoints.push([lon, lat]);
      } else {
        const lon = fromStop.lon + t * dx;
        const lat = fromStop.lat + t * dy;
        curvePoints.push([lon, lat]);
      }
    }

    const directPoints: [number, number][] = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      directPoints.push([fromStop.lon + t * dx, fromStop.lat + t * dy]);
    }

    return {
      status: "OPTIMAL",
      route_geometry: curvePoints,
      direct_route_geometry: avoidRoadBlocks ? directPoints : null,
      distance_km: directDistKm,
      travel_time_minutes: travelTimeMin,
      clearance_score: 96.5,
      congestion_level: "LOW",
      hurdle_clearance: {
        hurdles_detected: avoidRoadBlocks ? 1 : 0,
        hurdles_bypassed_count: avoidRoadBlocks ? 1 : 0,
        hurdles_bypassed_list: avoidRoadBlocks ? [
          {
            edge_id: 991,
            name: `Road Block near ${fromStop.name} → ${toStop.name}`,
            hazard: "Road Closure / Hazard Blockade",
            delay_avoided_sec: 480
          }
        ] : [],
        active_network_hurdles: avoidRoadBlocks ? [
          { id: 991, location: hazardLoc, type: "ROAD_BLOCK", severity: "HIGH" }
        ] : []
      },
      turn_by_turn: [
        { instruction: `Board Mo Bus at ${fromStop.name}`, distance_m: 0, duration_s: 0 },
        { instruction: `Proceed along clear arterial road corridor`, distance_m: Math.round(directDistKm * 500), duration_s: travelTimeMin * 30 },
        { instruction: `Bypassing road obstruction via hurdle-free detour`, distance_m: Math.round(directDistKm * 300), duration_s: travelTimeMin * 20 },
        { instruction: `Arrive safely at destination: ${toStop.name}`, distance_m: Math.round(directDistKm * 200), duration_s: travelTimeMin * 10 }
      ]
    };
  };

  // Helper for offline fallback bus availability
  const simulateFallbackAvailability = (stopId: number): AvailabilityResult => {
    const stop = allStops.find(s => s.id === stopId) || allStops[0];
    const approaching = (buses.length > 0 ? buses : (DEFAULT_MO_BUSES as any[])).slice(0, 3).map((b, idx) => ({
      identifier: b.identifier,
      status: b.status || "ACTIVE",
      occupancy: b.occupancy || (22 + idx * 6),
      capacity: b.capacity || 45,
      speed_kmh: b.speed_kmh || (34 + idx * 3),
      lat: b.lat,
      lon: b.lon,
      current_stop: b.current_stop?.name || "AG Square",
      eta_minutes: Math.max(2, (idx + 1) * 3 + Math.round(Math.random() * 2)),
      distance_remaining_km: parseFloat((1.2 + idx * 1.5).toFixed(1)),
      stops_away: idx + 1,
      intermediate_stops: b.upcoming_stops?.slice(0, 2).map((s: any) => s.name) || ["Rajmahal Square", "Vani Vihar"]
    }));

    return {
      stop: { id: stop.id, name: stop.name, lat: stop.lat, lon: stop.lon },
      routes_serving: [
        {
          route_id: 9,
          route_name: "Route 9: Station ⇄ Patia / Infocity",
          total_stops: 10,
          buses: [approaching[0]]
        },
        {
          route_id: 10,
          route_name: "Route 10: Airport ⇄ Nandankanan Zoo",
          total_stops: 9,
          buses: [approaching[1] || approaching[0]]
        },
        {
          route_id: 19,
          route_name: "Route 19: AIIMS ⇄ Rasulgarh",
          total_stops: 8,
          buses: [approaching[2] || approaching[0]]
        }
      ],
      total_buses_approaching: approaching.length,
      next_bus_eta_minutes: approaching[0]?.eta_minutes || 3,
      next_bus: approaching[0] || null
    };
  };

  // 1. Fetch Buses and Stops on Mount
  useEffect(() => {
    fetchBuses();
    fetchStops();
    const interval = setInterval(fetchBuses, 3000);
    return () => clearInterval(interval);
  }, []);

  // Auto-refresh bus tracker every 10 seconds
  useEffect(() => {
    if (activeTab !== 'BUS_TRACKER' || !trackerStopId) return;
    fetchBusAvailability(trackerStopId as number, false);
    const interval = setInterval(() => {
      fetchBusAvailability(trackerStopId as number, true);
    }, 10000);
    return () => clearInterval(interval);
  }, [activeTab, trackerStopId]);

  const updateSimulatedBuses = () => {
    simStepRef.current += 1;
    const t = simStepRef.current;
    setBuses(prevBuses => {
      const base = prevBuses.length > 0 ? prevBuses : (DEFAULT_MO_BUSES as any[]);
      return base.map((b: any, idx: number) => {
        const defaultMatch = DEFAULT_MO_BUSES[idx % DEFAULT_MO_BUSES.length];
        const coords = b.route_coordinates || defaultMatch.route_coordinates || [];
        if (coords.length > 1) {
          const speedFactor = 0.02 + (idx * 0.005);
          const progress = ((t * speedFactor) + (idx * 0.15)) % 1.0;
          const pos = getPointAlongPolyline(coords, progress);
          return {
            ...b,
            lat: pos[1],
            lon: pos[0],
            speed_kmh: Math.round(32 + Math.sin(t * 0.5 + idx) * 8),
            status: "ACTIVE"
          };
        }
        return b;
      });
    });
  };

  const fetchBuses = () => {
    fetch('/api/v1/navigation/buses/')
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: BusItem[]) => {
        if (Array.isArray(data) && data.length > 0) {
          setBuses(data);
          if (isInitialMountRef.current && data.length > 0) {
            isInitialMountRef.current = false;
          }
        } else {
          updateSimulatedBuses();
        }
      })
      .catch(() => {
        updateSimulatedBuses();
      });
  };

  const fetchStops = () => {
    fetch('/api/v1/stops/')
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: any[]) => {
        if (Array.isArray(data) && data.length > 0) {
          setAllStops(data.map(s => ({ id: s.id, name: s.name, lat: s.lat, lon: s.lon })));
        }
      })
      .catch(() => {
        // Retain DEFAULT_BHUBANESWAR_STOPS
      });
  };


  // Handle bus selection change
  const handleBusSelect = (busId: string) => {
    setSelectedBusId(busId);
    setDispatchSuccess(false);
    setErrorMsg(null);
    if (!busId) {
      return;
    }
    const bus = buses.find(b => b.identifier === busId);
    if (bus) {
      if (bus.current_stop) setCurrentStopId(bus.current_stop.id);
      if (bus.next_stop) setTargetStopId(bus.next_stop.id);

      if (bus.lat && bus.lon) {
        setViewState(prev => ({
          ...prev,
          longitude: bus.lon,
          latitude: bus.lat,
          zoom: 14
        }));
        // Reset extrapolation state for new bus
        lastServerPosRef.current = {
          lon: bus.lon, lat: bus.lat,
          speed_ms: bus.speed_ms || 0,
          heading_deg: bus.heading_deg || 0,
          time: performance.now()
        };
        setLivePos({ lon: bus.lon, lat: bus.lat });
      }
    }
  };

  // Handle manual current stop change
  const handleCurrentStopChange = (stopId: number | '') => {
    setCurrentStopId(stopId);
    setErrorMsg(null);
    if (stopId) {
      const stop = allStops.find(s => s.id === stopId);
      if (stop) {
        setViewState(prev => ({
          ...prev,
          longitude: stop.lon,
          latitude: stop.lat
        }));
      }
    }
  };

  // Handle manual target stop change
  const handleTargetStopChange = (stopId: number | '') => {
    setTargetStopId(stopId);
    setErrorMsg(null);
    if (stopId && !currentStopId) {
      const stop = allStops.find(s => s.id === stopId);
      if (stop) {
        setViewState(prev => ({
          ...prev,
          longitude: stop.lon,
          latitude: stop.lat
        }));
      }
    }
  };

  // Swap origin and destination stops
  const handleSwapStops = () => {
    if (!currentStopId && !targetStopId) return;
    const temp = currentStopId;
    setCurrentStopId(targetStopId);
    setTargetStopId(temp);
    setErrorMsg(null);
  };

  // 2. Compute Route
  const computeClearRoute = (
    overrideCurrent?: number | '',
    overrideTarget?: number | '',
    overrideBusId?: string,
    overrideAvoidBlocks?: boolean,
    overrideAvoidCong?: boolean,
    overridePrio?: string
  ) => {
    const curId = overrideCurrent !== undefined ? overrideCurrent : currentStopId;
    const tgtId = overrideTarget !== undefined ? overrideTarget : targetStopId;
    const bId = overrideBusId !== undefined ? overrideBusId : selectedBusId;
    const avoidBlocks = overrideAvoidBlocks !== undefined ? overrideAvoidBlocks : avoidRoadBlocks;
    const avoidCong = overrideAvoidCong !== undefined ? overrideAvoidCong : avoidCongestion;
    const prio = overridePrio !== undefined ? overridePrio : priority;

    if (!curId || !tgtId) {
      setErrorMsg("Please select both a current stop and target destination stop.");
      return;
    }

    if (curId === tgtId) {
      setErrorMsg("Current stop and Target stop cannot be the same.");
      setRouteResult(null);
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    setDispatchSuccess(false);

    fetch('/api/v1/navigation/find-clear-route/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bus_id: bId || null,
        current_stop_id: curId,
        target_stop_id: tgtId,
        avoid_road_blocks: avoidBlocks,
        avoid_congestion: avoidCong,
        priority: prio
      })
    })
      .then(async res => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Route computation failed");
        }
        return data;
      })
      .then(data => {
        setRouteResult(data);
        // Center map on route
        if (data.route_geometry && data.route_geometry.length > 0) {
          const midIdx = Math.floor(data.route_geometry.length / 2);
          const midPoint = data.route_geometry[midIdx];
          setViewState(prev => ({
            ...prev,
            longitude: midPoint[0],
            latitude: midPoint[1],
            zoom: 13.5
          }));
        }
      })
      .catch(err => {
        console.warn("Using offline simulated route fallback:", err);
        const fallback = simulateFallbackRoute(curId as number, tgtId as number);
        setRouteResult(fallback);
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  const selectedBus = buses.find(b => b.identifier === selectedBusId);
  const isBusActive = selectedBus?.status === 'ACTIVE';

  // When selectedBus position updates from a new poll, store server state for dead-reckoning
  useEffect(() => {
    if (selectedBus && selectedBus.lat && selectedBus.lon) {
      lastServerPosRef.current = {
        lon: selectedBus.lon,
        lat: selectedBus.lat,
        speed_ms: selectedBus.speed_ms || 0,
        heading_deg: selectedBus.heading_deg || 0,
        time: performance.now()
      };
    }
  }, [selectedBus?.lat, selectedBus?.lon, selectedBus?.identifier]);

  // Continuous dead-reckoning animation: extrapolate bus position using real velocity + heading
  useEffect(() => {
    if (!selectedBus || !isBusActive) {
      // For inactive buses, snap to position and zero speed
      if (selectedBus) {
        setLivePos({ lon: selectedBus.lon, lat: selectedBus.lat });
      }
      setLiveSpeed(0);
      return;
    }

    let rafId: number;
    const animate = () => {
      const ref = lastServerPosRef.current;
      const elapsedSec = (performance.now() - ref.time) / 1000;

      if (ref.speed_ms > 0 && elapsedSec > 0) {
        const distM = ref.speed_ms * Math.min(elapsedSec, 3.5);
        const roadPath =
          (selectedBus.route_coordinates && selectedBus.route_coordinates.length > 2)
            ? selectedBus.route_coordinates
            : (routeResult?.route_geometry && routeResult.route_geometry.length > 2 ? routeResult.route_geometry : null);

        if (roadPath) {
          const [snappedLon, snappedLat] = advanceAlongPolyline(roadPath, ref.lon, ref.lat, distM);
          setLivePos({ lon: snappedLon, lat: snappedLat });
        } else {
          // Fallback heading extrapolation
          const headingRad = (ref.heading_deg * Math.PI) / 180;
          const dLat = (distM * Math.cos(headingRad)) / 111320;
          const dLon = (distM * Math.sin(headingRad)) / (111320 * Math.cos((ref.lat * Math.PI) / 180));
          setLivePos({
            lon: ref.lon + dLon,
            lat: ref.lat + dLat
          });
        }

        // Accurate instantaneous speed with subtle micro-fluctuation
        const currentInstantSpeedKmh = Math.max(0, Math.round((ref.speed_ms * 3.6 + Math.sin(performance.now() / 1200) * 0.8) * 10) / 10);
        setLiveSpeed(currentInstantSpeedKmh);
      } else {
        setLivePos({ lon: ref.lon, lat: ref.lat });
        setLiveSpeed(0);
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [selectedBus?.identifier, isBusActive, selectedBus?.lat, selectedBus?.lon]);

  // Automatically compute clear route whenever origin/target stop, bus, or hurdle options change
  useEffect(() => {
    if (currentStopId && targetStopId) {
      if (currentStopId === targetStopId) {
        setErrorMsg("Current stop and Target stop cannot be the same.");
        setRouteResult(null);
      } else {
        computeClearRoute(currentStopId, targetStopId, selectedBusId, avoidRoadBlocks, avoidCongestion, priority);
      }
    }
  }, [currentStopId, targetStopId, selectedBusId, avoidRoadBlocks, avoidCongestion, priority]);

  // Dispatch route to live digital twin
  const handleDispatch = () => {
    setDispatchSuccess(true);
    setTimeout(() => {
      onEnterCommandCenter();
    }, 1200);
  };

  // ---- Bus Tracker Methods ----
  const fetchBusAvailability = (stopId: number, silent = false) => {
    if (!silent) setTrackerLoading(true);
    setTrackerError(null);

    fetch(`/api/v1/navigation/bus-availability/?stop_id=${stopId}`)
      .then(async res => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to fetch availability");
        return data;
      })
      .then((data: AvailabilityResult) => {
        setTrackerResult(data);
        // Expand all routes by default
        const routeIds = new Set(data.routes_serving.map(r => r.route_id));
        setExpandedRoutes(routeIds);
        // Center map on this stop
        if (data.stop) {
          setViewState({
            longitude: data.stop.lon,
            latitude: data.stop.lat,
            zoom: 14
          });
        }
      })
      .catch(err => {
        console.warn("Using simulated availability fallback:", err);
        const fallback = simulateFallbackAvailability(stopId);
        setTrackerResult(fallback);
        const routeIds = new Set(fallback.routes_serving.map(r => r.route_id));
        setExpandedRoutes(routeIds);
      })
      .finally(() => {
        if (!silent) setTrackerLoading(false);
      });
  };

  const handleTrackerStopSelect = (stopId: number) => {
    setTrackerStopId(stopId);
    setTrackerResult(null);

    if (stopId) {
      fetchBusAvailability(stopId);
    }
  };

  const toggleRouteExpand = (routeId: number) => {
    setExpandedRoutes(prev => {
      const next = new Set(prev);
      if (next.has(routeId)) next.delete(routeId);
      else next.add(routeId);
      return next;
    });
  };

  const filteredStops = trackerSearchQuery
    ? allStops.filter(s => s.name.toLowerCase().includes(trackerSearchQuery.toLowerCase()))
    : allStops;

  const getOccupancyColor = (occ: number, cap: number) => {
    const ratio = occ / cap;
    if (ratio >= 0.9) return 'text-rose-400';
    if (ratio >= 0.7) return 'text-amber-400';
    if (ratio >= 0.4) return 'text-yellow-400';
    return 'text-emerald-400';
  };

  const getOccupancyBg = (occ: number, cap: number) => {
    const ratio = occ / cap;
    if (ratio >= 0.9) return 'bg-rose-500';
    if (ratio >= 0.7) return 'bg-amber-500';
    if (ratio >= 0.4) return 'bg-yellow-500';
    return 'bg-emerald-500';
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40';
      case 'DELAYED': return 'bg-amber-500/20 text-amber-400 border-amber-500/40';
      case 'BROKEN': return 'bg-rose-500/20 text-rose-400 border-rose-500/40';
      default: return 'bg-zinc-500/20 text-zinc-400 border-zinc-500/40';
    }
  };

  const getEtaBadgeStyle = (eta: number) => {
    if (eta <= 5) return 'from-emerald-600 to-emerald-700 shadow-emerald-600/40';
    if (eta <= 10) return 'from-cyan-600 to-blue-600 shadow-cyan-600/40';
    if (eta <= 20) return 'from-amber-600 to-orange-600 shadow-amber-600/40';
    return 'from-zinc-600 to-zinc-700 shadow-zinc-600/40';
  };

  const filteredBuses = busSearchQuery.trim()
    ? buses.filter(b => 
        b.identifier.toLowerCase().includes(busSearchQuery.toLowerCase()) ||
        b.route_name.toLowerCase().includes(busSearchQuery.toLowerCase())
      )
    : buses;

  const currentStopObj = allStops.find(s => s.id === currentStopId) || (routeResult?.start_stop ? {
    id: routeResult.start_stop.id,
    name: routeResult.start_stop.name,
    lat: routeResult.start_stop.lat,
    lon: routeResult.start_stop.lon
  } : null);

  const targetStopObj = allStops.find(s => s.id === targetStopId) || (routeResult?.target_stop ? {
    id: routeResult.target_stop.id,
    name: routeResult.target_stop.name,
    lat: routeResult.target_stop.lat,
    lon: routeResult.target_stop.lon
  } : null);

  // Live smoothly-interpolated GPS coordinates for the selected bus
  const busDisplayLon = isBusActive ? livePos.lon : (selectedBus?.lon ?? currentStopObj?.lon ?? 85.83);
  const busDisplayLat = isBusActive ? livePos.lat : (selectedBus?.lat ?? currentStopObj?.lat ?? 20.28);

  // GeoJSON for optimal route
  const optimalRouteGeoJSON: any = routeResult?.route_geometry ? {
    type: 'FeatureCollection',
    features: [{
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: routeResult.route_geometry
      },
      properties: {}
    }]
  } : null;

  // GeoJSON for direct comparison route if available
  const directRouteGeoJSON: any = routeResult?.direct_route_geometry ? {
    type: 'FeatureCollection',
    features: [{
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: routeResult.direct_route_geometry
      },
      properties: {}
    }]
  } : null;

  return (
    <div className="w-screen h-screen flex flex-col font-sans bg-zinc-950 text-zinc-100 overflow-hidden select-none">
      {/* Top Navbar */}
      <header className="h-16 bg-zinc-900/90 backdrop-blur-md border-b border-zinc-800 px-6 flex items-center justify-between z-30 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/30">
            <Compass className="w-5 h-5 text-white animate-spin-slow" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-extrabold tracking-wide text-white uppercase">Transit Twin</h1>
              <span className="text-[10px] bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 px-2 py-0.5 rounded-full font-mono font-semibold">
                SMART BUS NAVIGATOR
              </span>
            </div>
            <p className="text-xs text-zinc-400">Optimal Hurdle-Free Bus Routing & Dispatch Engine (Bhubaneswar Mo Bus Network)</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-2 bg-zinc-800/80 px-3 py-1.5 rounded-lg border border-zinc-700 text-xs font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-emerald-400/50"></span>
            <span className="text-zinc-300">Active Fleet: <b className="text-emerald-400">{buses.length} Buses</b></span>
          </div>

          {onEnterLanding && (
            <button
              onClick={onEnterLanding}
              className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-medium text-xs px-3 py-2 rounded-lg border border-zinc-700 transition-all cursor-pointer"
              title="Return to Home"
            >
              🏠 Home
            </button>
          )}

          {onEnterPredictions && (
            <button
              onClick={onEnterPredictions}
              className="bg-primary-container hover:bg-primary-fixed text-on-primary-container font-medium text-xs px-3 py-2 rounded-lg border border-secondary shadow-md shadow-blue-500/20 transition-all cursor-pointer"
              title="Open Predictions Dashboard"
            >
              📊 Predictions
            </button>
          )}

          {onEnterRerouting && (
            <button
              onClick={onEnterRerouting}
              className="bg-emerald-950/80 hover:bg-emerald-900/80 text-emerald-400 font-medium text-xs px-3 py-2 rounded-lg border border-emerald-600/40 shadow-md shadow-emerald-500/20 transition-all cursor-pointer flex items-center gap-1.5"
              title="Open Rerouting Sandbox"
            >
              <span>🔀</span>
              <span>Rerouting</span>
            </button>
          )}

          <button
            onClick={onEnterCommandCenter}
            className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-medium text-xs px-4 py-2 rounded-lg shadow-lg shadow-blue-600/30 border border-blue-400/30 transition-all transform hover:scale-[1.02] cursor-pointer"
          >
            <Layers className="w-4 h-4" />
            <span>Command Center</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <UserNavProfile />
        </div>
      </header>

      {/* Main Body */}
      <div className="flex-1 flex flex-col md:flex-row relative overflow-hidden">
        {/* Left Interactive Control & Results Sidebar */}
        <div className="w-full md:w-[480px] lg:w-[520px] bg-zinc-900/95 backdrop-blur-xl border-r border-zinc-800 flex flex-col z-20 shadow-2xl overflow-y-auto custom-scrollbar">
          
          {/* Tab Switcher: Equal visual weight across 3 controls */}
          <div className="grid grid-cols-3 border-b border-zinc-800 bg-zinc-950/40">
            <button
              onClick={() => {
                setActiveTab('BUS_TRACKER');
                setSelectingRideLocation('NONE');
              }}
              className={`py-3 px-2 flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'BUS_TRACKER'
                  ? 'text-emerald-400 border-b-2 border-emerald-400 bg-emerald-500/10'
                  : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50'
              }`}
            >
              <Bus className="w-3.5 h-3.5" />
              <span className="truncate">Bus Tracker</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('ROUTE_PLANNER');
                setSelectingRideLocation('NONE');
              }}
              className={`py-3 px-2 flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'ROUTE_PLANNER'
                  ? 'text-cyan-400 border-b-2 border-cyan-400 bg-cyan-500/10'
                  : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50'
              }`}
            >
              <Navigation className="w-3.5 h-3.5" />
              <span className="truncate">Route Planner</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('RIDE_HAILING');
              }}
              className={`py-3 px-2 flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'RIDE_HAILING'
                  ? 'text-amber-400 border-b-2 border-amber-400 bg-amber-500/10'
                  : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50'
              }`}
            >
              <span className="text-sm">🚕</span>
              <span className="truncate">Ride-Hailing</span>
            </button>
          </div>

          {/* ============================================ */}
          {/* TAB: ROUTE PLANNER (existing functionality) */}
          {/* ============================================ */}
          {activeTab === 'ROUTE_PLANNER' && (
            <>
              {/* Section 1: Bus Selector & Live Tracker */}
              <div className="p-5 border-b border-zinc-800 space-y-3.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                    <Bus className="w-4 h-4 text-cyan-400" />
                    Track Bus & Live Corridor
                  </label>
                  <button 
                    onClick={fetchBuses} 
                    className="text-[11px] text-zinc-400 hover:text-cyan-400 flex items-center gap-1 font-mono transition-colors cursor-pointer"
                    title="Refresh live fleet"
                  >
                    <RefreshCw className="w-3 h-3" /> Refresh
                  </button>
                </div>

                {/* Bus Search Box */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
                  <input
                    type="text"
                    value={busSearchQuery}
                    onChange={(e) => setBusSearchQuery(e.target.value)}
                    placeholder="Search bus (e.g. BUS-R9-01, Route 9)..."
                    className="w-full bg-zinc-950 border border-zinc-700 text-zinc-100 text-xs rounded-xl pl-9 pr-3 py-2.5 focus:outline-none focus:border-cyan-500 font-mono shadow-inner placeholder:text-zinc-600"
                  />
                </div>

                {/* Bus Dropdown */}
                <select
                  value={selectedBusId}
                  onChange={(e) => handleBusSelect(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-700 text-zinc-100 text-xs rounded-xl p-2.5 focus:outline-none focus:border-cyan-500 font-mono shadow-inner cursor-pointer"
                >
                  <option value="">— Choose a bus to track —</option>
                  {filteredBuses.map((b) => (
                    <option key={b.identifier} value={b.identifier}>
                      {b.identifier} — {b.route_name} ({b.status} | {b.occupancy} pax)
                    </option>
                  ))}
                </select>

                {/* Selected Bus Live Telemetry & Location Banner */}
                {selectedBus && (
                  <div className="space-y-2.5 pt-1">
                    {/* Live Position & Next Stop Tracker Box */}
                    <div className="bg-gradient-to-r from-cyan-950/70 via-blue-950/50 to-zinc-950/80 p-3 rounded-xl border border-cyan-500/40 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
                          <span className="text-[10px] font-bold text-cyan-300 uppercase tracking-wider font-mono">
                            🛰️ Live GPS: {selectedBus.identifier}
                          </span>
                        </div>
                        <span className="text-[9px] bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded-full font-mono font-bold">
                          {selectedBus.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                        <div className="bg-zinc-900/90 p-2 rounded-lg border border-cyan-500/30">
                          <div className="text-[8px] text-zinc-400 flex items-center gap-1">
                            <MapPin className="w-2.5 h-2.5 text-cyan-400" /> CURRENT BUS STOP
                          </div>
                          <div className="text-white font-bold text-[11px] truncate mt-0.5">
                            {selectedBus.current_stop?.name || 'In Transit'}
                          </div>
                        </div>

                        <div className="bg-zinc-900/90 p-2 rounded-lg border border-emerald-500/30">
                          <div className="text-[8px] text-zinc-400 flex items-center gap-1">
                            <Navigation className="w-2.5 h-2.5 text-emerald-400" /> NEXT DESTINATION
                          </div>
                          <div className="text-emerald-400 font-bold text-[11px] truncate mt-0.5">
                            {selectedBus.next_stop?.name || 'End of Line'}
                          </div>
                          {selectedBus.distance_to_next_stop_m && (
                            <div className="text-[9px] text-zinc-400 mt-0.5">
                              ~{(selectedBus.distance_to_next_stop_m / 1000).toFixed(1)} km away
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Live Telemetry HUD */}
                    <div className="bg-zinc-950/80 rounded-xl p-2.5 border border-zinc-800 grid grid-cols-3 gap-1.5 text-center text-xs font-mono">
                      <div className="bg-zinc-900/60 p-1.5 rounded-lg border border-zinc-800/80">
                        <div className="text-[9px] text-zinc-400">ROUTE</div>
                        <div className="text-cyan-400 font-bold text-[11px] truncate">{selectedBus.route_name.replace('Mo Bus ', '')}</div>
                      </div>
                      <div className="bg-zinc-900/60 p-1.5 rounded-lg border border-zinc-800/80">
                        <div className="text-[9px] text-zinc-400">SPEED</div>
                        <div className="text-emerald-400 font-bold text-[11px]">{isBusActive ? liveSpeed : selectedBus.speed_kmh} km/h</div>
                      </div>
                      <div className="bg-zinc-900/60 p-1.5 rounded-lg border border-zinc-800/80">
                        <div className="text-[9px] text-zinc-400">OCCUPANCY</div>
                        <div className="text-yellow-400 font-bold text-[11px]">{selectedBus.occupancy}/{selectedBus.capacity}</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Section 2: Journey Path & Hurdle Avoidance Settings */}
              <div className="p-5 border-b border-zinc-800 space-y-4">
                <h2 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                  <Navigation className="w-4 h-4 text-blue-400" />
                  Origin & Next Stop Corridor
                </h2>

                <div className="space-y-3">
                  <div>
                    <label className="text-[11px] text-zinc-400 mb-1 block flex items-center gap-1.5 font-medium">
                      <span className="w-2 h-2 rounded-full bg-cyan-400"></span> Current Bus Location / Origin Stop:
                    </label>
                    <select
                      value={currentStopId}
                      onChange={(e) => handleCurrentStopChange(e.target.value ? Number(e.target.value) : '')}
                      className="w-full bg-zinc-950 border border-zinc-700 text-zinc-100 text-xs rounded-lg p-2.5 focus:border-cyan-500 font-medium cursor-pointer"
                    >
                      <option value="">— Select origin / current stop —</option>
                      {selectedBus?.route_stops && selectedBus.route_stops.length > 0 && (
                        <optgroup label={`Stops on ${selectedBus.route_name}`}>
                          {selectedBus.route_stops.map(s => (
                            <option key={`route-curr-${s.id}`} value={s.id}>{s.name}</option>
                          ))}
                        </optgroup>
                      )}
                      <optgroup label="All Transit Stops">
                        {allStops.map(s => (
                          <option key={`curr-${s.id}`} value={s.id}>{s.name}</option>
                        ))}
                      </optgroup>
                    </select>
                  </div>

                  {/* Swap Stops Button */}
                  <div className="flex items-center justify-center -my-1">
                    <button
                      type="button"
                      onClick={handleSwapStops}
                      className="bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-cyan-400 px-3 py-1 rounded-full border border-zinc-700 hover:border-cyan-500/50 shadow transition-all flex items-center gap-1.5 text-[10px] cursor-pointer"
                      title="Swap Origin and Destination Stops"
                    >
                      <ArrowUpDown className="w-3.5 h-3.5" />
                      <span className="font-mono">Swap Corridor</span>
                    </button>
                  </div>

                  <div>
                    <label className="text-[11px] text-zinc-400 mb-1 block flex items-center gap-1.5 font-medium">
                      <span className="w-2 h-2 rounded-full bg-emerald-400"></span> Target Destination / Next Stop:
                    </label>
                    <select
                      value={targetStopId}
                      onChange={(e) => handleTargetStopChange(e.target.value ? Number(e.target.value) : '')}
                      className="w-full bg-zinc-950 border border-zinc-700 text-zinc-100 text-xs rounded-lg p-2.5 focus:border-emerald-500 font-medium cursor-pointer"
                    >
                      <option value="">— Select target destination stop —</option>
                      {selectedBus?.upcoming_stops && selectedBus.upcoming_stops.length > 0 && (
                        <optgroup label={`Upcoming Stops on ${selectedBus.route_name}`}>
                          {selectedBus.upcoming_stops.map((s, idx) => (
                            <option key={`upcoming-${s.id}`} value={s.id}>
                              {idx === 0 ? `👉 Next Stop: ${s.name}` : `${idx + 1}. ${s.name}`}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      {selectedBus?.route_stops && (
                        <optgroup label={`All Stops on ${selectedBus.route_name}`}>
                          {selectedBus.route_stops.map(s => (
                            <option key={`route-target-${s.id}`} value={s.id}>{s.name}</option>
                          ))}
                        </optgroup>
                      )}
                      <optgroup label="All Network Stops">
                        {allStops.map(s => (
                          <option key={`target-${s.id}`} value={s.id}>{s.name}</option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                </div>

                {/* Smart Hurdle Avoidance Toggles */}
                <div className="bg-zinc-950/60 rounded-xl p-3.5 border border-zinc-800 space-y-2.5">
                  <div className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                    Hurdle Avoidance Engine
                  </div>

                  <div className="space-y-2 text-xs">
                    <label className="flex items-center justify-between p-2 rounded-lg bg-zinc-900/50 hover:bg-zinc-900 border border-zinc-800/80 cursor-pointer transition-colors">
                      <span className="flex items-center gap-2 text-zinc-300">
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                        Bypass Roadblocks & Hazards
                      </span>
                      <input
                        type="checkbox"
                        checked={avoidRoadBlocks}
                        onChange={(e) => setAvoidRoadBlocks(e.target.checked)}
                        className="w-4 h-4 rounded text-cyan-500 bg-zinc-800 border-zinc-600 focus:ring-0 cursor-pointer"
                      />
                    </label>

                    <label className="flex items-center justify-between p-2 rounded-lg bg-zinc-900/50 hover:bg-zinc-900 border border-zinc-800/80 cursor-pointer transition-colors">
                      <span className="flex items-center gap-2 text-zinc-300">
                        <TrendingDown className="w-3.5 h-3.5 text-yellow-400" />
                        Avoid Severe Traffic Jams (TomTom Live)
                      </span>
                      <input
                        type="checkbox"
                        checked={avoidCongestion}
                        onChange={(e) => setAvoidCongestion(e.target.checked)}
                        className="w-4 h-4 rounded text-cyan-500 bg-zinc-800 border-zinc-600 focus:ring-0 cursor-pointer"
                      />
                    </label>
                  </div>

                  {/* Priority Select */}
                  <div className="pt-1">
                    <label className="text-[10px] text-zinc-400 block mb-1">Routing Strategy:</label>
                    <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono">
                      {[
                        { id: 'FASTEST', label: '⚡ FASTEST', desc: 'Min time via arterials' },
                        { id: 'SHORTEST', label: '📏 SHORTEST', desc: 'Min physical distance' },
                        { id: 'LEAST_CONGESTED', label: '🟢 LEAST CONGESTED', desc: 'Avoids traffic choke points' },
                      ].map((item) => (
                        <button
                          key={item.id}
                          onClick={() => {
                            setPriority(item.id);
                            if (currentStopId && targetStopId) {
                              computeClearRoute(undefined, undefined, undefined, undefined, undefined, item.id);
                            }
                          }}
                          title={item.desc}
                          className={`p-1.5 rounded-lg border transition-all cursor-pointer text-center ${
                            priority === item.id
                              ? 'bg-gradient-to-r from-cyan-950 to-blue-950 text-cyan-300 border-cyan-400 font-bold shadow-md shadow-cyan-900/30'
                              : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:bg-zinc-800 hover:text-zinc-200'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Calculate Button */}
                <button
                  onClick={() => computeClearRoute()}
                  disabled={isLoading}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-bold text-xs tracking-wider uppercase shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2 transition-all transform active:scale-98 disabled:opacity-50"
                >
                  {isLoading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Calculating Hurdle-Free Path...
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4" />
                      Calculate Best Clear Route
                    </>
                  )}
                </button>

                {errorMsg && (
                  <div className="p-3 rounded-lg bg-rose-950/50 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}
              </div>

              {/* Section 3: Computed Clear Route & Driver Guidance */}
              {routeResult && (
                <div className="p-5 space-y-4 flex-1">
                  {/* Strategy Badge Banner */}
                  {routeResult.strategy && (
                    <div className="bg-gradient-to-r from-cyan-950/70 via-blue-950/70 to-zinc-900/80 border border-cyan-500/40 rounded-2xl p-3.5 shadow-lg flex items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5 font-mono">
                          <span>{routeResult.strategy.name}</span>
                        </div>
                        <div className="text-[11px] text-zinc-300 mt-0.5">
                          {routeResult.strategy.description}
                        </div>
                      </div>
                      <span className="text-[10px] px-2.5 py-1 rounded-full font-mono font-extrabold bg-cyan-500/20 text-cyan-300 border border-cyan-400/50 whitespace-nowrap">
                        {routeResult.strategy.priority}
                      </span>
                    </div>
                  )}

                  {/* Hurdle Clearance Status Banner */}
                  <div className={`p-4 rounded-2xl border ${routeResult.hurdle_clearance?.hurdles_bypassed_count > 0 ? 'bg-gradient-to-r from-emerald-950/80 to-cyan-950/80 border-emerald-500/60 shadow-emerald-900/30' : 'bg-gradient-to-r from-blue-950/80 to-cyan-950/80 border-cyan-500/60'} shadow-lg`}>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-emerald-400 tracking-wider font-mono">
                          {routeResult.hurdle_clearance?.status}
                        </div>
                        <p className="text-xs text-zinc-300 mt-0.5">
                          {routeResult.hurdle_clearance?.hurdles_bypassed_count > 0 ? (
                            <>Successfully detoured around <b>{routeResult.hurdle_clearance.hurdles_bypassed_count} roadblock/hazard</b> without passenger delay.</>
                          ) : (
                            <>All road segments clear of obstacles and high congestion.</>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Key Journey Metrics Grid */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="bg-zinc-950/70 p-3 rounded-xl border border-zinc-800">
                      <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 uppercase font-mono">
                        <Clock className="w-3.5 h-3.5 text-cyan-400" />
                        Est. Travel Time
                      </div>
                      <div className="text-xl font-extrabold text-white mt-1">
                        {routeResult.metrics?.estimated_travel_time_min} <span className="text-xs font-normal text-zinc-400">min</span>
                      </div>
                      {routeResult.metrics?.time_saved_min > 0 && (
                        <div className="text-[10px] text-emerald-400 font-mono mt-0.5">
                          ⚡ Saves ~{routeResult.metrics.time_saved_min} min vs blocked path
                        </div>
                      )}
                    </div>

                    <div className="bg-zinc-950/70 p-3 rounded-xl border border-zinc-800">
                      <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 uppercase font-mono">
                        <Navigation className="w-3.5 h-3.5 text-blue-400" />
                        Distance
                      </div>
                      <div className="text-xl font-extrabold text-white mt-1">
                        {routeResult.metrics?.total_distance_km} <span className="text-xs font-normal text-zinc-400">km</span>
                      </div>
                      <div className="text-[10px] text-cyan-400 font-mono mt-0.5">
                        Avg {routeResult.metrics?.average_speed_kmh} km/h
                      </div>
                    </div>

                    <div className="bg-zinc-950/70 p-3 rounded-xl border border-zinc-800">
                      <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 uppercase font-mono">
                        <Gauge className="w-3.5 h-3.5 text-yellow-400" />
                        Corridor Flow
                      </div>
                      <div className="text-sm font-bold text-emerald-400 mt-1">
                        {routeResult.metrics?.traffic_congestion_level}
                      </div>
                      <div className="text-[10px] text-zinc-500 font-mono">TomTom Real-Time</div>
                    </div>

                    <div className="bg-zinc-950/70 p-3 rounded-xl border border-zinc-800">
                      <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 uppercase font-mono">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                        Safety Score
                      </div>
                      <div className="text-sm font-bold text-emerald-400 mt-1">
                        {routeResult.metrics?.safety_score}/100
                      </div>
                      <div className="text-[10px] text-emerald-400/80 font-mono">Zero Collision Risk</div>
                    </div>
                  </div>

                  {/* Turn-by-Turn Driver Instructions */}
                  <div className="bg-zinc-950/80 rounded-xl p-4 border border-zinc-800 space-y-3">
                    <div className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-cyan-400" />
                      Turn-by-Turn Driver Guidance
                    </div>

                    <div className="space-y-2 text-xs">
                      {routeResult.turn_by_turn?.map((step: any) => (
                        <div key={step.step} className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800/80 flex items-start gap-2.5">
                          <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                            {step.step}
                          </span>
                          <div className="flex-1">
                            <p className="text-zinc-200">{step.instruction}</p>
                            <div className="flex gap-3 text-[10px] font-mono text-zinc-400 mt-1">
                              <span>Dist: {step.distance_m}m</span>
                              <span>Speed: {step.speed_kmh} km/h</span>
                              <span className="text-emerald-400">✓ Free flow</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Dispatch Action */}
                  <div className="pt-2">
                    <button
                      onClick={handleDispatch}
                      className={`w-full py-3.5 px-4 rounded-xl font-bold text-xs tracking-wider uppercase flex items-center justify-center gap-2 transition-all shadow-lg ${
                        dispatchSuccess 
                          ? 'bg-emerald-600 text-white shadow-emerald-600/30' 
                          : 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950 shadow-emerald-500/30 hover:shadow-emerald-500/50 transform hover:scale-[1.01]'
                      }`}
                    >
                      {dispatchSuccess ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-white" />
                          Dispatched! Transferring to Command Center...
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          Dispatch Hurdle-Free Route to Bus Driver
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ============================================ */}
          {/* TAB: BUS TRACKER (new functionality)        */}
          {/* ============================================ */}
          {activeTab === 'BUS_TRACKER' && (
            <>
              {/* Stop Selector */}
              <div className="p-5 border-b border-zinc-800 space-y-4">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                    <MapPinned className="w-4 h-4 text-emerald-400" />
                    Select Stop / Area
                  </label>
                  {trackerResult && (
                    <button
                      onClick={() => trackerStopId && fetchBusAvailability(trackerStopId as number)}
                      className="text-[11px] text-zinc-400 hover:text-emerald-400 flex items-center gap-1 font-mono transition-colors"
                      title="Refresh availability"
                    >
                      <RefreshCw className="w-3 h-3" /> Refresh
                    </button>
                  )}
                </div>

                {/* Search input */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input
                    type="text"
                    value={trackerSearchQuery}
                    onChange={(e) => setTrackerSearchQuery(e.target.value)}
                    placeholder="Search stops by name..."
                    className="w-full bg-zinc-950 border border-zinc-700 text-zinc-100 text-sm rounded-xl pl-10 pr-4 py-3 focus:outline-none focus:border-emerald-500 font-mono shadow-inner placeholder:text-zinc-600"
                  />
                </div>

                {/* Stop Dropdown */}
                <select
                  value={trackerStopId}
                  onChange={(e) => handleTrackerStopSelect(Number(e.target.value))}
                  className="w-full bg-zinc-950 border border-zinc-700 text-zinc-100 text-sm rounded-xl p-3 focus:outline-none focus:border-emerald-500 font-mono shadow-inner cursor-pointer"
                >
                  <option value="">— Choose a bus stop —</option>
                  {filteredStops.map(s => (
                    <option key={`tracker-${s.id}`} value={s.id}>{s.name}</option>
                  ))}
                </select>

                {/* Quick Info */}
                {trackerResult && (
                  <div className="bg-gradient-to-r from-emerald-950/60 to-cyan-950/60 rounded-2xl p-4 border border-emerald-500/40 shadow-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-emerald-500/20 border-2 border-emerald-500/50 flex items-center justify-center shadow-lg shadow-emerald-600/20">
                        <MapPin className="w-5 h-5 text-emerald-400" />
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-bold text-white">{trackerResult.stop.name}</div>
                        <div className="text-[11px] text-zinc-400 font-mono mt-0.5">
                          {trackerResult.routes_serving.length} route{trackerResult.routes_serving.length !== 1 ? 's' : ''} serving • {trackerResult.total_buses_approaching} bus{trackerResult.total_buses_approaching !== 1 ? 'es' : ''} approaching
                        </div>
                      </div>
                    </div>

                    {/* Next Bus Highlight */}
                    {trackerResult.next_bus && (
                      <div className="mt-3 bg-zinc-950/60 rounded-xl p-3 border border-emerald-500/30">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
                            <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Next Bus Arriving</span>
                          </div>
                          <div className={`px-3 py-1 rounded-full bg-gradient-to-r ${getEtaBadgeStyle(trackerResult.next_bus.eta_minutes)} text-white text-sm font-extrabold shadow-lg font-mono`}>
                            ~{trackerResult.next_bus.eta_minutes} min
                          </div>
                        </div>
                        <div className="flex items-center gap-3 mt-2 text-xs">
                          <span className="text-zinc-300 font-mono">{trackerResult.next_bus.identifier}</span>
                          <span className="text-zinc-500">•</span>
                          <span className="text-zinc-400">{trackerResult.next_bus.stops_away} stop{trackerResult.next_bus.stops_away !== 1 ? 's' : ''} away</span>
                          <span className="text-zinc-500">•</span>
                          <span className={getOccupancyColor(trackerResult.next_bus.occupancy, trackerResult.next_bus.capacity)}>
                            {trackerResult.next_bus.occupancy}/{trackerResult.next_bus.capacity} pax
                          </span>
                        </div>
                      </div>
                    )}

                    {trackerResult.total_buses_approaching === 0 && (
                      <div className="mt-3 bg-zinc-950/60 rounded-xl p-3 border border-amber-500/30 text-center">
                        <div className="text-xs text-amber-400 font-mono">No buses currently approaching this stop</div>
                        <div className="text-[10px] text-zinc-500 mt-1">Buses may have already passed or are at the terminus</div>
                      </div>
                    )}
                  </div>
                )}

                {trackerLoading && (
                  <div className="flex items-center justify-center gap-2 py-6 text-zinc-400">
                    <RefreshCw className="w-5 h-5 animate-spin text-emerald-400" />
                    <span className="text-xs font-mono">Loading bus availability...</span>
                  </div>
                )}

                {trackerError && (
                  <div className="p-3 rounded-lg bg-rose-950/50 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    <span>{trackerError}</span>
                  </div>
                )}
              </div>

              {/* Route Cards with Bus ETAs */}
              {trackerResult && trackerResult.routes_serving.length > 0 && (
                <div className="p-5 space-y-3 flex-1">
                  <div className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                    <Route className="w-4 h-4 text-cyan-400" />
                    Routes & Approaching Buses
                  </div>

                  {trackerResult.routes_serving.map((route) => (
                    <div key={route.route_id} className="bg-zinc-950/70 rounded-xl border border-zinc-800 overflow-hidden transition-all hover:border-zinc-700">
                      {/* Route Header */}
                      <button
                        onClick={() => toggleRouteExpand(route.route_id)}
                        className="w-full p-3.5 flex items-center justify-between text-left transition-colors hover:bg-zinc-900/50"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-600 to-blue-700 flex items-center justify-center shadow-md shadow-cyan-700/30">
                            <Bus className="w-4 h-4 text-white" />
                          </div>
                          <div>
                            <div className="text-sm font-bold text-white">{route.route_name}</div>
                            <div className="text-[10px] text-zinc-500 font-mono">{route.total_stops} stops • {route.buses.length} bus{route.buses.length !== 1 ? 'es' : ''} approaching</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {route.buses.length > 0 && (
                            <div className={`px-2.5 py-1 rounded-full bg-gradient-to-r ${getEtaBadgeStyle(route.buses[0].eta_minutes)} text-white text-[11px] font-bold shadow font-mono`}>
                              ~{route.buses[0].eta_minutes}m
                            </div>
                          )}
                          {expandedRoutes.has(route.route_id) ? (
                            <ChevronUp className="w-4 h-4 text-zinc-500" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-zinc-500" />
                          )}
                        </div>
                      </button>

                      {/* Expanded Bus List */}
                      {expandedRoutes.has(route.route_id) && (
                        <div className="border-t border-zinc-800/80 bg-zinc-900/30">
                          {route.buses.length === 0 ? (
                            <div className="p-4 text-center text-xs text-zinc-500 font-mono">
                              No buses currently approaching on this route
                            </div>
                          ) : (
                            <div className="divide-y divide-zinc-800/50">
                              {route.buses.map((bus, busIdx) => (
                                <div key={bus.identifier} className="p-3.5 hover:bg-zinc-800/30 transition-colors">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2.5">
                                      {/* Bus Index Badge */}
                                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold ${
                                        busIdx === 0 
                                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' 
                                          : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
                                      }`}>
                                        {busIdx + 1}
                                      </div>
                                      <div>
                                        <div className="flex items-center gap-2">
                                          <span className="text-xs font-bold text-white font-mono">{bus.identifier}</span>
                                          <span className={`text-[9px] px-1.5 py-0.5 rounded-full border font-bold ${getStatusBadge(bus.status)}`}>
                                            {bus.status}
                                          </span>
                                        </div>
                                        <div className="text-[10px] text-zinc-500 mt-0.5 flex items-center gap-1.5">
                                          <MapPin className="w-3 h-3" />
                                          Near {bus.current_stop}
                                        </div>
                                      </div>
                                    </div>

                                    {/* ETA Badge */}
                                    <div className={`px-3 py-1.5 rounded-xl bg-gradient-to-r ${getEtaBadgeStyle(bus.eta_minutes)} text-white font-extrabold shadow-lg text-sm font-mono flex items-center gap-1.5`}>
                                      <Timer className="w-3.5 h-3.5" />
                                      ~{bus.eta_minutes}m
                                    </div>
                                  </div>

                                  {/* Bus Details Row */}
                                  <div className="mt-2.5 grid grid-cols-3 gap-2 text-[10px] font-mono">
                                    <div className="bg-zinc-950/60 rounded-lg p-2 border border-zinc-800/60">
                                      <div className="text-zinc-500 uppercase">Distance</div>
                                      <div className="text-cyan-400 font-bold mt-0.5">{bus.distance_remaining_km} km</div>
                                    </div>
                                    <div className="bg-zinc-950/60 rounded-lg p-2 border border-zinc-800/60">
                                      <div className="text-zinc-500 uppercase">Stops Away</div>
                                      <div className="text-blue-400 font-bold mt-0.5 flex items-center gap-1">
                                        <Footprints className="w-3 h-3" />
                                        {bus.stops_away}
                                      </div>
                                    </div>
                                    <div className="bg-zinc-950/60 rounded-lg p-2 border border-zinc-800/60">
                                      <div className="text-zinc-500 uppercase">Occupancy</div>
                                      <div className={`font-bold mt-0.5 flex items-center gap-1 ${getOccupancyColor(bus.occupancy, bus.capacity)}`}>
                                        <Users className="w-3 h-3" />
                                        {bus.occupancy}/{bus.capacity}
                                      </div>
                                    </div>
                                  </div>

                                  {/* Occupancy Bar */}
                                  <div className="mt-2">
                                    <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                                      <div
                                        className={`h-full rounded-full transition-all duration-500 ${getOccupancyBg(bus.occupancy, bus.capacity)}`}
                                        style={{ width: `${Math.min(100, (bus.occupancy / bus.capacity) * 100)}%` }}
                                      ></div>
                                    </div>
                                  </div>

                                  {/* Intermediate Stops (collapsible) */}
                                  {bus.intermediate_stops.length > 0 && (
                                    <div className="mt-2 text-[10px] text-zinc-500">
                                      <span className="text-zinc-400">Via: </span>
                                      {bus.intermediate_stops.join(' → ')} → <span className="text-emerald-400 font-bold">{trackerResult.stop.name}</span>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* ============================================ */}
          {/* TAB: RIDE-HAILING (Simulated On-Demand Trip) */}
          {/* ============================================ */}
          {activeTab === 'RIDE_HAILING' && (
            <div className="p-5 space-y-4 font-sans animate-in fade-in duration-200">
              {/* Header */}
              <div className="pb-3 border-b border-zinc-800 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider text-white flex items-center gap-2">
                    <span>🚕</span>
                    <span>Ride-Hailing</span>
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Simulated on-demand point-to-point trip
                  </p>
                </div>
                <span className="text-[9px] font-mono font-bold bg-amber-950/80 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-full">
                  PROTOTYPE
                </span>
              </div>

              {/* Error Banner */}
              {rideError && (
                <div className="p-3 bg-rose-950/50 border border-rose-500/50 rounded-xl text-xs text-rose-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{rideError}</span>
                </div>
              )}

              {/* Inputs Section */}
              {!rideRouteResult ? (
                <div className="space-y-3.5">
                  {/* Pickup Searchable Field */}
                  <div className="space-y-1.5 relative">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-mono font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                        <span>🟢</span>
                        <span>PICKUP</span>
                      </label>
                      {ridePickup && (
                        <button
                          onClick={() => {
                            setRidePickup(null);
                            setPickupSearchQuery('');
                          }}
                          className="text-[10px] text-zinc-500 hover:text-zinc-300 font-mono cursor-pointer"
                        >
                          Change
                        </button>
                      )}
                    </div>

                    {ridePickup ? (
                      <div className="p-2.5 bg-zinc-900/90 border border-emerald-500/50 rounded-xl flex items-center justify-between shadow-sm">
                        <div className="flex items-center gap-2 truncate">
                          <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
                          <div className="truncate">
                            <div className="text-xs font-bold text-white truncate">{ridePickup.name}</div>
                            <div className="text-[10px] text-zinc-400 truncate">{ridePickup.locality || `${ridePickup.lat.toFixed(3)}, ${ridePickup.lon.toFixed(3)}`}</div>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            setRidePickup(null);
                            setPickupSearchQuery('');
                          }}
                          className="p-1 text-zinc-500 hover:text-white cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <div className="relative flex-1 flex items-center bg-zinc-900 border border-zinc-700/80 rounded-xl px-3 py-2 text-zinc-100 focus-within:ring-2 focus-within:ring-emerald-500/50">
                          <Search className="w-3.5 h-3.5 text-zinc-400 mr-2 shrink-0" />
                          <input
                            type="text"
                            value={pickupSearchQuery}
                            onChange={(e) => {
                              setPickupSearchQuery(e.target.value);
                              setIsSearchingPickup(true);
                            }}
                            onFocus={() => setIsSearchingPickup(true)}
                            placeholder="Search pickup place, station, landmark..."
                            className="w-full bg-transparent text-xs text-white placeholder-zinc-500 focus:outline-none"
                          />
                          {pickupSearchQuery && (
                            <button
                              onClick={() => {
                                setPickupSearchQuery('');
                                setIsSearchingPickup(false);
                              }}
                              className="p-0.5 text-zinc-400 hover:text-white cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>

                        {/* Pin on map button */}
                        <button
                          onClick={() => {
                            setSelectingRideLocation('PICKUP');
                            setIsSearchingPickup(false);
                          }}
                          title="Click to select location on map"
                          className={`p-2.5 rounded-xl border text-xs flex items-center justify-center transition-all cursor-pointer ${
                            selectingRideLocation === 'PICKUP'
                              ? 'bg-emerald-500 text-zinc-950 border-emerald-400 font-bold ring-2 ring-emerald-400/40 animate-pulse'
                              : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:text-emerald-400 hover:border-emerald-500/50'
                          }`}
                        >
                          <MapPin className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    {/* Pickup Search Dropdown */}
                    {isSearchingPickup && pickupSearchQuery.trim().length > 0 && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-zinc-900/98 backdrop-blur-xl border border-zinc-700 rounded-xl shadow-2xl max-h-56 overflow-y-auto z-40 p-1 divide-y divide-zinc-800 custom-scrollbar">
                        {(() => {
                          const results = searchPlaces(pickupSearchQuery);
                          if (results.length === 0) {
                            return (
                              <div className="p-3 text-center text-xs text-zinc-500 font-mono">
                                No locations found matching "{pickupSearchQuery}"
                              </div>
                            );
                          }
                          return results.map((place) => (
                            <button
                              key={place.id}
                              onClick={() => {
                                setRidePickup({
                                  name: place.name,
                                  lat: place.lat,
                                  lon: place.lon,
                                  stopId: typeof place.id === 'string' && place.id.startsWith('stop-') ? parseInt(place.id.replace('stop-', '')) : undefined,
                                  locality: place.locality,
                                });
                                setPickupSearchQuery('');
                                setIsSearchingPickup(false);
                                setRideError(null);
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-zinc-800/80 rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
                            >
                              <div className={`w-6 h-6 rounded-md flex items-center justify-center text-[10px] shrink-0 ${place.categoryInfo.pinBg}`}>
                                {place.categoryInfo.emoji}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="text-xs font-semibold text-white truncate">{place.name}</div>
                                <div className="text-[10px] text-zinc-400 flex items-center gap-1">
                                  <span className="text-cyan-400">{place.locality}</span>
                                  <span>•</span>
                                  <span>{place.categoryInfo.label}</span>
                                </div>
                              </div>
                            </button>
                          ));
                        })()}
                      </div>
                    )}
                  </div>

                  {/* Destination Searchable Field */}
                  <div className="space-y-1.5 relative">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-mono font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                        <span>🔴</span>
                        <span>DESTINATION</span>
                      </label>
                      {rideDestination && (
                        <button
                          onClick={() => {
                            setRideDestination(null);
                            setDestSearchQuery('');
                          }}
                          className="text-[10px] text-zinc-500 hover:text-zinc-300 font-mono cursor-pointer"
                        >
                          Change
                        </button>
                      )}
                    </div>

                    {rideDestination ? (
                      <div className="p-2.5 bg-zinc-900/90 border border-rose-500/50 rounded-xl flex items-center justify-between shadow-sm">
                        <div className="flex items-center gap-2 truncate">
                          <MapPin className="w-4 h-4 text-rose-400 shrink-0" />
                          <div className="truncate">
                            <div className="text-xs font-bold text-white truncate">{rideDestination.name}</div>
                            <div className="text-[10px] text-zinc-400 truncate">{rideDestination.locality || `${rideDestination.lat.toFixed(3)}, ${rideDestination.lon.toFixed(3)}`}</div>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            setRideDestination(null);
                            setDestSearchQuery('');
                          }}
                          className="p-1 text-zinc-500 hover:text-white cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <div className="relative flex-1 flex items-center bg-zinc-900 border border-zinc-700/80 rounded-xl px-3 py-2 text-zinc-100 focus-within:ring-2 focus-within:ring-rose-500/50">
                          <Search className="w-3.5 h-3.5 text-zinc-400 mr-2 shrink-0" />
                          <input
                            type="text"
                            value={destSearchQuery}
                            onChange={(e) => {
                              setDestSearchQuery(e.target.value);
                              setIsSearchingDest(true);
                            }}
                            onFocus={() => setIsSearchingDest(true)}
                            placeholder="Search destination place, station, landmark..."
                            className="w-full bg-transparent text-xs text-white placeholder-zinc-500 focus:outline-none"
                          />
                          {destSearchQuery && (
                            <button
                              onClick={() => {
                                setDestSearchQuery('');
                                setIsSearchingDest(false);
                              }}
                              className="p-0.5 text-zinc-400 hover:text-white cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>

                        {/* Pin on map button */}
                        <button
                          onClick={() => {
                            setSelectingRideLocation('DESTINATION');
                            setIsSearchingDest(false);
                          }}
                          title="Click to select location on map"
                          className={`p-2.5 rounded-xl border text-xs flex items-center justify-center transition-all cursor-pointer ${
                            selectingRideLocation === 'DESTINATION'
                              ? 'bg-rose-500 text-white border-rose-400 font-bold ring-2 ring-rose-400/40 animate-pulse'
                              : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:text-rose-400 hover:border-rose-500/50'
                          }`}
                        >
                          <MapPin className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    {/* Destination Search Dropdown */}
                    {isSearchingDest && destSearchQuery.trim().length > 0 && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-zinc-900/98 backdrop-blur-xl border border-zinc-700 rounded-xl shadow-2xl max-h-56 overflow-y-auto z-40 p-1 divide-y divide-zinc-800 custom-scrollbar">
                        {(() => {
                          const results = searchPlaces(destSearchQuery);
                          if (results.length === 0) {
                            return (
                              <div className="p-3 text-center text-xs text-zinc-500 font-mono">
                                No locations found matching "{destSearchQuery}"
                              </div>
                            );
                          }
                          return results.map((place) => (
                            <button
                              key={place.id}
                              onClick={() => {
                                setRideDestination({
                                  name: place.name,
                                  lat: place.lat,
                                  lon: place.lon,
                                  stopId: typeof place.id === 'string' && place.id.startsWith('stop-') ? parseInt(place.id.replace('stop-', '')) : undefined,
                                  locality: place.locality,
                                });
                                setDestSearchQuery('');
                                setIsSearchingDest(false);
                                setRideError(null);
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-zinc-800/80 rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
                            >
                              <div className={`w-6 h-6 rounded-md flex items-center justify-center text-[10px] shrink-0 ${place.categoryInfo.pinBg}`}>
                                {place.categoryInfo.emoji}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="text-xs font-semibold text-white truncate">{place.name}</div>
                                <div className="text-[10px] text-zinc-400 flex items-center gap-1">
                                  <span className="text-rose-400">{place.locality}</span>
                                  <span>•</span>
                                  <span>{place.categoryInfo.label}</span>
                                </div>
                              </div>
                            </button>
                          ));
                        })()}
                      </div>
                    )}
                  </div>

                  {/* Recent / Popular Quick Select */}
                  <div className="pt-1">
                    <span className="text-[10px] font-mono font-bold text-zinc-500 uppercase tracking-widest block mb-1.5">
                      Recent / Popular Locations:
                    </span>
                    <div className="grid grid-cols-3 gap-1.5 text-xs font-mono">
                      {[
                        { name: 'Patia Square', lat: 20.3120, lon: 85.8162, locality: 'Patia' },
                        { name: 'Bhubaneswar Station', lat: 20.2707, lon: 85.8430, locality: 'Master Canteen' },
                        { name: 'Cuttack Badambadi', lat: 20.4625, lon: 85.8830, locality: 'Cuttack' },
                        { name: 'Puri Bus Stand', lat: 19.8134, lon: 85.8312, locality: 'Puri' },
                        { name: 'Konark Sun Temple', lat: 19.8876, lon: 86.0945, locality: 'Konark' },
                        { name: 'IIT Bhubaneswar', lat: 20.1480, lon: 85.6710, locality: 'Khordha' },
                      ].map((preset) => (
                        <button
                          key={preset.name}
                          onClick={() => {
                            if (!ridePickup) {
                              setRidePickup(preset);
                            } else if (!rideDestination) {
                              setRideDestination(preset);
                            } else {
                              setRidePickup(preset);
                            }
                          }}
                          className="px-2 py-1.5 bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 rounded-lg text-zinc-300 text-[10px] truncate text-center transition-colors cursor-pointer"
                        >
                          {preset.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-3 border-t border-zinc-800 flex items-center gap-2">
                    <button
                      onClick={handleCalculateRideRoute}
                      disabled={isRideCalculating || !ridePickup || !rideDestination}
                      className="flex-1 py-3 px-4 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-zinc-950 text-xs font-black uppercase tracking-wider rounded-xl shadow-lg shadow-amber-500/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                    >
                      {isRideCalculating ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Routing via Digital Twin...</span>
                        </>
                      ) : (
                        <>
                          <span>Find Best Route</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>

                    {(ridePickup || rideDestination) && (
                      <button
                        onClick={handleClearRideRoute}
                        className="py-3 px-3 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white text-xs font-bold rounded-xl border border-zinc-800 transition-colors cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                /* Compact Result Card */
                <div className="space-y-4">
                  <div className="bg-gradient-to-br from-amber-950/30 via-zinc-900/70 to-zinc-950 border border-amber-500/40 rounded-2xl p-4 space-y-3.5 shadow-xl font-mono">
                    <div className="flex items-center justify-between pb-2.5 border-b border-zinc-800">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400 block">
                          BEST ROUTE
                        </span>
                        <h4 className="text-sm font-black text-white mt-0.5">
                          {rideRouteResult.pickup?.name} → {rideRouteResult.destination?.name}
                        </h4>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-950 text-amber-300 border border-amber-500/50">
                        {rideRouteResult.status_label || 'Traffic-aware'}
                      </span>
                    </div>

                    {/* Quick Metric Stats */}
                    <div className="grid grid-cols-2 gap-2 text-center">
                      <div className="bg-zinc-950/80 p-2.5 rounded-xl border border-zinc-800">
                        <span className="text-[10px] text-zinc-400 uppercase block">Distance</span>
                        <span className="text-base font-black text-amber-400">{rideRouteResult.distance_km} km</span>
                      </div>
                      <div className="bg-zinc-950/80 p-2.5 rounded-xl border border-zinc-800">
                        <span className="text-[10px] text-zinc-400 uppercase block">Estimated Time</span>
                        <span className="text-base font-black text-emerald-400">{rideRouteResult.estimated_time_min} min</span>
                      </div>
                    </div>

                    {/* Route Alternatives */}
                    {rideRouteResult.alternatives && (
                      <div className="space-y-1.5 pt-1">
                        <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
                          Route Options:
                        </span>
                        <div className="grid grid-cols-3 gap-1.5">
                          {rideRouteResult.alternatives.map((alt: any) => (
                            <button
                              key={alt.id}
                              onClick={() => setSelectedRideAlternative(alt.id)}
                              className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                                selectedRideAlternative === alt.id
                                  ? 'bg-amber-500/20 border-amber-400 text-white font-bold shadow-sm'
                                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                              }`}
                            >
                              <span className="text-[10px] block font-bold truncate">{alt.label}</span>
                              <span className="text-[11px] text-amber-300 font-bold">{alt.duration_min}m</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Simulated Availability Note */}
                    <div className="bg-zinc-950/60 p-2.5 rounded-xl border border-zinc-800/80 text-[10px] text-zinc-400 flex items-center justify-between">
                      <span>🚖 Simulated Cabs Nearby: <strong className="text-zinc-200">4 vehicles</strong></span>
                      <span className="text-emerald-400 font-bold">ETA: ~3 min</span>
                    </div>
                  </div>

                  {/* Clear Button */}
                  <button
                    onClick={handleClearRideRoute}
                    className="w-full py-2.5 px-4 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white text-xs font-mono font-bold rounded-xl border border-zinc-700 transition-colors cursor-pointer"
                  >
                    Clear Route
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Map Canvas */}
        <div className="flex-1 relative w-full h-[400px] md:h-full bg-zinc-950">
          {/* Top-Left Floating Google Maps Place Search Bar */}
          <div className="absolute top-4 left-4 z-20 w-80 max-w-[calc(100%-120px)] font-sans">
            <div className="relative flex items-center bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md rounded-2xl shadow-xl border border-zinc-200 dark:border-zinc-700/80 px-3 py-2 text-zinc-900 dark:text-zinc-100 transition-all focus-within:ring-2 focus-within:ring-blue-500 dark:focus-within:ring-cyan-500">
              <Search className="w-4 h-4 text-zinc-400 mr-2 shrink-0" />
              <input
                type="text"
                value={mapSearchQuery}
                onChange={(e) => {
                  setMapSearchQuery(e.target.value);
                  setIsSearchingMap(true);
                }}
                onFocus={() => setIsSearchingMap(true)}
                placeholder="Search place name, stop, landmark..."
                className="w-full bg-transparent text-xs text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none"
              />
              {mapSearchQuery && (
                <button
                  onClick={() => {
                    setMapSearchQuery('');
                    setIsSearchingMap(false);
                  }}
                  className="p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Instant Search Suggestions Dropdown */}
            {isSearchingMap && mapSearchQuery.trim().length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1.5 bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-700 max-h-72 overflow-y-auto z-30 p-1.5 divide-y divide-zinc-100 dark:divide-zinc-800">
                {(() => {
                  const q = mapSearchQuery.toLowerCase();
                  const matchedStops = allStops
                    .filter(s => s.name.toLowerCase().includes(q))
                    .map(s => ({ ...s, isStop: true, cat: categorizePlace(s.name) }));
                  const matchedLandmarks = BHUBANESWAR_LANDMARKS
                    .filter(l => l.name.toLowerCase().includes(q) || (l.description && l.description.toLowerCase().includes(q)))
                    .map(l => ({ ...l, isStop: false, cat: categorizePlace(l.name) }));
                  
                  const combined = [...matchedStops, ...matchedLandmarks].slice(0, 8);

                  if (combined.length === 0) {
                    return (
                      <div className="p-3 text-center text-xs text-zinc-500">
                        No places found matching "{mapSearchQuery}"
                      </div>
                    );
                  }

                  return combined.map((item) => (
                    <button
                      key={`search-${item.id}`}
                      onClick={() => {
                        setViewState({
                          longitude: item.lon,
                          latitude: item.lat,
                          zoom: 15
                        });
                        setHighlightedPlaceId(item.id);
                        setSelectedPlacePopup({
                          id: item.id,
                          name: item.name,
                          lat: item.lat,
                          lon: item.lon,
                          stopId: (item as any).isStop ? item.id as number : undefined,
                          category: item.cat,
                          description: (item as any).description || `Mo Bus Transit Station • ID: #${item.id}`
                        });
                        setIsSearchingMap(false);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 rounded-xl flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs shrink-0 ${item.cat.pinBg}`}>
                        {item.cat.emoji}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                          {item.name}
                        </div>
                        <div className="text-[10px] text-zinc-500 flex items-center gap-1.5">
                          <span className="font-medium text-blue-600 dark:text-cyan-400">{item.cat.label}</span>
                          <span>•</span>
                          <span>{item.lat.toFixed(3)}, {item.lon.toFixed(3)}</span>
                        </div>
                      </div>
                      <Crosshair className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    </button>
                  ));
                })()}
              </div>
            )}
          </div>

          {/* Top-Right Floating Google Maps Layer & Style Selector */}
          <div className="absolute top-4 right-4 z-20 flex flex-col items-end gap-2 font-sans">
            <div className="relative">
              <button
                onClick={() => setShowLayerMenu(!showLayerMenu)}
                className="flex items-center gap-2 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 px-3 py-2 rounded-2xl shadow-xl border border-zinc-200 dark:border-zinc-700/80 text-xs font-bold transition-all cursor-pointer"
                title="Change Map Style & Overlays"
              >
                <Layers className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
                <span>{MAP_STYLES[mapStyleKey].icon} {MAP_STYLES[mapStyleKey].name.split(' ')[0]}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-zinc-400 transition-transform ${showLayerMenu ? 'rotate-180' : ''}`} />
              </button>

              {/* Layer Menu Dropdown */}
              {showLayerMenu && (
                <div className="absolute right-0 top-full mt-2 w-72 bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-700 p-3 z-30 space-y-3 animate-in fade-in zoom-in duration-150 text-zinc-900 dark:text-zinc-100">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5 flex items-center gap-1.5">
                      <span>🗺️</span> Basemap Style
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(Object.keys(MAP_STYLES) as (keyof typeof MAP_STYLES)[]).map(key => {
                        const style = MAP_STYLES[key];
                        const isSelected = mapStyleKey === key;
                        return (
                          <button
                            key={key}
                            onClick={() => {
                              setMapStyleKey(key);
                              setShowLayerMenu(false);
                            }}
                            className={`flex flex-col items-center justify-center p-2 rounded-xl border text-center transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-blue-50 dark:bg-cyan-950/60 border-blue-500 dark:border-cyan-500 text-blue-700 dark:text-cyan-300 font-bold shadow-sm'
                                : 'bg-zinc-50 dark:bg-zinc-800/60 border-zinc-200 dark:border-zinc-700/60 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                            }`}
                          >
                            <span className="text-lg">{style.icon}</span>
                            <span className="text-[10px] mt-1 leading-tight">{key === 'VOYAGER' ? 'Google Streets' : key === 'DARK_MATTER' ? 'Dark Mode' : 'Light'}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="border-t border-zinc-200 dark:border-zinc-800 pt-2.5 space-y-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
                      Map Layers & Places
                    </div>
                    <label className="flex items-center justify-between text-xs cursor-pointer py-1 px-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800/50 transition-colors">
                      <div className="flex items-center gap-2 font-medium">
                        <span>🏷️</span>
                        <span>Place Names & Labels</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={showPlaceNames}
                        onChange={(e) => setShowPlaceNames(e.target.checked)}
                        className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center justify-between text-xs cursor-pointer py-1 px-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800/50 transition-colors">
                      <div className="flex items-center gap-2 font-medium">
                        <span>🚏</span>
                        <span>Transit Bus Stops ({allStops.length})</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={showTransitStops}
                        onChange={(e) => setShowTransitStops(e.target.checked)}
                        className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center justify-between text-xs cursor-pointer py-1 px-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800/50 transition-colors">
                      <div className="flex items-center gap-2 font-medium">
                        <span>🏛️</span>
                        <span>Key City Landmarks ({BHUBANESWAR_LANDMARKS.length})</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={showLandmarks}
                        onChange={(e) => setShowLandmarks(e.target.checked)}
                        className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center justify-between text-xs cursor-pointer py-1 px-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800/50 transition-colors">
                      <div className="flex items-center gap-2 font-medium">
                        <span>🔥</span>
                        <span>Demand & Crowding Heatmap</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={showHeatmap}
                        onChange={(e) => setShowHeatmap(e.target.checked)}
                        className="rounded text-orange-600 focus:ring-orange-500 w-4 h-4 cursor-pointer accent-orange-500"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Map Legend */}
            <div className="bg-white/90 dark:bg-zinc-950/80 backdrop-blur-md p-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 text-xs font-sans space-y-1.5 shadow-xl max-w-[220px]">
              {activeTab === 'ROUTE_PLANNER' ? (
                <>
                  <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Live Map Legend</div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-1 bg-cyan-500 rounded"></span>
                    <span className="text-zinc-700 dark:text-zinc-300 text-[11px]">Hurdle-Free Route</span>
                  </div>
                  {routeResult?.hurdle_clearance?.hurdles_bypassed_count > 0 && (
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-1 bg-rose-500 rounded border-dashed"></span>
                      <span className="text-rose-600 dark:text-rose-400 text-[11px]">Detoured Road</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                    <span className="text-zinc-600 dark:text-zinc-400 text-[11px]">Active Road Hazard</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Bus Tracker Legend</div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500 border border-white"></span>
                    <span className="text-emerald-700 dark:text-emerald-300 text-[11px]">Selected Station</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-cyan-600 border border-white"></span>
                    <span className="text-cyan-700 dark:text-cyan-300 text-[11px]">Approaching Bus</span>
                  </div>
                </>
              )}
              <div className="pt-1 border-t border-zinc-200 dark:border-zinc-800 text-[10px] text-zinc-500 flex items-center gap-1">
                <span>📍</span> Click any place for directions
              </div>
            </div>
          </div>

          <div
            className="w-full h-full relative select-none"
            onPointerDown={handleMapPointerDown}
            onPointerMove={handleMapPointerMove}
            onPointerUp={handleMapPointerUp}
          >
            {/* Location Selection Mode Banner */}
            {selectingRideLocation !== 'NONE' && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 bg-zinc-950/95 border-2 border-amber-400 backdrop-blur-xl px-4 py-2 rounded-2xl shadow-2xl shadow-amber-950/60 flex items-center gap-2.5 text-xs font-mono text-amber-300 animate-pulse">
                <span className="text-base">{selectingRideLocation === 'PICKUP' ? '🟢' : '🔴'}</span>
                <span className="font-bold">
                  Click any location or station on the map to set {selectingRideLocation === 'PICKUP' ? 'PICKUP point' : 'DESTINATION point'}
                </span>
                <button
                  onClick={() => setSelectingRideLocation('NONE')}
                  className="ml-2 px-2 py-0.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded text-[10px] font-bold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}

            {/* Floating Demand Heatmap Control Card */}
            {showHeatmap && (
              <div className="absolute bottom-6 left-6 z-30">
                <DemandHeatmapWidget
                  isVisible={showHeatmap}
                  metric={heatmapMetric}
                  onMetricChange={setHeatmapMetric}
                  onClose={() => setShowHeatmap(false)}
                />
              </div>
            )}

            <Map
              ref={mapRef}
              {...viewState}
              onMove={evt => setViewState(evt.viewState)}
              mapStyle={MAP_STYLES[mapStyleKey].url}
              style={{ width: '100%', height: '100%', cursor: selectingRideLocation !== 'NONE' ? 'crosshair' : (isDraggingMap ? 'grabbing' : 'grab') }}
              dragPan={true}
              scrollZoom={true}
              doubleClickZoom={true}
              touchZoomRotate={true}
              touchPitch={true}
              minZoom={10}
              maxZoom={18.5}
              maxBounds={[[85.1, 19.7], [86.6, 20.9]]}
              onDragStart={() => setIsDraggingMap(true)}
              onDragEnd={() => setIsDraggingMap(false)}
              onClick={(e) => {
                if (isDragDetected.current) return;
                
                // Handle Ride-Hailing Map Click Point Selection
                if (activeTab === 'RIDE_HAILING' && selectingRideLocation !== 'NONE' && e.lngLat) {
                  const clickedLat = e.lngLat.lat;
                  const clickedLon = e.lngLat.lng;
                  
                  // Find nearest stop if close, else generic coordinates
                  const nearestStop = allStops.find(s => Math.abs(s.lat - clickedLat) < 0.004 && Math.abs(s.lon - clickedLon) < 0.004);
                  const locName = nearestStop ? nearestStop.name : `Location (${clickedLat.toFixed(3)}, ${clickedLon.toFixed(3)})`;
                  
                  if (selectingRideLocation === 'PICKUP') {
                    setRidePickup({ name: locName, lat: clickedLat, lon: clickedLon, stopId: nearestStop?.id });
                    setSelectingRideLocation('NONE');
                    setRideError(null);
                  } else if (selectingRideLocation === 'DESTINATION') {
                    setRideDestination({ name: locName, lat: clickedLat, lon: clickedLon, stopId: nearestStop?.id });
                    setSelectingRideLocation('NONE');
                    setRideError(null);
                  }
                  return;
                }

                setSelectedPlacePopup(null);
                setIsSearchingMap(false);
                setShowLayerMenu(false);
              }}
            >
              {/* === DEMAND HEATMAP LAYER === */}
              <DemandHeatmapLayer
                isVisible={showHeatmap}
                metric={heatmapMetric}
                onMetricChange={setHeatmapMetric}
                stops={allStops}
              />

              {/* === ALL TRANSIT STOPS WITH GOOGLE MAPS PLACE NAMES & PINS === */}
              {showTransitStops && allStops.map(stop => {
                const cat = categorizePlace(stop.name);
                const isStart = currentStopObj && currentStopObj.id === stop.id;
                const isDest = targetStopObj && targetStopObj.id === stop.id;
                const isSelectedTracker = activeTab === 'BUS_TRACKER' && trackerResult?.stop?.id === stop.id;
                const isHighlighted = highlightedPlaceId === stop.id;

                // Dedicated active endpoints handle their own pulsing markers
                if (isStart || isDest || isSelectedTracker) return null;

                return (
                  <Marker
                    key={`stop-marker-${stop.id}`}
                    longitude={stop.lon}
                    latitude={stop.lat}
                    anchor="bottom"
                    onClick={(e) => {
                      e.originalEvent.stopPropagation();
                      if (isDragDetected.current) return;
                      setSelectedPlacePopup({
                        id: stop.id,
                        name: stop.name,
                        lat: stop.lat,
                        lon: stop.lon,
                        stopId: stop.id,
                        category: cat,
                        description: `Mo Bus Transit Station • Stop ID: #${stop.id}`
                      });
                      setHighlightedPlaceId(stop.id);
                    }}
                  >
                  <div className={`group cursor-pointer flex flex-col items-center transition-transform duration-200 ${isHighlighted ? 'scale-125 z-30' : 'hover:scale-115 z-10'}`}>
                    {/* Google Maps Place Pin */}
                    <div className={`relative flex items-center justify-center rounded-full shadow-md transition-all ${
                      cat.isMajor 
                        ? `${cat.pinBg} w-6 h-6 border-2 border-white text-xs shadow-lg` 
                        : 'bg-white text-zinc-900 w-5 h-5 border border-zinc-300 text-[10px]'
                    }`}>
                      <span>{cat.emoji}</span>
                      {isHighlighted && (
                        <span className="absolute -inset-1 rounded-full border-2 border-cyan-400 animate-ping"></span>
                      )}
                    </div>

                    {/* Google Maps Place Name Pill */}
                    {showPlaceNames && (
                      <div className={`mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap shadow-md border transition-all flex items-center gap-1 ${
                        mapStyleKey === 'DARK_MATTER'
                          ? 'bg-zinc-950/90 text-zinc-200 border-zinc-700/80 group-hover:border-cyan-400 group-hover:text-cyan-300'
                          : 'bg-white/95 text-zinc-800 border-zinc-200 group-hover:border-blue-500 group-hover:text-blue-600 shadow-sm'
                      }`}>
                        <span className="text-[9px]">{cat.emoji}</span>
                        <span className="truncate max-w-[140px] font-sans tracking-tight">{stop.name}</span>
                      </div>
                    )}
                  </div>
                </Marker>
              );
            })}

            {/* === PROMINENT BHUBANESWAR CITY LANDMARKS === */}
            {showLandmarks && BHUBANESWAR_LANDMARKS.map(landmark => {
              const matchingStop = allStops.find(s => Math.abs(s.lat - landmark.lat) < 0.001 && Math.abs(s.lon - landmark.lon) < 0.001);
              if (matchingStop) return null; // already shown as stop

              const cat = categorizePlace(landmark.name);
              const isHighlighted = highlightedPlaceId === landmark.id;

              return (
                <Marker
                  key={`landmark-${landmark.id}`}
                  longitude={landmark.lon}
                  latitude={landmark.lat}
                  anchor="bottom"
                  onClick={(e) => {
                    e.originalEvent.stopPropagation();
                    setSelectedPlacePopup({
                      id: landmark.id,
                      name: landmark.name,
                      lat: landmark.lat,
                      lon: landmark.lon,
                      category: cat,
                      description: landmark.description
                    });
                    setHighlightedPlaceId(landmark.id);
                  }}
                >
                  <div className={`group cursor-pointer flex flex-col items-center transition-transform duration-200 ${isHighlighted ? 'scale-125 z-30' : 'hover:scale-115 z-10'}`}>
                    <div className={`relative flex items-center justify-center rounded-full shadow-lg border-2 border-white w-7 h-7 ${cat.pinBg} text-sm`}>
                      <span>{cat.emoji}</span>
                      {isHighlighted && (
                        <span className="absolute -inset-1 rounded-full border-2 border-cyan-400 animate-ping"></span>
                      )}
                    </div>

                    {showPlaceNames && (
                      <div className={`mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap shadow-md border transition-all flex items-center gap-1 ${
                        mapStyleKey === 'DARK_MATTER'
                          ? 'bg-zinc-950/95 text-amber-300 border-amber-500/50 group-hover:border-amber-400'
                          : 'bg-white/95 text-zinc-900 border-amber-400 shadow-sm group-hover:border-amber-600'
                      }`}>
                        <span>{cat.emoji}</span>
                        <span className="truncate max-w-[150px] font-sans">{landmark.name}</span>
                      </div>
                    )}
                  </div>
                </Marker>
              );
            })}

            {/* === GOOGLE MAPS PLACE DETAIL CARD (INFOWINDOW POPUP) === */}
            {selectedPlacePopup && (
              <Marker
                longitude={selectedPlacePopup.lon}
                latitude={selectedPlacePopup.lat}
                anchor="top"
              >
                <div
                  className="bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 p-3.5 rounded-2xl shadow-2xl border border-zinc-300 dark:border-zinc-700 min-w-[260px] max-w-[320px] z-50 animate-in fade-in zoom-in duration-200 mt-2 font-sans"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-start justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-2">
                    <div className="flex items-center gap-2">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-base shadow-sm ${selectedPlacePopup.category.pinBg}`}>
                        {selectedPlacePopup.category.emoji}
                      </div>
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-cyan-400">
                          {selectedPlacePopup.category.label}
                        </div>
                        <h4 className="font-bold text-xs text-zinc-900 dark:text-zinc-100 leading-tight">
                          {selectedPlacePopup.name}
                        </h4>
                      </div>
                    </div>
                    <button
                      onClick={() => setSelectedPlacePopup(null)}
                      className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 p-1 text-sm leading-none cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="py-2 text-[11px] text-zinc-600 dark:text-zinc-400 space-y-1">
                    {selectedPlacePopup.description && (
                      <p className="text-zinc-700 dark:text-zinc-300 line-clamp-2">{selectedPlacePopup.description}</p>
                    )}
                    <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500 pt-1">
                      <span>Coordinates:</span>
                      <span>{selectedPlacePopup.lat.toFixed(4)}, {selectedPlacePopup.lon.toFixed(4)}</span>
                    </div>
                  </div>

                  {/* Action Buttons: Set as Start / Set as Destination / Track */}
                  <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-zinc-200 dark:border-zinc-800">
                    <button
                      onClick={() => {
                        if (selectedPlacePopup.stopId) {
                          handleCurrentStopChange(selectedPlacePopup.stopId);
                        } else {
                          const closest = findClosestStop(selectedPlacePopup.lat, selectedPlacePopup.lon);
                          if (closest) handleCurrentStopChange(closest.id);
                        }
                        setActiveTab('ROUTE_PLANNER');
                        setSelectedPlacePopup(null);
                      }}
                      className="flex items-center justify-center gap-1 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold py-1.5 px-2 rounded-lg shadow transition-colors cursor-pointer"
                    >
                      <span>🚩</span> From Here
                    </button>
                    <button
                      onClick={() => {
                        if (selectedPlacePopup.stopId) {
                          handleTargetStopChange(selectedPlacePopup.stopId);
                        } else {
                          const closest = findClosestStop(selectedPlacePopup.lat, selectedPlacePopup.lon);
                          if (closest) handleTargetStopChange(closest.id);
                        }
                        setActiveTab('ROUTE_PLANNER');
                        setSelectedPlacePopup(null);
                      }}
                      className="flex items-center justify-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold py-1.5 px-2 rounded-lg shadow transition-colors cursor-pointer"
                    >
                      <span>🎯</span> To Here
                    </button>
                  </div>
                  {selectedPlacePopup.stopId && (
                    <button
                      onClick={() => {
                        setTrackerStopId(selectedPlacePopup.stopId!);
                        setActiveTab('BUS_TRACKER');
                        fetchBusAvailability(selectedPlacePopup.stopId!);
                        setSelectedPlacePopup(null);
                      }}
                      className="w-full mt-1.5 flex items-center justify-center gap-1.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-[10px] font-bold py-1 px-2 rounded-lg border border-zinc-300 dark:border-zinc-700 transition-colors cursor-pointer"
                    >
                      <Bus className="w-3 h-3 text-cyan-500" />
                      <span>Track Approaching Buses</span>
                    </button>
                  )}
                </div>
              </Marker>
            )}

            {/* === RIDE-HAILING SIMULATED ROUTE LAYER === */}
            {activeTab === 'RIDE_HAILING' && rideRouteResult?.route && (
              <Source
                id="ride-hailing-route"
                type="geojson"
                data={{
                  type: 'Feature',
                  properties: {},
                  geometry: {
                    type: 'LineString',
                    coordinates: (
                      rideRouteResult.alternatives?.find((a: any) => a.id === selectedRideAlternative)?.route ||
                      rideRouteResult.route
                    ),
                  },
                }}
              >
                {/* Glowing underlayer */}
                <Layer
                  id="ride-hailing-route-glow"
                  type="line"
                  paint={{
                    'line-color': '#f59e0b',
                    'line-width': 10,
                    'line-opacity': 0.4,
                    'line-blur': 4,
                  }}
                />
                {/* Core route line */}
                <Layer
                  id="ride-hailing-route-core"
                  type="line"
                  paint={{
                    'line-color': '#fbbf24',
                    'line-width': 5,
                    'line-opacity': 0.95,
                  }}
                />
              </Source>
            )}

            {/* Ride-Hailing Pickup Marker (🟢) */}
            {activeTab === 'RIDE_HAILING' && ridePickup && (
              <Marker longitude={ridePickup.lon} latitude={ridePickup.lat} anchor="bottom">
                <div className="flex flex-col items-center group cursor-pointer z-40 animate-in zoom-in-50 duration-200">
                  <div className="w-8 h-8 rounded-full bg-emerald-500 text-white border-2 border-white flex items-center justify-center shadow-lg shadow-emerald-500/60 ring-4 ring-emerald-400/30">
                    <span className="text-xs font-black">🟢</span>
                  </div>
                  <div className="bg-zinc-950/95 text-emerald-300 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border border-emerald-500/50 shadow-md mt-1 whitespace-nowrap">
                    PICKUP: {ridePickup.name}
                  </div>
                </div>
              </Marker>
            )}

            {/* Ride-Hailing Destination Marker (🔴) */}
            {activeTab === 'RIDE_HAILING' && rideDestination && (
              <Marker longitude={rideDestination.lon} latitude={rideDestination.lat} anchor="bottom">
                <div className="flex flex-col items-center group cursor-pointer z-40 animate-in zoom-in-50 duration-200">
                  <div className="w-8 h-8 rounded-full bg-rose-600 text-white border-2 border-white flex items-center justify-center shadow-lg shadow-rose-600/60 ring-4 ring-rose-400/30">
                    <span className="text-xs font-black">🔴</span>
                  </div>
                  <div className="bg-zinc-950/95 text-rose-300 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border border-rose-500/50 shadow-md mt-1 whitespace-nowrap">
                    DESTINATION: {rideDestination.name}
                  </div>
                </div>
              </Marker>
            )}

            {/* === ROUTE PLANNER MAP LAYERS === */}
            {activeTab === 'ROUTE_PLANNER' && (
              <>
                {/* Direct Route (Shown in dotted red/amber if available for contrast) */}
                {directRouteGeoJSON && routeResult?.hurdle_clearance?.hurdles_bypassed_count > 0 && (
                  <Source id="direct-route" type="geojson" data={directRouteGeoJSON}>
                    <Layer
                      id="direct-route-line"
                      type="line"
                      paint={{
                        'line-color': '#f43f5e',
                        'line-width': 3,
                        'line-dasharray': [2, 2],
                        'line-opacity': 0.7
                      }}
                    />
                  </Source>
                )}

                {/* Optimal Hurdle-Free Route (Glow & Cyan Line) */}
                {optimalRouteGeoJSON && (
                  <Source id="optimal-route" type="geojson" data={optimalRouteGeoJSON}>
                    {/* Glow layer */}
                    <Layer
                      id="optimal-route-glow"
                      type="line"
                      paint={{
                        'line-color': '#06b6d4',
                        'line-width': 8,
                        'line-opacity': 0.4,
                        'line-blur': 3
                      }}
                    />
                    {/* Core line */}
                    <Layer
                      id="optimal-route-core"
                      type="line"
                      paint={{
                        'line-color': '#22d3ee',
                        'line-width': 4,
                        'line-opacity': 1.0
                      }}
                    />
                  </Source>
                )}

                {/* Active Hurdles / Hazard Markers */}
                {routeResult?.hurdle_clearance?.active_network_hurdles?.map((h: any) => (
                  <Marker key={h.id} longitude={h.location[0]} latitude={h.location[1]} anchor="center">
                    <div className="flex flex-col items-center group cursor-pointer">
                      <div className="w-8 h-8 rounded-full bg-rose-600/90 text-white flex items-center justify-center shadow-lg shadow-rose-600/50 border-2 border-white animate-bounce">
                        <AlertTriangle className="w-4 h-4" />
                      </div>
                      <div className="bg-zinc-900 border border-rose-600 text-rose-300 text-[10px] font-bold px-2 py-0.5 rounded shadow mt-1 whitespace-nowrap">
                        ROAD BLOCK
                      </div>
                    </div>
                  </Marker>
                ))}

                {/* === ALL ACTIVE FLEET BUSES ON LIVE MAP === */}
                {buses.map(bus => {
                  if (selectedBus && bus.identifier === selectedBus.identifier) return null;
                  return (
                    <Marker
                      key={`fleet-bus-${bus.identifier}`}
                      longitude={bus.lon}
                      latitude={bus.lat}
                      anchor="center"
                      onClick={(e) => {
                        e.originalEvent.stopPropagation();
                        handleBusSelect(bus.identifier);
                      }}
                    >
                      <div className="relative flex flex-col items-center group cursor-pointer hover:scale-125 transition-transform duration-300 z-20">
                        <span className="absolute w-7 h-7 rounded-full bg-cyan-400/20 animate-pulse"></span>
                        <div className="relative w-7 h-7 rounded-full bg-gradient-to-tr from-cyan-600 via-blue-600 to-indigo-600 text-white border-2 border-white flex items-center justify-center shadow-lg shadow-cyan-500/50 group-hover:ring-2 group-hover:ring-cyan-400">
                          <Bus className="w-3.5 h-3.5" />
                        </div>
                        <div className="mt-0.5 bg-zinc-950/95 text-cyan-300 text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border border-cyan-500/50 shadow-md whitespace-nowrap flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                          <span>{bus.identifier}</span>
                          <span className="text-zinc-400">|</span>
                          <span className="text-emerald-300 font-semibold">{bus.speed_kmh} km/h</span>
                        </div>
                      </div>
                    </Marker>
                  );
                })}

                {/* Selected Bus Marker (Live Simulation when ACTIVE, Warning when INACTIVE) */}
                {selectedBus && (
                  <Marker 
                    longitude={busDisplayLon} 
                    latitude={busDisplayLat} 
                    anchor="center"
                  >
                    {isBusActive ? (
                      <div className="relative flex flex-col items-center group cursor-pointer z-30">
                        <span className="absolute -top-1 w-12 h-12 rounded-full bg-emerald-400/40 animate-ping"></span>
                        <span className="absolute -top-2 w-14 h-14 rounded-full bg-cyan-400/20 animate-pulse"></span>
                        <div className="relative w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-500 via-cyan-500 to-blue-600 text-zinc-950 border-2 border-white flex items-center justify-center shadow-xl shadow-emerald-500/50 ring-4 ring-cyan-400/30">
                          <Bus className="w-5 h-5 text-zinc-950 font-black" />
                        </div>
                        <div className="bg-zinc-950/95 text-emerald-300 text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border border-emerald-500/60 shadow-xl mt-1 whitespace-nowrap flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                          <span className="font-extrabold">{selectedBus.identifier}</span>
                          <span className="text-zinc-400">|</span>
                          <span className="text-cyan-300 font-bold">{isBusActive ? liveSpeed : selectedBus.speed_kmh} km/h</span>
                          <span className="text-zinc-400">|</span>
                          <span className="text-amber-300 font-bold">👥 {selectedBus.occupancy}/{selectedBus.capacity || 45}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="relative flex flex-col items-center group cursor-pointer z-30">
                        <div className="relative w-9 h-9 rounded-full bg-gradient-to-tr from-rose-700 to-amber-600 text-white border-2 border-rose-400 flex items-center justify-center shadow-lg shadow-rose-600/50">
                          <Bus className="w-5 h-5 text-white" />
                        </div>
                        <div className="bg-rose-950/95 text-rose-300 text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border border-rose-600/60 shadow-lg mt-1 whitespace-nowrap flex items-center gap-1.5">
                          <AlertTriangle className="w-3 h-3 text-rose-400" />
                          <span>{selectedBus.identifier} • {selectedBus.status} (INACTIVE)</span>
                        </div>
                      </div>
                    )}
                  </Marker>
                )}


                {/* Start Stop Marker */}
                {currentStopObj && (
                  <Marker longitude={currentStopObj.lon} latitude={currentStopObj.lat} anchor="bottom">
                    <div className="flex flex-col items-center">
                      <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center border-2 border-white shadow-lg">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div className="bg-blue-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-lg border border-blue-400 mt-1 whitespace-nowrap flex items-center gap-1">
                        <span>🚩 Start:</span>
                        <span>{currentStopObj.name}</span>
                      </div>
                    </div>
                  </Marker>
                )}

                {/* Target Stop Marker */}
                {targetStopObj && (
                  <Marker longitude={targetStopObj.lon} latitude={targetStopObj.lat} anchor="bottom">
                    <div className="flex flex-col items-center">
                      <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center border-2 border-white shadow-lg shadow-emerald-600/50">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <div className="bg-emerald-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-lg border border-emerald-400 mt-1 whitespace-nowrap flex items-center gap-1">
                        <span>🎯 Destination:</span>
                        <span>{targetStopObj.name}</span>
                      </div>
                    </div>
                  </Marker>
                )}
              </>
            )}

            {/* === BUS TRACKER MAP LAYERS === */}
            {activeTab === 'BUS_TRACKER' && trackerResult && (
              <>
                {/* Selected Stop — Pulsing Marker */}
                <Marker longitude={trackerResult.stop.lon} latitude={trackerResult.stop.lat} anchor="center">
                  <div className="relative flex flex-col items-center">
                    <span className="absolute w-14 h-14 rounded-full bg-emerald-400/20 animate-ping"></span>
                    <span className="absolute w-10 h-10 rounded-full bg-emerald-400/30 animate-pulse"></span>
                    <div className="relative w-9 h-9 rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500 text-white border-2 border-white flex items-center justify-center shadow-lg shadow-emerald-500/50 z-10">
                      <MapPinned className="w-5 h-5" />
                    </div>
                    <div className="bg-zinc-900/95 text-emerald-300 text-[11px] font-bold px-3 py-1 rounded-lg border border-emerald-500/50 shadow-lg mt-1.5 whitespace-nowrap z-10">
                      📍 {trackerResult.stop.name}
                    </div>
                  </div>
                </Marker>

                {/* Approaching Buses Markers */}
                {trackerResult.routes_serving.flatMap(route =>
                  route.buses.map((bus) => (
                    <Marker key={`tracker-bus-${bus.identifier}`} longitude={bus.lon} latitude={bus.lat} anchor="center">
                      <div className="relative flex flex-col items-center group cursor-pointer">
                        <div className="relative w-8 h-8 rounded-full bg-cyan-600 text-white border-2 border-white flex items-center justify-center shadow-lg shadow-cyan-600/40 group-hover:scale-110 transition-transform">
                          <Bus className="w-4 h-4" />
                        </div>
                        <div className="bg-zinc-900/95 text-cyan-300 text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border border-cyan-500/40 shadow mt-1 whitespace-nowrap flex items-center gap-1">
                          {bus.identifier}
                          <span className={`px-1 py-0 rounded text-[8px] ${
                            bus.eta_minutes <= 5 ? 'bg-emerald-500/30 text-emerald-300' : 'bg-blue-500/30 text-blue-300'
                          }`}>
                            ~{bus.eta_minutes}m
                          </span>
                        </div>
                      </div>
                    </Marker>
                  ))
                )}
              </>
            )}
          </Map>

          {/* Floating Bus Live GPS Tracking HUD on Map */}
          {activeTab === 'ROUTE_PLANNER' && selectedBus && (
            <div className="absolute bottom-6 left-6 bg-zinc-950/90 backdrop-blur-md px-4 py-3 rounded-2xl border border-zinc-800 shadow-2xl z-20 space-y-2 max-w-sm">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {isBusActive ? (
                    <>
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
                      <span className="text-xs font-bold text-emerald-400 font-mono flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5" /> LIVE GPS: ACTIVE
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-lg shadow-rose-500/50"></span>
                      <span className="text-xs font-bold text-rose-400 font-mono flex items-center gap-1.5">
                        <PowerOff className="w-3.5 h-3.5" /> BUS {selectedBus.status} (INACTIVE)
                      </span>
                    </>
                  )}
                </div>

                <span className="text-[10px] font-mono text-zinc-400">
                  {selectedBus.identifier}
                </span>
              </div>

              {isBusActive ? (
                <div className="space-y-1.5 pt-0.5">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-zinc-400">Live GPS Coordinates:</span>
                    <span className="text-cyan-400 font-bold">{livePos.lat.toFixed(5)}, {livePos.lon.toFixed(5)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-zinc-400">Current Velocity:</span>
                    <span className="text-emerald-400 font-bold">{isBusActive ? liveSpeed : selectedBus.speed_kmh} km/h</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-zinc-400">Occupancy:</span>
                    <span className={`font-bold ${
                      (selectedBus.occupancy / (selectedBus.capacity || 45)) > 0.85
                        ? 'text-rose-400'
                        : (selectedBus.occupancy / (selectedBus.capacity || 45)) > 0.6
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                    }`}>
                      {selectedBus.occupancy}/{selectedBus.capacity || 45} pax ({Math.round((selectedBus.occupancy / (selectedBus.capacity || 45)) * 100)}%)
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-zinc-400">Next Destination:</span>
                    <span className="text-zinc-200 font-bold truncate max-w-[160px]">{selectedBus.next_stop?.name || 'En Route'}</span>
                  </div>
                  <div className="text-[9px] font-mono text-zinc-500 pt-0.5">
                    🛰️ Live telemetry auto-refreshing every 3s from digital twin
                  </div>
                </div>
              ) : (
                <div className="p-2.5 rounded-xl bg-rose-950/40 border border-rose-900/50 text-[11px] font-mono text-rose-300 space-y-1">
                  <div className="font-bold flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-400" /> Vehicle Not in Active Service
                  </div>
                  <div className="text-[10px] text-rose-400/80">
                    Status is <b>{selectedBus.status}</b>. Real-time route telemetry is suspended until vehicle is marked ACTIVE.
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Floating Map Navigation & Zoom Controls */}
          <div className="absolute bottom-6 right-6 z-20 flex flex-col gap-1.5 font-mono shadow-2xl">
            <button
              onClick={() => mapRef.current?.zoomIn({ duration: 300 })}
              className="w-9 h-9 bg-white/95 dark:bg-zinc-900/95 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-xl border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-lg font-bold transition-all shadow-lg cursor-pointer hover:border-blue-500 dark:hover:border-cyan-500 active:scale-95"
              title="Zoom In (+)"
              aria-label="Zoom In"
            >
              +
            </button>
            <button
              onClick={() => mapRef.current?.zoomOut({ duration: 300 })}
              className="w-9 h-9 bg-white/95 dark:bg-zinc-900/95 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-xl border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-lg font-bold transition-all shadow-lg cursor-pointer hover:border-blue-500 dark:hover:border-cyan-500 active:scale-95"
              title="Zoom Out (−)"
              aria-label="Zoom Out"
            >
              −
            </button>
            <button
              onClick={resetNavigatorMapView}
              className="px-2.5 h-9 bg-white/95 dark:bg-zinc-900/95 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-blue-600 dark:hover:text-cyan-300 rounded-xl border border-zinc-200 dark:border-zinc-700 flex items-center justify-center gap-1 text-[11px] font-bold transition-all shadow-lg cursor-pointer hover:border-blue-500 dark:hover:border-cyan-500 active:scale-95"
              title="Reset View to City Overview"
              aria-label="Reset View"
            >
              <span>⌖</span>
              <span>Reset</span>
            </button>
          </div>

          {/* Bus Tracker Auto-Refresh Indicator */}
          {activeTab === 'BUS_TRACKER' && trackerStopId && (
            <div className="absolute bottom-4 left-4 bg-zinc-950/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-zinc-800 text-[10px] font-mono text-zinc-400 flex items-center gap-1.5 z-20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Auto-refreshing every 10s
            </div>
          )}
          </div>
        </div>
      </div>

      {/* Emergency SOS Button — always visible on Navigator */}
      <EmergencySOS />
    </div>
  );
}

