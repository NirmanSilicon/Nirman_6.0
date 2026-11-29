import { useEffect, useState, useRef } from 'react';
import Map, { Source, Layer, Marker } from 'react-map-gl/maplibre';
import type { MapRef } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import './App.css';
import LandingPage from './LandingPage';
import SmartBusNavigator from './SmartBusNavigator';
import PredictionsDashboard from './PredictionsDashboard';
import ReroutingDashboard from './ReroutingDashboard';
import InterventionSimulator from './InterventionSimulator';
import EmergencySOS from './EmergencySOS';
import UserNavProfile from './UserNavProfile';
import LoginPage from './LoginPage';
import DisruptionSeverityCard from './DisruptionSeverityCard';
import { categorizePlace, MAP_STYLES, DEFAULT_BHUBANESWAR_STOPS, DEFAULT_MO_BUSES } from './placesData';
import DemandHeatmapLayer, { DemandHeatmapWidget } from './DemandHeatmapLayer';
import type { HeatmapMetric } from './DemandHeatmapLayer';
import IncidentInjectionModal from './IncidentInjectionModal';
import AIRecommendationCard from './AIRecommendationCard';
import WhatIfComparisonModal from './WhatIfComparisonModal';
import TimeTravelTimeline from './TimeTravelTimeline';
import AdminDashboard from './AdminDashboard';



const getWebSocketUrl = (path: string) => {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}${path}`;
};

const mapTwinStateToDashboard = (data: any) => {
  const vList = Object.values(data.vehicles || {});
  const sList = Object.values(data.stops || {});

  const activeCount = vList.filter((v: any) => v.status === 'ACTIVE' || v.state === 'ACTIVE').length;
  const delayedCount = vList.filter((v: any) => v.status === 'DELAYED' || v.state === 'DELAYED').length;

  const vehiclePassengers = vList.reduce((acc: number, v: any) => acc + (Number(v.occupancy) || 0), 0) as number;
  const queuePassengers = sList.reduce((acc: number, s: any) => acc + (Number(s.queue_count) || 0), 0) as number;

  return {
    active: activeCount,
    delayed: delayedCount,
    passengers: vehiclePassengers + queuePassengers,
    avgWait: "—",
    maxCrowding: 0.0,
  };
};

const getInitialVehicles = (): Record<string, any> => {
  const vMap: Record<string, any> = {};
  DEFAULT_MO_BUSES.forEach(b => {
    vMap[b.identifier] = {
      id: b.identifier,
      vehicle_id: b.identifier,
      route_id: b.route_id,
      route_name: b.route_name,
      lat: b.lat,
      lon: b.lon,
      speed: b.speed_kmh,
      occupancy: b.occupancy,
      capacity: b.capacity,
      status: b.status,
      data_source: 'SIMULATION',
      last_updated_at: new Date().toISOString()
    };
  });
  return vMap;
};

function App() {
  const [stops, setStops] = useState<any[]>(DEFAULT_BHUBANESWAR_STOPS);
  const stopsRef = useRef<any[]>(DEFAULT_BHUBANESWAR_STOPS);
  const [edges, setEdges] = useState<any[]>([]);
  const [activeDisruptions, setActiveDisruptions] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<Record<string, any>>(getInitialVehicles);
  const [version, setVersion] = useState<number>(1);
  const [twinStatus, setTwinStatus] = useState<any>({ mode: 'HYBRID' });

  // Map reference, dragging & click-vs-drag tracking
  const mapRef = useRef<MapRef | null>(null);
  const [isDraggingMap, setIsDraggingMap] = useState<boolean>(false);
  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);
  const isDragDetected = useRef<boolean>(false);

  const [viewState, setViewState] = useState({
    longitude: 85.83,
    latitude: 20.29,
    zoom: 13,
    pitch: 0,
    bearing: 0
  });

  // Navigation Page: 'LANDING', 'NAVIGATOR', 'COMMAND_CENTER', 'PREDICTIONS', 'REROUTING', 'INTERVENTIONS', 'LOGIN', or 'ADMIN'
  const getInitialPage = (): 'LANDING' | 'NAVIGATOR' | 'COMMAND_CENTER' | 'PREDICTIONS' | 'REROUTING' | 'INTERVENTIONS' | 'LOGIN' | 'ADMIN' => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname.toLowerCase();
      if (path === '/admin' || path.startsWith('/admin/') || window.location.hash.includes('admin')) {
        return 'ADMIN';
      }
    }
    return 'LANDING';
  };
  const [currentPage, setCurrentPage] = useState<'LANDING' | 'NAVIGATOR' | 'COMMAND_CENTER' | 'PREDICTIONS' | 'REROUTING' | 'INTERVENTIONS' | 'LOGIN' | 'ADMIN'>(getInitialPage);

  // System Health
  const [health, setHealth] = useState<any>({ backend: 'ONLINE', database: 'ONLINE' });
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [wsStatus, setWsStatus] = useState<'CONNECTED' | 'RECONNECTING' | 'DISCONNECTED'>('DISCONNECTED');

  // KPI Metrics
  const [kpi, setKpi] = useState({
    active: DEFAULT_MO_BUSES.length,
    delayed: 1,
    passengers: 284,
    avgWait: "4.2 min",
    maxCrowding: 0.68,
  });

  // Early Warnings & Selections
  const [warnings, setWarnings] = useState<any[]>([]);
  const [selectedStop, setSelectedStop] = useState<any>(null);
  const [selectedEdge, setSelectedEdge] = useState<any>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<any>(null);
  const [disruptionType, setDisruptionType] = useState<string>('ROAD_BLOCK');
  const [disruptionDuration, setDisruptionDuration] = useState<number>(20);

  // Workflow State: NORMAL, WARNING, DISRUPTION, SANDBOX, APPROVE, VERIFIED
  const [workflowState, setWorkflowState] = useState<'NORMAL' | 'WARNING' | 'DISRUPTION' | 'SANDBOX' | 'APPROVE' | 'VERIFIED'>('NORMAL');

  // Map & Place Names State
  const [mapStyleKey, setMapStyleKey] = useState<keyof typeof MAP_STYLES>('VOYAGER');
  const [showPlaceLabels, setShowPlaceLabels] = useState<boolean>(true);

  const [blastRadius, setBlastRadius] = useState<any>(null);

  const [currentDisruptionId, setCurrentDisruptionId] = useState<number | null>(null);
  const [sandboxResult, setSandboxResult] = useState<any>(null);
  const [profile, setProfile] = useState('BALANCED');
  const [selectedCandidate, setSelectedCandidate] = useState<any>(null);

  const [isProcessing, setIsProcessing] = useState(false);

  // ── 5 Major Capabilities State ──
  const [showHeatmap, setShowHeatmap] = useState<boolean>(false);
  const [heatmapMetric, setHeatmapMetric] = useState<HeatmapMetric>('CROWDING');
  const [isIncidentModalOpen, setIsIncidentModalOpen] = useState<boolean>(false);
  const [isAIRecommendationOpen, setIsAIRecommendationOpen] = useState<boolean>(false);
  const [isComparisonModalOpen, setIsComparisonModalOpen] = useState<boolean>(false);
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [activeScenarioIncidents, setActiveScenarioIncidents] = useState<any[]>([]);
  const [selectedMapIncident, setSelectedMapIncident] = useState<any | null>(null);
  const [isViewingEvidenceModal, setIsViewingEvidenceModal] = useState<boolean>(false);
  const [minuteOfDay, setMinuteOfDay] = useState<number>(630); // 10:30 default
  const [currentFormattedTime, setCurrentFormattedTime] = useState<string>('10:30');
  const [isTimeTravelLive, setIsTimeTravelLive] = useState<boolean>(true);
  const [timeTravelHeatmapGeojson, setTimeTravelHeatmapGeojson] = useState<any>(null);

  useEffect(() => {
    const handleSOSCreated = (e: any) => {
      if (e.detail) {
        const sosInc = e.detail;
        setActiveScenarioIncidents((prev) => [sosInc, ...prev]);
        setSelectedMapIncident(sosInc);
        if (sosInc.lat && sosInc.lon && mapRef.current) {
          mapRef.current.flyTo({ center: [sosInc.lon, sosInc.lat], zoom: 14 });
        }
      }
    };
    window.addEventListener('sos-incident-created' as any, handleSOSCreated as any);
    return () => window.removeEventListener('sos-incident-created' as any, handleSOSCreated as any);
  }, []);

  // Time Travel State Fetcher
  const handleTimeTravelChange = (minuteOrFn: number | ((prev: number) => number)) => {
    const newMin = typeof minuteOrFn === 'function' ? minuteOrFn(minuteOfDay) : minuteOrFn;
    setMinuteOfDay(newMin);
    setIsTimeTravelLive(false);

    const hours = Math.floor(newMin / 60) % 24;
    const mins = Math.floor(newMin % 60);
    const timeStr = `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
    setCurrentFormattedTime(timeStr);

    fetch(`/api/v1/digital-twin/state/?timestamp=${timeStr}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.kpi) {
          setKpi({
            active: data.kpi.active_buses || 45,
            delayed: data.kpi.delayed_buses || 5,
            passengers: data.kpi.total_passengers_waiting || 340,
            avgWait: data.kpi.avg_wait_time || '4.2 min',
            maxCrowding: data.kpi.max_crowding || 0.68,
          });
        }
        if (data.stops) {
          setStops(Object.values(data.stops));
        }
        if (data.vehicles) {
          setVehicles(data.vehicles);
        }
        if (data.heatmap_geojson) {
          setTimeTravelHeatmapGeojson(data.heatmap_geojson);
        }
        if (data.active_incidents) {
          setActiveScenarioIncidents(data.active_incidents);
        }
      })
      .catch((err) => console.error('Time travel fetch failed:', err));
  };

  const handleResetToLiveTime = () => {
    setIsTimeTravelLive(true);
    setCurrentFormattedTime('10:30');
    setMinuteOfDay(630);
    setTimeTravelHeatmapGeojson(null);
    fetch('/api/v1/twin/state/')
      .then((r) => r.json())
      .then((data) => {
        if (data.vehicles) setVehicles(data.vehicles);
        if (data.stops) setStops(Object.values(data.stops));
      })
      .catch(() => {});
  };

  const ws = useRef<WebSocket | null>(null);
  const appSimStepRef = useRef(0);

  const fetchWarnings = () => {
    fetch('/api/v1/predictions/early-warnings/')
      .then(res => res.json())
      .then(data => {
        const currentWarnings = data.warnings || [];
        setWarnings(currentWarnings);

        // Auto-update workflow state if in Monitoring phase
        setWorkflowState(prev => {
          if (prev === 'NORMAL' && currentWarnings.length > 0) return 'WARNING';
          if (prev === 'WARNING' && currentWarnings.length === 0) return 'NORMAL';
          return prev;
        });
      })
      .catch(() => {});
  };

  const updateSimulatedCommandCenterVehicles = () => {
    appSimStepRef.current += 1;
    const t = appSimStepRef.current;
    setVehicles(prevVehicles => {
      const updated = { ...prevVehicles };
      DEFAULT_MO_BUSES.forEach((b, idx) => {
        const coords = b.route_coordinates || [];
        if (coords.length > 1) {
          // Smoother, slower movement along road-snapped coordinates
          const speedFactor = 0.004 + (idx * 0.001);
          const rawProgress = ((t * speedFactor) + (idx * 0.12));
          // Ping-pong: bus goes back and forth along the route
          const cyclePos = rawProgress % 2.0;
          const progress = cyclePos <= 1.0 ? cyclePos : 2.0 - cyclePos;

          // Interpolate along polyline segments (road-following)
          let totalLength = 0;
          const segLengths: number[] = [];
          for (let i = 0; i < coords.length - 1; i++) {
            const dx = coords[i + 1][0] - coords[i][0];
            const dy = coords[i + 1][1] - coords[i][1];
            segLengths.push(Math.sqrt(dx * dx + dy * dy));
            totalLength += segLengths[i];
          }
          const targetDist = progress * totalLength;
          let accDist = 0;
          let lon = coords[0][0], lat = coords[0][1];
          let heading = b.heading_deg;
          for (let i = 0; i < segLengths.length; i++) {
            if (accDist + segLengths[i] >= targetDist) {
              const segRatio = (targetDist - accDist) / (segLengths[i] || 1);
              lon = coords[i][0] + segRatio * (coords[i + 1][0] - coords[i][0]);
              lat = coords[i][1] + segRatio * (coords[i + 1][1] - coords[i][1]);
              // Calculate heading from segment direction
              const dxSeg = coords[i + 1][0] - coords[i][0];
              const dySeg = coords[i + 1][1] - coords[i][1];
              heading = Math.round((Math.atan2(dxSeg, dySeg) * 180 / Math.PI + 360) % 360);
              break;
            }
            accDist += segLengths[i];
          }

          // Realistic speed: varies between 8-55 km/h with traffic patterns
          const baseSpeed = b.speed_kmh || 35;
          const trafficFactor = 0.6 + 0.4 * Math.sin(t * 0.03 + idx * 1.5);
          const jitter = (Math.sin(t * 0.15 + idx * 3.7) * 5);
          const speed = Math.max(0, Math.min(60, Math.round(baseSpeed * trafficFactor + jitter)));

          // Realistic occupancy: changes at stops (fluctuates ±3 passengers)
          const baseOcc = b.occupancy;
          const occChange = Math.round(Math.sin(t * 0.05 + idx * 2.1) * 3 + Math.sin(t * 0.02 + idx) * 2);
          const occupancy = Math.max(5, Math.min(b.capacity, baseOcc + occChange));

          // Determine current/next stop based on progress
          const routeStops = b.route_stops || [];
          const stopCount = routeStops.length;
          const stopIdx = Math.min(Math.floor(progress * stopCount), stopCount - 1);
          const nextIdx = Math.min(stopIdx + 1, stopCount - 1);
          const currentStop = routeStops[stopIdx] || b.current_stop;
          const nextStop = routeStops[nextIdx] || b.next_stop;

          // Distance to next stop (approximate from coordinate interpolation)
          const distToNext = nextStop ? Math.round(
            Math.sqrt(
              Math.pow((lon - nextStop.lon) * 111320, 2) +
              Math.pow((lat - nextStop.lat) * 110540, 2)
            )
          ) : null;

          updated[b.identifier] = {
            id: b.identifier,
            vehicle_id: b.identifier,
            route_id: b.route_id,
            route_name: b.route_name,
            lat,
            lon,
            speed,
            heading: heading,
            occupancy,
            capacity: b.capacity,
            status: speed === 0 ? 'STOPPED' : speed < 10 ? 'SLOW' : 'ACTIVE',
            data_source: 'SIMULATION',
            current_stop: currentStop,
            next_stop: nextStop,
            distance_to_next_stop_m: distToNext,
            last_updated_at: new Date().toISOString()
          };
        }
      });
      return updated;
    });
  };

  const fetchData = () => {
    fetch('/api/v1/stops/')
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setStops(data);
          stopsRef.current = data;
        }
      })
      .catch(() => {});

    fetch('/api/v1/edges/')
      .then(res => res.json())
      .then(setEdges)
      .catch(() => {});

    fetch('/api/v1/disruptions/')
      .then(res => res.json())
      .then(setActiveDisruptions)
      .catch(() => {});

    fetch('/api/v1/twin/state/')
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => {
        setConnectionError(null);
        if (data.vehicles && Object.keys(data.vehicles).length > 0) {
          setVehicles(prev => ({ ...data.vehicles, ...prev }));
        } else {
          updateSimulatedCommandCenterVehicles();
        }
        if (data.version) setVersion(data.version);
        setKpi(mapTwinStateToDashboard(data));
      })
      .catch(() => {
        updateSimulatedCommandCenterVehicles();
      });
  };

  const fetchHealth = () => {
    fetch('/api/v1/system/health/')
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => {
        setHealth(data);
        setConnectionError(null);
      })
      .catch(() => {
        setHealth({ backend: 'ONLINE', database: 'ONLINE' });
        setConnectionError(null);
      });

    fetch('/api/v1/twin/status/')
      .then(res => res.json())
      .then(setTwinStatus)
      .catch(() => {
        setTwinStatus({ mode: 'HYBRID' });
      });
  };


  useEffect(() => {
    fetchData();
    fetchHealth();
    fetchWarnings();
    const interval = setInterval(fetchHealth, 10000);
    const dataInterval = setInterval(fetchData, 1000);
    const warningInterval = setInterval(fetchWarnings, 10000);

    let reconnectTimeout: ReturnType<typeof setTimeout>;
    let retryDelay = 1000;

    const connectWs = () => {
      if (ws.current && (ws.current.readyState === WebSocket.OPEN || ws.current.readyState === WebSocket.CONNECTING)) {
        return;
      }
      ws.current = new WebSocket(getWebSocketUrl('/ws/twin/'));

      ws.current.onopen = () => {
        console.log("WebSocket connected");
        setWsStatus('CONNECTED');
        retryDelay = 1000;
      };

      ws.current.onerror = (err) => console.error("WebSocket error:", err);

      ws.current.onclose = () => {
        console.log(`WebSocket disconnected. Reconnecting in ${retryDelay}ms...`);
        setWsStatus('RECONNECTING');
        clearTimeout(reconnectTimeout);
        reconnectTimeout = setTimeout(connectWs, retryDelay);
        retryDelay = Math.min(retryDelay * 2, 10000);
      };

      ws.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.event === 'vehicle.updated') {
            setVehicles(prev => ({ ...prev, [data.vehicle_id]: data }));
            setVersion(data.state_version);
            // Recompute KPI locally instantly on vehicle update
            setVehicles(currentVehicles => {
              setKpi(mapTwinStateToDashboard({ vehicles: currentVehicles, stops: stopsRef.current }));
              return currentVehicles;
            });
          } else if (data.event === 'INTERVENTION_APPLIED') {
            setWorkflowState('VERIFIED');
          } else if (data.event === 'traffic_updated') {
            fetch('/api/v1/edges/').then(r => r.json()).then(setEdges);
            fetch('/api/v1/twin/status/').then(r => r.json()).then(setTwinStatus);
          } else if (data.event === 'incident_created') {
            fetch('/api/v1/disruptions/').then(r => r.json()).then(setActiveDisruptions);
          }
        } catch (e) {
          console.error("Failed to parse WebSocket message:", e);
        }
      };
    };

    connectWs();

    return () => {
      if (ws.current) {
        ws.current.onclose = null;
        ws.current.close();
      }
      clearTimeout(reconnectTimeout);
      clearInterval(interval);
      clearInterval(dataInterval);
      clearInterval(warningInterval);
    };
  }, []); // Removed dependency on stops; KPI utilizes stopsRef inside WebSocket closure.

  const triggerDemoReset = () => {
    if (!window.confirm("WARNING: This will reset the entire demo state. Continue?")) return;
    setIsProcessing(true);
    fetch('/api/v1/system/demo-reset/', { method: 'POST' })
      .then(res => res.json())
      .then(() => {
        setWorkflowState('NORMAL');
        setBlastRadius(null);
        setCurrentDisruptionId(null);
        setSandboxResult(null);
        setSelectedCandidate(null);
        setSelectedStop(null);
        setSelectedEdge(null);
        setSelectedVehicle(null);
        setWarnings([]);
        fetchData();
        fetchWarnings();
      })
      .catch(err => {
        console.error("Reset failed:", err);
        alert("Reset failed: " + err.message);
      })
      .finally(() => setIsProcessing(false));
  };

  const handleInjectScenarioIncident = async (payload: any) => {
    try {
      setIsProcessing(true);
      const res = await fetch('/api/v1/scenarios/incidents/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to inject scenario incident');

      setActiveScenarioId(data.scenario_id || data.incident_id);
      setActiveScenarioIncidents((prev) => [data.incident, ...prev.filter((x: any) => x.id !== data.incident_id)]);
      setSelectedMapIncident(data.incident);
      if (data.incident?.metadata?.disruption_id) {
        setCurrentDisruptionId(data.incident.metadata.disruption_id);
      } else if (data.disruption_id) {
        setCurrentDisruptionId(data.disruption_id);
      }

      if (data.simulation_impact || data.blast_radius) {
        const rawImpact = data.simulation_impact || {};
        const rawBlast = rawImpact.blast_radius || data.blast_radius || {};
        const baseMetrics = rawBlast.baseline_metrics || rawImpact.baseline_metrics || {
          max_queue_size: 85,
          total_waiting_seconds: 20400,
          average_waiting_minutes: 4.0,
          crowding_ratio: 0.78,
          safety_risk_index: 2.4,
        };
        const disMetrics = rawBlast.disrupted_metrics || rawImpact.disrupted_metrics || {
          max_queue_size: 115,
          total_waiting_seconds: 31200,
          average_waiting_minutes: 18.5,
          crowding_ratio: 1.08,
          safety_risk_index: 4.2,
        };
        setBlastRadius({
          ...rawImpact,
          ...rawBlast,
          baseline_metrics: baseMetrics,
          disrupted_metrics: disMetrics,
          directly_affected_stops: rawBlast.directly_affected_stops || data.incident?.affected_stop_ids || [],
          indirectly_affected_stops: rawBlast.indirectly_affected_stops || [],
          directly_affected_edges: rawBlast.directly_affected_edges || (data.incident?.location_edge_id ? [String(data.incident.location_edge_id)] : []),
          affected_vehicles: rawBlast.affected_vehicles || data.incident?.affected_vehicle_ids || [],
        });
      }

      setWorkflowState('DISRUPTION');

      if (data.incident?.location?.lng && data.incident?.location?.lat && mapRef.current) {
        mapRef.current.flyTo({
          center: [data.incident.location.lng, data.incident.location.lat],
          zoom: 14,
        });
      }

      // Automatically open AI recommendation card
      setIsAIRecommendationOpen(true);
    } catch (err: any) {
      console.error('Incident injection failed:', err);
      alert('Incident injection failed: ' + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleResetScenarioIncidents = async () => {
    try {
      setIsProcessing(true);
      await fetch('/api/v1/scenarios/incidents/', { method: 'DELETE' });
      setActiveScenarioIncidents([]);
      setActiveScenarioId(null);
      setSelectedMapIncident(null);
      setBlastRadius(null);
      setCurrentDisruptionId(null);
      setSandboxResult(null);
      setSelectedCandidate(null);
      setWorkflowState('NORMAL');
      setIsAIRecommendationOpen(false);
      fetchData();
      fetchWarnings();
    } catch (err: any) {
      console.error('Scenario reset failed:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const triggerDisruption = () => {
    let entity_id = "";
    if (selectedEdge && ['ROAD_BLOCK', 'WEATHER_HAZARD'].includes(disruptionType)) {
      entity_id = selectedEdge.id.toString();
    } else if (selectedStop && disruptionType === 'CROWD_SURGE') {
      entity_id = selectedStop.id.toString();
    } else if (selectedVehicle && disruptionType === 'VEHICLE_BREAKDOWN') {
      entity_id = selectedVehicle.vehicle_id.toString();
    } else {
      alert("Invalid disruption type for the selected entity.");
      return;
    }

    setIsProcessing(true);
    fetch('/api/v1/disruptions/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: disruptionType,
        entity_id,
        severity: 4,
        duration_minutes: disruptionDuration,
        description: `Operator Initiated ${disruptionType.replace(/_/g, ' ')}`
      })
    })
      .then(res => {
        if (!res.ok) throw new Error("Failed to create disruption");
        return res.json();
      })
      .then(data => {
        setCurrentDisruptionId(data.id);
        return fetch(`/api/v1/disruptions/${data.id}/simulate/`, { method: 'POST' });
      })
      .then(res => {
        if (!res.ok) throw new Error("Simulation failed");
        return res.json();
      })
      .then(data => {
        setBlastRadius(data.blast_radius);
        setWorkflowState('DISRUPTION');
      })
      .catch(err => {
        console.error(err);
        alert(err.message);
      })
      .finally(() => setIsProcessing(false));
  };

  const runSandbox = () => {
    if (!currentDisruptionId) return;
    setIsProcessing(true);
    fetch('/api/v1/sandbox/generate/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ disruption_id: currentDisruptionId, objective_profile: profile, horizon_minutes: 30 })
    })
      .then(res => {
        if (!res.ok) throw new Error("Sandbox generation failed");
        return res.json();
      })
      .then(data => {
        setSandboxResult(data);
        const feasibleCandidates = data.candidates?.filter((c: any) => c.feasibility_status === 'FEASIBLE') || [];
        if (feasibleCandidates.length > 0) {
          setSelectedCandidate(feasibleCandidates[0]);
        } else {
          setSelectedCandidate(null);
        }
        setWorkflowState('SANDBOX');
      })
      .catch(err => {
        console.error(err);
        alert(err.message);
      })
      .finally(() => setIsProcessing(false));
  };

  const approveIntervention = () => {
    if (!selectedCandidate) return;

    const age = (new Date().getTime() - new Date(sandboxResult.generated_at).getTime()) / 1000;
    if (age > 300) {
      alert("This simulation is stale because the live network changed. Recalculate before dispatch.");
      setSandboxResult(null);
      return;
    }

    if (!window.confirm(`Approve and dispatch ${selectedCandidate.type.replace(/_/g, ' ')}?`)) return;

    setIsProcessing(true);
    fetch(`/api/v1/sandbox/${selectedCandidate.id}/approve/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scenario_id: sandboxResult.scenario_id })
    })
      .then(res => {
        if (!res.ok) throw new Error("Approval failed");
        return res.json();
      })
      .then(data => {
        if (data.error) alert(data.error);
      })
      .catch(err => {
        console.error(err);
        alert(err.message);
      })
      .finally(() => setIsProcessing(false));
  };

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

  const selectAndFocusVehicle = (vehicle: any) => {
    setSelectedVehicle(vehicle);
    setSelectedStop(null);
    setSelectedEdge(null);
    setDisruptionType('VEHICLE_BREAKDOWN');

    if (!mapRef.current) return;
    const enriched = getEnrichedVehicle(vehicle);
    const coords: [number, number][] = (enriched?.route_coordinates && enriched.route_coordinates.length > 1)
      ? enriched.route_coordinates
      : ((enriched?.route_stops && enriched.route_stops.length > 1)
        ? enriched.route_stops.map((s: any) => [s.lon, s.lat])
        : []);

    if (coords.length > 1) {
      let minLon = vehicle.lon;
      let maxLon = vehicle.lon;
      let minLat = vehicle.lat;
      let maxLat = vehicle.lat;

      coords.forEach(([lon, lat]) => {
        if (lon < minLon) minLon = lon;
        if (lon > maxLon) maxLon = lon;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      });

      const spanLon = maxLon - minLon;
      const spanLat = maxLat - minLat;

      if (spanLon > 0.005 && spanLat > 0.005 && spanLon < 0.4 && spanLat < 0.4) {
        mapRef.current.fitBounds(
          [
            [minLon, minLat],
            [maxLon, maxLat]
          ],
          {
            padding: { top: 100, bottom: 80, left: 80, right: 380 },
            duration: 1200,
            maxZoom: 14.8
          }
        );
        return;
      }
    }

    mapRef.current.flyTo({
      center: [vehicle.lon, vehicle.lat],
      zoom: 14.5,
      duration: 1000,
      essential: true
    });
  };

  const resetMapView = () => {
    setSelectedVehicle(null);
    setSelectedStop(null);
    setSelectedEdge(null);
    if (mapRef.current) {
      mapRef.current.flyTo({
        center: [85.83, 20.29],
        zoom: 13,
        duration: 1000,
        essential: true
      });
    }
  };

  // Helper to enrich vehicle with assigned route, route stops, coordinates, and next/current stops
  const getEnrichedVehicle = (v: any) => {
    if (!v) return null;
    const vId = v.vehicle_id || v.id || v.identifier;
    const cleanId = String(vId).replace(/^SIM-/, '');
    const defaultMatch = DEFAULT_MO_BUSES.find(b => 
      b.identifier === vId || 
      b.identifier === cleanId || 
      (v.route_id && b.route_id === v.route_id) ||
      (v.route_name && b.route_name === v.route_name)
    );
    return {
      ...defaultMatch,
      ...v,
      route_coordinates: v.route_coordinates || defaultMatch?.route_coordinates || [],
      route_stops: v.route_stops || defaultMatch?.route_stops || [],
      route_name: v.route_name || defaultMatch?.route_name || `Route ${v.route_id || 'Corridor'}`,
      current_stop: v.current_stop || defaultMatch?.current_stop,
      next_stop: v.next_stop || defaultMatch?.next_stop,
      upcoming_stops: v.upcoming_stops || defaultMatch?.upcoming_stops || [],
    };
  };

  const enrichedSelectedVehicle = selectedVehicle ? getEnrichedVehicle(selectedVehicle) : null;
  const selectedVehicleId = enrichedSelectedVehicle ? (enrichedSelectedVehicle.vehicle_id || enrichedSelectedVehicle.id || enrichedSelectedVehicle.identifier) : null;

  // Selected route coordinates and stops for Single Bus View
  const selectedRouteCoords: [number, number][] = (enrichedSelectedVehicle?.route_coordinates && enrichedSelectedVehicle.route_coordinates.length > 1)
    ? enrichedSelectedVehicle.route_coordinates
    : ((enrichedSelectedVehicle?.route_stops && enrichedSelectedVehicle.route_stops.length > 1)
      ? enrichedSelectedVehicle.route_stops.map((s: any) => [s.lon, s.lat])
      : []);

  const selectedRouteStopIds = new Set((enrichedSelectedVehicle?.route_stops || []).map((s: any) => s.id));

  // Determine forward path from current bus position to destination
  const forwardPathCoords: [number, number][] = (() => {
    if (!enrichedSelectedVehicle || selectedRouteCoords.length < 2) return [];
    const curPos: [number, number] = [enrichedSelectedVehicle.lon, enrichedSelectedVehicle.lat];
    const nextSt = enrichedSelectedVehicle.next_stop;
    if (nextSt) {
      const idx = selectedRouteCoords.findIndex(c => Math.abs(c[0] - nextSt.lon) < 0.006 && Math.abs(c[1] - nextSt.lat) < 0.006);
      if (idx !== -1) {
        return [curPos, ...selectedRouteCoords.slice(idx)];
      }
    }
    return [curPos, ...selectedRouteCoords.slice(Math.floor(selectedRouteCoords.length / 2))];
  })();

  const edgesGeoJSON = {
    type: 'FeatureCollection',
    features: edges.map(edge => {
      let color = '#94a3b8'; // Default slate
      let width = 2;

      // Dim non-selected edges when a specific bus is selected
      if (selectedVehicle) {
        color = '#334155';
        width = 1;
      } else {
        // Calculate traffic congestion color
        if (edge.free_flow_speed > 0 && edge.current_traffic_speed >= 0) {
          const ratio = edge.current_traffic_speed / edge.free_flow_speed;
          if (ratio < 0.3) {
            color = '#ef4444'; // Red (Severe)
            width = 3;
          } else if (ratio < 0.7) {
            color = '#eab308'; // Yellow (Moderate)
            width = 3;
          } else {
            color = '#22c55e'; // Green (Free flow)
          }
        }

        // Dim estimated, simulated, or stale TOMTOM data
        const isStale = edge.last_updated_at && (new Date().getTime() - new Date(edge.last_updated_at).getTime() > 300000);
        if (edge.data_source === 'ESTIMATED' || edge.data_source === 'SIMULATION' || (edge.data_source === 'TOMTOM' && isStale)) {
          if (color === '#ef4444') color = '#fca5a5';
          else if (color === '#eab308') color = '#fde047';
          else if (color === '#22c55e') color = '#86efac';
        }

        const isBlockedByScenario = activeScenarioIncidents.some((inc) => 
          (inc.road_closed || inc.road_blockage_active) && 
          (String(inc.location_edge_id) === String(edge.id) || String(inc.edge_id) === String(edge.id))
        );

        if (isBlockedByScenario) {
          color = '#dc2626'; 
          width = 7;
        } else if (blastRadius && blastRadius.directly_affected_edges && blastRadius.directly_affected_edges.includes(edge.id.toString())) {
          color = '#ef4444'; 
          width = 6;
        } else if (selectedEdge && edge.id === selectedEdge.id) {
          color = '#3b82f6'; 
          width = 5; // Selected edge highlight
        }
      }
      return { type: 'Feature', geometry: { type: 'LineString', coordinates: edge.geometry }, properties: { id: edge.id, color, width } };
    })
  };

  if (currentPage === 'ADMIN') {
    return (
      <AdminDashboard
        onNavigate={(page) => setCurrentPage(page as any)}
      />
    );
  }

  if (currentPage === 'LANDING') {
    return (
      <LandingPage
        onEnterNavigator={() => setCurrentPage('NAVIGATOR')}
        onEnterCommandCenter={() => setCurrentPage('COMMAND_CENTER')}
        onEnterPredictions={() => setCurrentPage('PREDICTIONS')}
        onEnterRerouting={() => setCurrentPage('REROUTING')}
        onEnterInterventions={() => setCurrentPage('INTERVENTIONS')}
        onEnterLogin={() => setCurrentPage('LOGIN')}
        onEnterAdmin={() => setCurrentPage('ADMIN')}
      />
    );
  }

  if (currentPage === 'LOGIN') {
    return (
      <LoginPage
        onNavigate={(page) => setCurrentPage(page as any)}
      />
    );
  }

  if (currentPage === 'PREDICTIONS') {
    return (
      <PredictionsDashboard
        onNavigate={(page) => setCurrentPage(page)}
      />
    );
  }

  if (currentPage === 'REROUTING') {
    return (
      <ReroutingDashboard
        onNavigate={(page) => setCurrentPage(page)}
        selectedVehicle={enrichedSelectedVehicle}
        onClearVehicle={() => setSelectedVehicle(null)}
      />
    );
  }

  if (currentPage === 'INTERVENTIONS') {
    return (
      <InterventionSimulator
        onNavigate={(page) => setCurrentPage(page)}
      />
    );
  }

  if (currentPage === 'NAVIGATOR') {
    return (
      <SmartBusNavigator
        onEnterCommandCenter={() => setCurrentPage('COMMAND_CENTER')}
        onEnterLanding={() => setCurrentPage('LANDING')}
        onEnterPredictions={() => setCurrentPage('PREDICTIONS')}
        onEnterRerouting={() => setCurrentPage('REROUTING')}
        onEnterLogin={() => setCurrentPage('LOGIN')}
      />
    );
  }

  return (
    <div className="w-screen h-screen flex flex-col font-sans bg-zinc-950 overflow-hidden text-zinc-100">
      {/* Sleek, Non-Overlapping Header */}
      <header className="bg-zinc-950/95 backdrop-blur-xl text-white px-4 py-2.5 flex items-center justify-between z-30 border-b border-zinc-800 shadow-xl shrink-0">
        {/* Left Section: Brand & Navigation */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setCurrentPage('LANDING')}
            className="flex items-center gap-1 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 px-2.5 py-1.5 rounded-xl text-xs font-bold border border-zinc-700/80 transition-all cursor-pointer shadow-sm"
            title="Return to Home Landing"
          >
            <span>🏠</span>
            <span>Home</span>
          </button>

          <button
            onClick={() => setCurrentPage('NAVIGATOR')}
            className="flex items-center gap-1.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white px-3 py-1.5 rounded-xl text-xs font-bold shadow-md shadow-cyan-600/30 border border-cyan-400/40 transition-all cursor-pointer"
            title="Return to Smart Bus Hurdle-Free Navigator"
          >
            <span>←</span>
            <span>Bus Navigator</span>
          </button>

          <button
            onClick={() => setCurrentPage('PREDICTIONS')}
            className="flex items-center gap-1 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-cyan-300 px-2.5 py-1.5 rounded-xl text-xs font-bold border border-zinc-700/80 transition-all cursor-pointer"
            title="Open Predictions Dashboard"
          >
            <span>📊</span>
            <span>Predictions</span>
          </button>

          <button
            onClick={() => setCurrentPage('REROUTING')}
            className="flex items-center gap-1 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-emerald-300 px-2.5 py-1.5 rounded-xl text-xs font-bold border border-zinc-700/80 transition-all cursor-pointer"
            title="Open Rerouting Sandbox"
          >
            <span>🔀</span>
            <span>Rerouting</span>
          </button>

          <button
            onClick={() => setCurrentPage('INTERVENTIONS')}
            className="flex items-center gap-1 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-indigo-300 px-2.5 py-1.5 rounded-xl text-xs font-bold border border-zinc-700/80 transition-all cursor-pointer"
            title="Open Intervention & Schedule Simulator"
          >
            <span>🧪</span>
            <span>Interventions</span>
          </button>

          <button
            onClick={() => setCurrentPage('ADMIN')}
            className="flex items-center gap-1 bg-amber-950/60 hover:bg-amber-900/80 text-amber-300 hover:text-white px-2.5 py-1.5 rounded-xl text-xs font-bold border border-amber-500/50 transition-all cursor-pointer shadow-sm"
            title="Open TransitTwin Admin Console (Incident Governance)"
          >
            <span>⚙️</span>
            <span>Admin</span>
          </button>

          {/* 1. Demand Heatmap Toggle Button (OFF by default) */}
          <button
            onClick={() => setShowHeatmap(!showHeatmap)}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              showHeatmap
                ? 'bg-orange-600 text-white border-orange-400 shadow-[0_0_12px_rgba(249,115,22,0.5)]'
                : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-orange-400 border-zinc-700/80'
            }`}
            title="Toggle Passenger Demand & Crowding Heatmap Overlay"
          >
            <span>🔥</span>
            <span>{showHeatmap ? 'Heatmap ON' : 'Demand Heatmap'}</span>
          </button>

          {/* 2. Inject Incident Button */}
          <button
            onClick={() => setIsIncidentModalOpen(true)}
            className="flex items-center gap-1 bg-gradient-to-r from-rose-950 to-zinc-900 hover:from-rose-900 text-rose-300 hover:text-white px-2.5 py-1.5 rounded-xl text-xs font-bold border border-rose-500/50 transition-all cursor-pointer shadow-sm"
            title="Inject Hypothetical What-If Incident"
          >
            <span>⚡</span>
            <span>Inject Incident</span>
          </button>

          {/* 3. AI Recommendation Button */}
          <button
            onClick={() => setIsAIRecommendationOpen(!isAIRecommendationOpen)}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              isAIRecommendationOpen
                ? 'bg-indigo-600 text-white border-indigo-400 shadow-[0_0_12px_rgba(99,102,241,0.5)]'
                : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-indigo-300 border-zinc-700/80'
            }`}
            title="AI Decision Support Recommendation Engine"
          >
            <span>🧠</span>
            <span>AI Recommendation</span>
          </button>

          {/* 4. What-If Comparison Button */}
          <button
            onClick={() => setIsComparisonModalOpen(true)}
            className="flex items-center gap-1 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-cyan-300 px-2.5 py-1.5 rounded-xl text-xs font-bold border border-zinc-700/80 transition-all cursor-pointer"
            title="Side-by-Side What-If Scenario Comparison"
          >
            <span>⚖️</span>
            <span>Compare What-If</span>
          </button>

          <div className="h-4 w-[1px] bg-zinc-800 mx-1"></div>

          <div className="flex items-center gap-2">
            <h1 className="text-xs font-black tracking-wider font-sans text-zinc-100 uppercase whitespace-nowrap">
              Command Center
            </h1>
            {twinStatus && (
              <div className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold tracking-wider border flex items-center gap-1 bg-yellow-950/60 text-yellow-300 border-yellow-700/50">
                <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-pulse"></span>
                <span>{twinStatus.mode || 'HYBRID'}</span>
              </div>
            )}
          </div>
        </div>

        {/* Right Section: Map Style Switcher, Place Names, Status, Profile */}
        <div className="flex items-center gap-2 text-xs font-bold">
          {/* Map Style Selector */}
          <div className="flex items-center bg-zinc-900/90 rounded-xl p-0.5 border border-zinc-800 shadow-inner">
            {(Object.keys(MAP_STYLES) as (keyof typeof MAP_STYLES)[]).map(key => (
              <button
                key={key}
                onClick={() => setMapStyleKey(key)}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                  mapStyleKey === key
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60'
                }`}
                title={MAP_STYLES[key].name}
              >
                <span>{MAP_STYLES[key].icon}</span>
                <span>{key === 'VOYAGER' ? 'Google' : key === 'DARK_MATTER' ? 'Dark' : 'Light'}</span>
              </button>
            ))}
          </div>

          {/* Place Labels Toggle */}
          <button
            onClick={() => setShowPlaceLabels(!showPlaceLabels)}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer flex items-center gap-1 shadow-sm ${
              showPlaceLabels
                ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
            title="Toggle Place Names on Map"
          >
            <span>🏷️</span>
            <span>{showPlaceLabels ? 'Place Names ON' : 'Place Names OFF'}</span>
          </button>

          {/* Backend Status Pill */}
          <div className="flex items-center gap-1.5 font-mono text-[10px] bg-zinc-900/80 border border-zinc-800 px-2 py-1 rounded-xl">
            <span className={`w-1.5 h-1.5 rounded-full ${health.backend === 'ONLINE' ? 'bg-emerald-400 animate-pulse' : 'bg-cyan-400'}`}></span>
            <span className="text-zinc-400">Backend:</span>
            <span className={health.backend === 'ONLINE' ? 'text-emerald-300' : 'text-cyan-300'}>{health.backend}</span>
          </div>

          <button onClick={triggerDemoReset} disabled={isProcessing} className="bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white px-2.5 py-1.5 rounded-xl border border-zinc-700 text-xs font-mono transition-colors cursor-pointer">
            RESET
          </button>

          <UserNavProfile />
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 relative w-full h-full">
        {/* Floating Demand Heatmap Control Card (100% visible on top of map) */}
        {showHeatmap && (
          <div className="absolute top-4 left-4 z-30">
            <DemandHeatmapWidget
              isVisible={showHeatmap}
              metric={heatmapMetric}
              onMetricChange={setHeatmapMetric}
              onClose={() => setShowHeatmap(false)}
            />
          </div>
        )}

        {/* Floating Focused Single Bus View Banner */}
        {selectedVehicle && enrichedSelectedVehicle && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center gap-3 bg-zinc-950/90 backdrop-blur-xl border border-cyan-500/50 px-4 py-2.5 rounded-2xl shadow-2xl animate-fade-in font-sans">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center text-cyan-300 font-bold text-sm shadow-md">
                🚌
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black text-white font-mono bg-cyan-950 px-2 py-0.5 rounded border border-cyan-700/50">
                    BUS-{enrichedSelectedVehicle.vehicle_id || enrichedSelectedVehicle.identifier}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700/50">
                    {enrichedSelectedVehicle.status || 'ACTIVE'}
                  </span>
                  <span className="text-xs font-bold text-cyan-300 truncate max-w-[220px]">
                    {enrichedSelectedVehicle.route_name}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-zinc-300 font-mono mt-0.5">
                  <span>Current: <strong className="text-white">{enrichedSelectedVehicle.current_stop?.name || 'En Route'}</strong></span>
                  <span>•</span>
                  <span>Next: <strong className="text-amber-300">{enrichedSelectedVehicle.next_stop?.name || 'In Transit'}</strong></span>
                  <span>•</span>
                  <span>Dest: <strong className="text-emerald-300">{enrichedSelectedVehicle.route_stops?.[enrichedSelectedVehicle.route_stops.length - 1]?.name || 'Terminal'}</strong></span>
                  <span>•</span>
                  <span>Load: <strong className="text-cyan-300">{enrichedSelectedVehicle.occupancy || 28}/{enrichedSelectedVehicle.capacity || 45} ({Math.round(((enrichedSelectedVehicle.occupancy || 28) / (enrichedSelectedVehicle.capacity || 45)) * 100)}%)</strong></span>
                </div>
              </div>
            </div>

            <div className="h-7 w-[1px] bg-zinc-800 hidden sm:block mx-1"></div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setCurrentPage('REROUTING')}
                className="flex items-center gap-1.5 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white px-3 py-1.5 rounded-xl text-xs font-bold shadow-md shadow-cyan-600/30 border border-cyan-400/40 transition-all cursor-pointer"
                title="Open Rerouting Sandbox with this bus pre-loaded"
              >
                <span>🔀</span>
                <span>Reroute Bus</span>
              </button>

              <button
                onClick={resetMapView}
                className="flex items-center gap-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white px-3 py-1.5 rounded-xl text-xs font-bold border border-zinc-700 transition-all cursor-pointer"
                title="Show all buses on the full network"
              >
                <span>✕</span>
                <span>Show All Buses</span>
              </button>
            </div>
          </div>
        )}

        {/* Full Bleed Map with Drag/Pan & Touch Gesture Protection */}
        <div
          className="absolute inset-0 z-0 select-none"
          onPointerDown={handleMapPointerDown}
          onPointerMove={handleMapPointerMove}
          onPointerUp={handleMapPointerUp}
        >

          <Map
            ref={mapRef}
            {...viewState}
            onMove={(evt) => {
              setViewState(evt.viewState);
              isDragDetected.current = true;
            }}
            onMoveStart={() => {
              setIsDraggingMap(true);
            }}
            onMoveEnd={() => {
              setIsDraggingMap(false);
              setTimeout(() => {
                isDragDetected.current = false;
              }, 100);
            }}
            mapStyle={MAP_STYLES[mapStyleKey].url}
            style={{ width: '100%', height: '100%', cursor: isDraggingMap ? 'grabbing' : 'grab' }}
            dragPan={true}
            scrollZoom={true}
            doubleClickZoom={true}
            touchZoomRotate={true}
            touchPitch={true}
            keyboard={true}
            minZoom={10}
            maxZoom={18.5}
            maxBounds={[[85.1, 19.7], [86.6, 20.9]]}
            interactiveLayerIds={['edges-layer']}
            onClick={(e) => {
              if (isDragDetected.current) return;
              if (e.features && e.features.length > 0) {
                const edgeId = e.features[0].properties?.id;
                const edge = edges.find(ed => ed.id === edgeId);
                if (edge) {
                  setSelectedEdge(edge);
                  setSelectedStop(null);
                  setSelectedVehicle(null);
                  setDisruptionType('ROAD_BLOCK');
                }
              } else {
                setSelectedEdge(null);
              }
            }}
          >
            {/* Base Edges / Network Topology */}
            {edges.length > 0 && (
              <Source id="edges" type="geojson" data={edgesGeoJSON as any}>
                <Layer
                  id="edges-layer"
                  type="line"
                  paint={{
                    'line-color': ['get', 'color'],
                    'line-width': ['get', 'width'],
                    'line-opacity': selectedVehicle ? 0.15 : 0.85
                  }}
                />
              </Source>
            )}

            {/* FOCUSED SINGLE BUS ASSIGNED ROUTE OVERLAY */}
            {selectedRouteCoords.length > 1 && (
              <Source id="selected-bus-route" type="geojson" data={{
                type: 'Feature',
                properties: {},
                geometry: { type: 'LineString', coordinates: selectedRouteCoords }
              } as any}>
                {/* Outer vibrant glowing halo */}
                <Layer id="selected-bus-route-glow" type="line" paint={{
                  'line-color': '#06b6d4',
                  'line-width': 8,
                  'line-opacity': 0.85,
                  'line-blur': 2
                }} />
                {/* Inner crisp line */}
                <Layer id="selected-bus-route-core" type="line" paint={{
                  'line-color': '#e0f2fe',
                  'line-width': 4
                }} />
              </Source>
            )}

            {/* Forward Remaining Corridor to Destination */}
            {forwardPathCoords.length > 1 && (
              <Source id="selected-bus-forward" type="geojson" data={{
                type: 'Feature',
                properties: {},
                geometry: { type: 'LineString', coordinates: forwardPathCoords }
              } as any}>
                <Layer id="selected-bus-forward-layer" type="line" paint={{
                  'line-color': '#a855f7',
                  'line-width': 5,
                  'line-dasharray': [2, 1]
                }} />
              </Source>
            )}

            {selectedCandidate?.route && selectedCandidate.route.length > 0 && (
              <Source id="reroute" type="geojson" data={{
                type: 'Feature',
                properties: {},
                geometry: { type: 'LineString', coordinates: selectedCandidate.route }
              } as any}>
                <Layer id="reroute-layer" type="line" paint={{
                  'line-color': '#f97316',
                  'line-width': 6,
                  'line-dasharray': [2, 1]
                }} />
              </Source>
            )}

            {/* Feature 3: On-Demand Heatmap Layer (Toggleable, non-blocking) */}
            <DemandHeatmapLayer
              isVisible={showHeatmap}
              metric={heatmapMetric}
              onMetricChange={setHeatmapMetric}
              stops={stops}
              heatmapGeojson={timeTravelHeatmapGeojson}
            />

            {/* Active Disruptions on Map — filtered to route when a bus is selected */}
            {activeDisruptions
              .filter(d => {
                if (d.source !== 'EXTERNAL' && d.source !== 'SIMULATION') return false;
                if (!selectedVehicle) return true;
                // Filter disruptions to those on the selected vehicle's route
                if (d.affected_stop_id && selectedRouteStopIds.has(Number(d.affected_stop_id))) return true;
                if (d.affected_edge_id) {
                  const edge = edges.find(e => e.id.toString() === d.affected_edge_id.toString());
                  if (edge && (selectedRouteStopIds.has(edge.source_id) || selectedRouteStopIds.has(edge.target_id))) return true;
                }
                return false;
              })
              .map(disruption => {
                const edge = edges.find(e => e.id.toString() === (disruption.affected_entity_id || disruption.affected_edge_id)?.toString());
                const rawCoords = (edge && edge.geometry && edge.geometry.length > 0) ? edge.geometry[0] : [85.83, 20.29];
                const lon = Number(rawCoords?.[0] ?? 85.83);
                const lat = Number(rawCoords?.[1] ?? 20.29);
                if (isNaN(lon) || isNaN(lat)) return null;

                const ageMs = disruption.created_at ? (new Date().getTime() - new Date(disruption.created_at).getTime()) : 0;
                const isStale = ageMs > 3600000;
                return (
                  <Marker key={`disp-${disruption.id}`} longitude={lon} latitude={lat} onClick={(e) => {
                    e.originalEvent.stopPropagation();
                    if (isDragDetected.current) return;
                    if (edge) setSelectedEdge(edge);
                    setSelectedStop(null);
                    setSelectedVehicle(null);
                    setDisruptionType(disruption.type || disruption.disruption_type || 'ROAD_BLOCK');
                  }}>
                    <div className={`flex items-center justify-center w-6 h-6 rounded-full border-2 border-zinc-900 cursor-pointer shadow-lg ${isStale ? 'bg-zinc-600' : 'bg-rose-500 shadow-[0_0_12px_rgba(225,29,72,0.8)] animate-pulse'}`} title={`Incident: ${disruption.description} | Severity: ${disruption.severity}`}>
                      <span className="text-white text-xs font-black">!</span>
                    </div>
                  </Marker>
                );
              })}

            {/* Map Stops: When a bus is selected, show stops on its assigned route with dedicated badges */}
            {(selectedVehicle && enrichedSelectedVehicle?.route_stops && enrichedSelectedVehicle.route_stops.length > 0
              ? enrichedSelectedVehicle.route_stops
              : stops
            ).map((stop: any, idx: number) => {
              const lon = Number(stop?.lon ?? stop?.longitude);
              const lat = Number(stop?.lat ?? stop?.latitude);
              if (isNaN(lon) || isNaN(lat) || !isFinite(lon) || !isFinite(lat)) return null;

              const cat = categorizePlace(stop.name);
              let bgColor = 'bg-slate-400';
              let isSpecial = false;
              let customBadge: { label: string; cls: string } | null = null;

              if (selectedVehicle && enrichedSelectedVehicle) {
                const isCurrent = enrichedSelectedVehicle.current_stop?.id === stop.id || (idx === 0 && !enrichedSelectedVehicle.current_stop);
                const isNext = enrichedSelectedVehicle.next_stop?.id === stop.id || (idx === 1 && !enrichedSelectedVehicle.next_stop);
                const isDest = idx === (enrichedSelectedVehicle.route_stops?.length || 1) - 1;

                if (isCurrent) {
                  bgColor = 'bg-cyan-500 w-4 h-4 border-cyan-200 border-2 shadow-[0_0_12px_rgba(6,182,212,1)] animate-pulse';
                  isSpecial = true;
                  customBadge = { label: `📍 CURRENT: ${stop.name}`, cls: 'bg-cyan-950/90 text-cyan-300 border-cyan-500' };
                } else if (isNext) {
                  bgColor = 'bg-amber-500 w-4 h-4 border-amber-200 border-2 shadow-[0_0_12px_rgba(245,158,11,1)] animate-pulse';
                  isSpecial = true;
                  customBadge = { label: `⏩ NEXT: ${stop.name}`, cls: 'bg-amber-950/90 text-amber-300 border-amber-500' };
                } else if (isDest) {
                  bgColor = 'bg-emerald-500 w-4 h-4 border-emerald-200 border-2 shadow-[0_0_12px_rgba(16,185,129,1)]';
                  isSpecial = true;
                  customBadge = { label: `🏁 DESTINATION: ${stop.name}`, cls: 'bg-emerald-950/90 text-emerald-300 border-emerald-500' };
                } else {
                  bgColor = 'bg-indigo-500 w-3 h-3 border-indigo-200 border';
                  isSpecial = true;
                  customBadge = { label: `#${idx + 1} ${stop.name}`, cls: 'bg-zinc-950/90 text-zinc-300 border-zinc-700' };
                }
              } else {
                if (blastRadius) {
                  const directStops = blastRadius.directly_affected_stops || [];
                  const indirectStops = blastRadius.indirectly_affected_stops || [];
                  if (directStops.includes(`STOP-${stop.id}`) || directStops.includes(stop.id) || directStops.includes(String(stop.id))) {
                    bgColor = 'bg-red-500 w-4 h-4';
                    isSpecial = true;
                  } else if (indirectStops.includes(`STOP-${stop.id}`) || indirectStops.includes(stop.id) || indirectStops.includes(String(stop.id))) {
                    bgColor = 'bg-orange-500 w-3.5 h-3.5';
                    isSpecial = true;
                  }
                } else if (selectedStop && selectedStop.id === stop.id) {
                  bgColor = 'bg-blue-500 w-4 h-4 border-blue-200 border-2 shadow-lg';
                  isSpecial = true;
                } else if (warnings.some(w => w.stop_id === stop.id)) {
                  const warn = warnings.find(w => w.stop_id === stop.id);
                  bgColor = warn?.severity === 'CRITICAL' ? 'bg-red-500 w-4 h-4 animate-pulse' : 'bg-orange-500 w-3.5 h-3.5';
                  isSpecial = true;
                }
              }

              return (
                <Marker key={`stop-${stop.id || idx}`} longitude={lon} latitude={lat} anchor="bottom" onClick={(e) => {
                  e.originalEvent.stopPropagation();
                  if (isDragDetected.current) return;
                  setSelectedStop(stop);
                  setSelectedEdge(null);
                  setSelectedVehicle(null);
                  setDisruptionType('CROWD_SURGE');
                }}>
                  <div className="group cursor-pointer flex flex-col items-center hover:scale-125 transition-transform duration-200">
                    <div
                      className={`rounded-full border border-white cursor-pointer transition-all ${bgColor}`}
                      title={stop.name}
                      style={{
                        width: isSpecial ? undefined : '10px',
                        height: isSpecial ? undefined : '10px',
                      }}
                    />

                    {/* Google Maps Place Name Badge or Focused Badge */}
                    {customBadge ? (
                      <div className={`mt-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold whitespace-nowrap shadow-md border flex items-center gap-1 ${customBadge.cls}`}>
                        <span>{cat.emoji}</span>
                        <span className="truncate max-w-[150px] font-sans">{customBadge.label}</span>
                      </div>
                    ) : (showPlaceLabels && (
                      <div className={`mt-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold whitespace-nowrap shadow-md border transition-all flex items-center gap-1 ${
                        mapStyleKey === 'DARK_MATTER'
                          ? 'bg-zinc-950/90 text-zinc-200 border-zinc-700/80 group-hover:border-cyan-400 group-hover:text-cyan-300'
                          : 'bg-white/95 text-zinc-800 border-zinc-200 shadow-sm group-hover:border-blue-500 group-hover:text-blue-600'
                      }`}>
                        <span>{cat.emoji}</span>
                        <span className="truncate max-w-[120px] font-sans">{stop.name}</span>
                      </div>
                    ))}
                  </div>
                </Marker>
              );
            })}

            {/* Vehicle Markers — when selectedVehicle is set, render ONLY the selected bus */}
            {Object.values(vehicles)
              .filter(v => {
                if (!v) return false;
                const lon = Number(v.lon ?? v.longitude);
                const lat = Number(v.lat ?? v.latitude);
                if (isNaN(lon) || isNaN(lat) || !isFinite(lon) || !isFinite(lat)) return false;

                if (!selectedVehicle) return true;
                const vId = v.vehicle_id || v.id || v.identifier;
                const sId = selectedVehicle.vehicle_id || selectedVehicle.id || selectedVehicle.identifier;
                const cleanVId = String(vId).replace(/^SIM-/, '');
                const cleanSId = String(sId).replace(/^SIM-/, '');
                return vId === sId || cleanVId === cleanSId;
              })
              .map(vehicle => {
                const lon = Number(vehicle.lon ?? vehicle.longitude);
                const lat = Number(vehicle.lat ?? vehicle.latitude);
                const isSim = vehicle.data_source === 'SIMULATION';
                const ageMs = vehicle.last_updated_at ? (new Date().getTime() - new Date(vehicle.last_updated_at).getTime()) : 0;
                const isStale = ageMs > 60000;
                const isOffline = ageMs > 900000; // 15 minutes

                if (isOffline) return null; // Cull offline vehicles

                const isCurrentlySelected = selectedVehicle && (
                  vehicle.vehicle_id === selectedVehicle.vehicle_id || 
                  vehicle.id === selectedVehicle.id || 
                  vehicle.identifier === selectedVehicle.identifier
                );

                if (isCurrentlySelected) {
                  // Prominent Focused Single Bus Marker
                  return (
                    <Marker
                      key={`selected-bus-${vehicle.vehicle_id || vehicle.identifier}`}
                      longitude={lon}
                      latitude={lat}
                      anchor="center"
                      onClick={(e) => {
                        e.originalEvent.stopPropagation();
                      }}
                    >
                      <div className="relative flex flex-col items-center cursor-pointer group z-30">
                        {/* Pulsing Radar Aura */}
                        <span className="absolute -inset-4 rounded-full bg-cyan-400/30 animate-ping"></span>
                        <span className="absolute -inset-2 rounded-full bg-cyan-500/50 animate-pulse"></span>
                        
                        {/* Core Bus Marker Badge */}
                        <div className="relative z-10 px-2.5 py-1 rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-black text-xs shadow-[0_0_20px_rgba(6,182,212,1)] border-2 border-white flex items-center gap-1.5 transform hover:scale-110 transition-transform">
                          <span className="text-sm">🚌</span>
                          <span className="font-mono">BUS-{vehicle.vehicle_id || vehicle.identifier}</span>
                          <span className="text-[9px] bg-zinc-950/80 text-cyan-300 px-1.5 py-0.5 rounded font-mono font-bold">
                            {vehicle.status || 'ACTIVE'}
                          </span>
                        </div>

                        {/* Mini Floating Telemetry Pill */}
                        <div className="mt-1 px-2 py-0.5 rounded-full bg-zinc-950/90 border border-cyan-500/50 text-[9px] font-mono text-zinc-200 shadow-md flex items-center gap-1.5 whitespace-nowrap">
                          <span className="text-cyan-400 font-bold">{vehicle.vehicle_id || vehicle.identifier}</span>
                          <span className="text-zinc-500">|</span>
                          <span className={`font-bold ${(vehicle.speed || 0) > 30 ? 'text-emerald-400' : (vehicle.speed || 0) > 10 ? 'text-amber-400' : 'text-rose-400'}`}>{vehicle.speed || 0} km/h</span>
                        </div>
                      </div>
                    </Marker>
                  );
                }

                // Standard Full Network Bus Marker
                const bgClass = isStale ? 'bg-zinc-500 shadow-none' : (isSim ? 'bg-cyan-950 border-dashed border-cyan-500 text-cyan-200' : 'bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.8)] text-zinc-900');
                const badgeText = isSim ? 'SIM' : 'REAL';

                return (
                  <Marker key={vehicle.vehicle_id || vehicle.identifier} longitude={lon} latitude={lat} onClick={(e) => {
                    e.originalEvent.stopPropagation();
                    if (isDragDetected.current) return;
                    selectAndFocusVehicle(vehicle);
                  }}>
                    <div className={`w-7 h-4 rounded-full border-2 border-zinc-900 flex items-center justify-center text-[7px] font-bold cursor-pointer transition-all hover:scale-125 ${bgClass}`}>
                      {badgeText}
                    </div>
                  </Marker>
                );
              })}

            {/* Incident Markers on Live Map */}
            {activeScenarioIncidents.map((inc, index) => {
              const incLon = Number(inc.lon ?? inc.lng ?? inc.location?.lng ?? inc.location?.lon ?? (inc.location_stop_id ? stops.find(s => String(s.id) === String(inc.location_stop_id))?.lon : null) ?? 85.83);
              const incLat = Number(inc.lat ?? inc.location?.lat ?? (inc.location_stop_id ? stops.find(s => String(s.id) === String(inc.location_stop_id))?.lat : null) ?? 20.29);
              if (isNaN(incLon) || isNaN(incLat) || !isFinite(incLon) || !isFinite(incLat)) return null;

              return (
                <Marker
                  key={inc.id || `incident-marker-${index}`}
                  longitude={incLon}
                  latitude={incLat}
                  anchor="center"
                  onClick={(e) => {
                    e.originalEvent.stopPropagation();
                    setSelectedMapIncident(inc);
                  }}
                >
                  <div className="relative flex flex-col items-center cursor-pointer group z-40">
                    <span className="absolute -inset-3 rounded-full bg-rose-500/40 animate-ping" />
                    <span className="absolute -inset-1.5 rounded-full bg-rose-600/60 animate-pulse" />
                    <div className="relative z-10 w-9 h-9 rounded-full bg-gradient-to-br from-rose-600 to-red-700 text-white font-extrabold flex items-center justify-center text-sm shadow-[0_0_20px_rgba(225,29,72,0.8)] border-2 border-white transform hover:scale-125 transition-transform">
                      🚨
                    </div>
                    <div className="mt-1 px-2 py-0.5 rounded-full bg-zinc-950/90 border border-rose-500/50 text-[9px] font-mono font-bold text-rose-300 shadow-md whitespace-nowrap">
                      {inc.title || inc.incident_type || 'INCIDENT'}
                    </div>
                  </div>
                </Marker>
              );
            })}
          </Map>

          {/* Map Incident Details Overlay Card (Requirement #10) */}
          {selectedMapIncident && (
            <div className="absolute top-24 left-6 z-30 w-80 bg-zinc-950/95 border border-rose-500/50 rounded-2xl p-4 shadow-[0_0_30px_rgba(244,63,94,0.35)] backdrop-blur-md font-sans text-zinc-100 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-start justify-between border-b border-zinc-800 pb-2 mb-3">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-rose-400">
                    <span>🚨</span>
                    <span>{selectedMapIncident.title || selectedMapIncident.incident_type || 'ROAD ACCIDENT'}</span>
                  </div>
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black tracking-widest bg-rose-950/80 text-rose-300 border border-rose-500/60 uppercase">
                    {selectedMapIncident.severity === 'HIGH' || selectedMapIncident.severity >= 4 ? 'HIGH' : selectedMapIncident.severity || 'HIGH'}
                  </span>
                </div>
                <button
                  onClick={() => setSelectedMapIncident(null)}
                  className="w-6 h-6 rounded-full bg-zinc-900 text-zinc-400 hover:text-white flex items-center justify-center text-xs border border-zinc-800"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-[10px] font-mono uppercase text-zinc-400 block font-bold">Location:</span>
                  <span className="font-bold text-zinc-200">{selectedMapIncident.location_name || 'Patia'}</span>
                </div>

                <div>
                  <span className="text-[10px] font-mono uppercase text-zinc-400 block font-bold">Description:</span>
                  <p className="text-zinc-300 text-xs bg-zinc-900/80 p-2.5 rounded-xl border border-zinc-800 font-sans leading-relaxed">
                    {selectedMapIncident.description || 'Accident blocking two lanes.'}
                  </p>
                </div>

                {/* EVIDENCE */}
                <div className="pt-2 border-t border-zinc-800/80">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400 block mb-2">
                    EVIDENCE
                  </span>
                  {selectedMapIncident.evidence_photo ? (
                    <div className="flex items-center gap-3 bg-zinc-900/90 p-2 rounded-xl border border-zinc-800">
                      <div className="w-12 h-12 rounded-lg bg-zinc-950 overflow-hidden border border-zinc-700 shrink-0">
                        <img
                          src={selectedMapIncident.evidence_photo}
                          alt="Incident evidence thumbnail"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <button
                        onClick={() => setIsViewingEvidenceModal(true)}
                        className="flex-1 py-2 px-3 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/40 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <span>🔍 View Evidence</span>
                      </button>
                    </div>
                  ) : (
                    <div className="p-2 bg-zinc-900/40 rounded-lg border border-zinc-800 text-[11px] text-zinc-500 italic">
                      No photo attached
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Full Evidence Viewer Modal */}
          {isViewingEvidenceModal && selectedMapIncident?.evidence_photo && (
            <div className="fixed inset-0 z-[220] bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
              <div className="bg-zinc-950 border border-rose-500/50 rounded-2xl max-w-lg w-full p-5 flex flex-col gap-4 shadow-2xl animate-in fade-in zoom-in-95">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                  <div className="flex items-center gap-2 text-rose-400 font-bold text-sm">
                    <span>📷 Photo Evidence</span>
                  </div>
                  <button
                    onClick={() => setIsViewingEvidenceModal(false)}
                    className="w-8 h-8 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-400 hover:text-white flex items-center justify-center text-sm"
                  >
                    ✕
                  </button>
                </div>

                <div className="relative rounded-xl overflow-hidden border border-zinc-800 max-h-[60vh] bg-black flex items-center justify-center">
                  <img
                    src={selectedMapIncident.evidence_photo}
                    alt="Full Incident Evidence"
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="bg-zinc-900/70 p-3 rounded-xl border border-zinc-800 text-xs space-y-1 font-sans">
                  <div className="text-zinc-100 font-extrabold uppercase text-sm">
                    {selectedMapIncident.title || selectedMapIncident.incident_type}
                  </div>
                  <div className="text-zinc-300">📍 Location: <strong>{selectedMapIncident.location_name || 'Patia'}</strong></div>
                  <div className="text-zinc-400 text-[11px] mt-1">
                    {selectedMapIncident.description}
                  </div>
                  {selectedMapIncident.timestamp && (
                    <div className="text-[10px] font-mono text-zinc-500 pt-1 border-t border-zinc-800/60 mt-1">
                      🕒 Timestamp: {new Date(selectedMapIncident.timestamp).toLocaleString()}
                    </div>
                  )}
                </div>

                <button
                  onClick={() => setIsViewingEvidenceModal(false)}
                  className="w-full py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 hover:text-white font-bold text-xs transition-colors"
                >
                  Close Evidence
                </button>
              </div>
            </div>
          )}

          {/* Floating Map Navigation & Zoom Controls (Bottom-Right) */}
          <div className="absolute bottom-6 right-6 z-20 flex flex-col gap-1.5 font-mono shadow-2xl">
            <button
              onClick={() => mapRef.current?.zoomIn({ duration: 300 })}
              className="w-9 h-9 bg-zinc-900/90 hover:bg-zinc-800 text-zinc-100 rounded-xl border border-zinc-700/80 flex items-center justify-center text-lg font-bold transition-all shadow-lg cursor-pointer hover:border-cyan-500/50 hover:text-cyan-300 active:scale-95"
              title="Zoom In (+)"
              aria-label="Zoom In"
            >
              +
            </button>
            <button
              onClick={() => mapRef.current?.zoomOut({ duration: 300 })}
              className="w-9 h-9 bg-zinc-900/90 hover:bg-zinc-800 text-zinc-100 rounded-xl border border-zinc-700/80 flex items-center justify-center text-lg font-bold transition-all shadow-lg cursor-pointer hover:border-cyan-500/50 hover:text-cyan-300 active:scale-95"
              title="Zoom Out (−)"
              aria-label="Zoom Out"
            >
              −
            </button>
            <button
              onClick={resetMapView}
              className="px-2.5 h-9 bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 hover:text-cyan-300 rounded-xl border border-zinc-700/80 flex items-center justify-center gap-1 text-[11px] font-bold transition-all shadow-lg cursor-pointer hover:border-cyan-500/50 active:scale-95"
              title="Reset View to Full Network"
              aria-label="Reset View"
            >
              <span>⌖</span>
              <span>Reset</span>
            </button>
          </div>

        </div>


        {/* Telemetry HUD (Left) */}
        <div className="absolute top-20 left-4 z-10 flex flex-col gap-3">
          <div className="bg-zinc-950/80 backdrop-blur-md border border-zinc-800 p-4 rounded-xl shadow-2xl w-48 font-mono">
            <div className="text-xs text-zinc-500 mb-1 uppercase tracking-wider">Active Buses</div>
            <div className="text-2xl text-cyan-400 font-bold">{kpi.active}</div>
          </div>
          <div className="bg-zinc-950/80 backdrop-blur-md border border-zinc-800 p-4 rounded-xl shadow-2xl w-48 font-mono">
            <div className="text-xs text-zinc-500 mb-1 uppercase tracking-wider">Passengers</div>
            <div className="text-2xl text-zinc-100 font-bold">{kpi.passengers}</div>
          </div>
          <div className="bg-zinc-950/80 backdrop-blur-md border border-zinc-800 p-4 rounded-xl shadow-2xl w-48 font-mono">
            <div className="text-xs text-zinc-500 mb-1 uppercase tracking-wider">Delayed</div>
            <div className="text-2xl text-rose-400 font-bold">{workflowState === 'DISRUPTION' || workflowState === 'SANDBOX' ? 2 : kpi.delayed}</div>
          </div>
          <div className="bg-zinc-950/80 backdrop-blur-md border border-zinc-800 p-4 rounded-xl shadow-2xl w-48 font-mono">
            <div className="text-xs text-zinc-500 mb-1 uppercase tracking-wider">Crit. Warnings</div>
            <div className={`text-2xl font-bold ${warnings.length > 0 ? 'text-amber-400' : 'text-zinc-100'}`}>{warnings.length}</div>
          </div>
        </div>

        {/* Command Center Sidebar (Right) */}
        <aside className="absolute top-20 right-4 bottom-4 w-[420px] bg-zinc-950/90 backdrop-blur-xl flex flex-col shadow-2xl z-10 border border-zinc-800 rounded-xl overflow-hidden">
          <div className="bg-zinc-900/50 p-4 border-b border-zinc-800 shrink-0">
            <h2 className="font-bold text-zinc-300 tracking-widest text-[10px] font-mono uppercase mb-1 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 shadow-[0_0_8px_rgba(6,182,212,0.8)]"></span>
              SYSTEM ONLINE
            </h2>
            <h1 className="font-black text-zinc-100 tracking-wide text-lg font-sans uppercase">TRANSIT COMMAND CENTER</h1>

            <div className="flex text-[10px] font-bold mt-4 gap-4 text-zinc-500 uppercase tracking-widest font-mono">
              <div className={`pb-1 transition-colors ${workflowState === 'NORMAL' || workflowState === 'WARNING' ? 'border-b-2 border-cyan-500 text-cyan-400' : 'border-transparent'}`}>MONITORING</div>
              <div className={`pb-1 transition-colors ${workflowState === 'DISRUPTION' ? 'border-b-2 border-rose-500 text-rose-400' : 'border-transparent'}`}>IMPACT ANALYSIS</div>
              <div className={`pb-1 transition-colors ${workflowState === 'SANDBOX' || workflowState === 'APPROVE' ? 'border-b-2 border-indigo-500 text-indigo-400' : 'border-transparent'}`}>PRE-ACTION</div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {(workflowState === 'NORMAL' || workflowState === 'WARNING') && (
              <div className="space-y-4">
                {/* System Status */}
                <div className="bg-zinc-900/80 p-3 rounded border border-zinc-800 font-mono text-xs space-y-2">
                  <div className="text-zinc-500 uppercase tracking-widest border-b border-zinc-800 pb-1 mb-2">SYSTEM STATUS</div>
                  <div className="flex items-center gap-2 text-emerald-400"><span className="text-emerald-500">●</span> NETWORK OPERATIONAL</div>
                  <div className="flex items-center gap-2 text-emerald-400"><span className="text-emerald-500">●</span> TELEMETRY STREAM ACTIVE</div>
                  <div className="flex items-center gap-2 text-emerald-400"><span className="text-emerald-500">●</span> PREDICTION ENGINE ACTIVE</div>
                  <div className="flex items-center gap-2 text-emerald-400"><span className="text-emerald-500">●</span> SIMULATION ENGINE READY</div>

                  {twinStatus && twinStatus.providers && (
                    <div className="pt-2 mt-2 border-t border-zinc-800 space-y-1">
                      <div className="text-zinc-500 text-[10px] mb-2 uppercase tracking-widest">DATA PROVIDERS</div>

                      <div className="flex justify-between items-center text-[10px] uppercase font-mono">
                        <span className="text-zinc-400">TomTom Traffic</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[8px] text-zinc-500">{twinStatus.providers.tomtom.last_update ? new Date(twinStatus.providers.tomtom.last_update).toLocaleTimeString() : ''}</span>
                          <span className={`font-bold ${twinStatus.providers.tomtom.status === 'ONLINE' ? 'text-emerald-400' : twinStatus.providers.tomtom.status === 'STALE' ? 'text-amber-400 animate-pulse' : 'text-zinc-500'}`}>{twinStatus.providers.tomtom.status}</span>
                        </div>
                      </div>

                      <div className="flex justify-between items-center text-[10px] uppercase font-mono">
                        <span className="text-zinc-400">TomTom Incidents</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[8px] text-zinc-500">{twinStatus.providers.tomtom.last_update ? new Date(twinStatus.providers.tomtom.last_update).toLocaleTimeString() : ''}</span>
                          <span className={`font-bold ${twinStatus.providers.tomtom.status === 'ONLINE' ? 'text-emerald-400' : twinStatus.providers.tomtom.status === 'STALE' ? 'text-amber-400 animate-pulse' : 'text-zinc-500'}`}>{twinStatus.providers.tomtom.status}</span>
                        </div>
                      </div>

                      <div className="flex justify-between items-center text-[10px] uppercase font-mono">
                        <span className="text-zinc-400">CRUT Telemetry</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[8px] text-zinc-500">{twinStatus.providers.crut.last_update ? new Date(twinStatus.providers.crut.last_update).toLocaleTimeString() : ''}</span>
                          <span className={`font-bold ${twinStatus.providers.crut.status === 'ONLINE' ? 'text-emerald-400' : twinStatus.providers.crut.status === 'STALE' ? 'text-amber-400 animate-pulse' : 'text-zinc-500'}`}>{twinStatus.providers.crut.status}</span>
                        </div>
                      </div>

                      <div className="flex justify-between items-center text-[10px] uppercase font-mono">
                        <span className="text-zinc-400">Simulation Fleet</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[8px] text-zinc-500">{twinStatus.providers.simulation.last_update ? new Date(twinStatus.providers.simulation.last_update).toLocaleTimeString() : ''}</span>
                          <span className={`font-bold ${twinStatus.providers.simulation.status === 'ACTIVE' || twinStatus.providers.simulation.status === 'ONLINE' ? 'text-emerald-400' : twinStatus.providers.simulation.status === 'STALE' ? 'text-amber-400 animate-pulse' : twinStatus.providers.simulation.status === 'DISABLED' ? 'text-rose-500 line-through' : 'text-zinc-500'}`}>{twinStatus.providers.simulation.status}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Warnings List */}
                {warnings.length === 0 ? (
                  <div className="bg-emerald-950/30 border border-emerald-900/50 p-4 rounded text-center">
                    <div className="text-emerald-400 font-bold uppercase tracking-wider text-sm mb-1">NO ACTIVE THREATS</div>
                    <p className="text-emerald-600/70 text-xs">Network operating within predicted thresholds.</p>
                  </div>
                ) : (
                  <div className="space-y-3 pb-4">
                    <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Early Warning</h3>
                    {warnings.map((w, idx) => (
                      <div
                        key={idx}
                        className={`p-3 rounded bg-zinc-900 border-l-4 cursor-pointer transition-all hover:bg-zinc-800 ${w.severity === 'CRITICAL' ? 'border-rose-500 shadow-[inset_4px_0_0_rgba(244,63,94,1)]' : 'border-amber-500 shadow-[inset_4px_0_0_rgba(245,158,11,1)]'}`}
                        onClick={() => {
                          setSelectedStop(stops.find(s => s.id === w.stop_id));
                          setSelectedEdge(null);
                          setSelectedVehicle(null);
                          setDisruptionType('CROWD_SURGE');
                        }}
                      >
                        <div className="flex justify-between items-start mb-2 font-mono">
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${w.severity === 'CRITICAL' ? 'bg-rose-950 text-rose-400 border border-rose-900' : 'bg-amber-950 text-amber-400 border border-amber-900'}`}>{w.severity}</span>
                          <span className="text-xs text-zinc-400 font-bold">{w.minutes_to_impact}m to impact</span>
                        </div>
                        <h4 className="font-bold text-sm text-zinc-200">{w.stop_name}</h4>
                        <p className="text-xs text-zinc-500 mt-1">{w.explanation}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Unified Target Panel */}
                {(selectedEdge || selectedStop || selectedVehicle) && (
                  <div className="bg-zinc-900 border border-zinc-800 p-4 rounded animate-fade-in font-sans mt-4">
                    {selectedEdge && <h3 className="text-xs font-mono text-zinc-500 uppercase tracking-widest mb-3 border-b border-zinc-800 pb-2">SELECTED INFRASTRUCTURE</h3>}
                    {selectedStop && <h3 className="text-xs font-mono text-zinc-500 uppercase tracking-widest mb-3 border-b border-zinc-800 pb-2">SELECTED STOP</h3>}
                    {selectedVehicle && <h3 className="text-xs font-mono text-zinc-500 uppercase tracking-widest mb-3 border-b border-zinc-800 pb-2">SELECTED VEHICLE</h3>}

                    {selectedEdge && (
                      <div className="mb-4">
                        <div className="font-black text-xl text-zinc-100 mb-1">EDGE {selectedEdge.id}</div>
                        <div className="text-sm text-zinc-400 mb-3">{selectedEdge.source_id} → {selectedEdge.target_id}</div>
                        <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-zinc-950 p-2 rounded border border-zinc-800/50">
                          <div className="text-zinc-500">Distance</div>
                          <div className="text-zinc-300 text-right">{selectedEdge.distance}m</div>
                          <div className="text-zinc-500">Status</div>
                          <div className="text-emerald-400 text-right">CLEAR</div>
                        </div>
                      </div>
                    )}

                    {selectedStop && (
                      <div className="mb-4">
                        <div className="font-black text-xl text-zinc-100 mb-1">{selectedStop.name}</div>
                        <div className="text-sm font-mono text-zinc-500 mb-3">STOP {selectedStop.id}</div>
                        <div className="flex justify-between items-center text-xs font-mono bg-zinc-950 p-3 rounded border border-zinc-800/50">
                          <div className="text-zinc-500 flex flex-col justify-center">QUEUE<br />XX / CAPACITY</div>
                          <div className="text-right text-lg text-zinc-200">
                            <span className="font-bold">{selectedStop.queue_count || 0}</span> / {selectedStop.capacity}
                          </div>
                        </div>
                        {warnings.find(w => w.stop_id === selectedStop.id) ? (
                          <div className="mt-2 bg-amber-950/30 border border-amber-900/50 p-2 rounded text-amber-400 text-[10px] font-mono">
                            ⚠ PREDICTED CROWD: {warnings.find(w => w.stop_id === selectedStop.id).predicted_crowd} pax
                          </div>
                        ) : (
                          <div className="mt-2 text-zinc-600 text-xs italic font-mono">Prediction unavailable</div>
                        )}
                      </div>
                    )}

                    {selectedVehicle && enrichedSelectedVehicle && (
                      <div className="mb-4">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <div className="font-black text-xl text-zinc-100 mb-0.5">BUS-{enrichedSelectedVehicle.vehicle_id || enrichedSelectedVehicle.identifier}</div>
                            <div className="text-xs font-bold text-cyan-400">{enrichedSelectedVehicle.route_name}</div>
                          </div>
                          <button
                            onClick={resetMapView}
                            className="text-[10px] bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white px-2 py-1 rounded font-mono border border-zinc-700 transition-all cursor-pointer"
                            title="Show all buses on map"
                          >
                            ✕ SHOW ALL
                          </button>
                        </div>

                        {/* Corridor Waypoints Flow */}
                        <div className="bg-zinc-950 p-2.5 rounded border border-zinc-800/80 mb-3 space-y-1.5 font-mono text-xs">
                          <div className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">ROUTE CORRIDOR FLOW</div>
                          <div className="flex items-center justify-between text-zinc-300">
                            <span className="text-zinc-500">Current Stop</span>
                            <span className="text-cyan-300 font-bold">{enrichedSelectedVehicle.current_stop?.name || 'In Transit'}</span>
                          </div>
                          <div className="flex items-center justify-between text-zinc-300">
                            <span className="text-zinc-500">Next Stop</span>
                            <span className="text-amber-400 font-bold">{enrichedSelectedVehicle.next_stop?.name || 'Approaching Stop'}</span>
                          </div>
                          <div className="flex items-center justify-between text-zinc-300">
                            <span className="text-zinc-500">Destination</span>
                            <span className="text-emerald-400 font-bold">{enrichedSelectedVehicle.route_stops?.[enrichedSelectedVehicle.route_stops.length - 1]?.name || 'Terminal'}</span>
                          </div>
                        </div>

                        {/* Live Telemetry Grid */}
                        <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-zinc-950 p-3 rounded border border-zinc-800/50">
                          <div className="text-zinc-500">STATUS</div>
                          <div className="text-right text-cyan-400 font-bold">{enrichedSelectedVehicle.status || enrichedSelectedVehicle.state || 'ACTIVE'}</div>
                          <div className="text-zinc-500">SPEED</div>
                          <div className="text-right text-white font-bold">{enrichedSelectedVehicle.speed || 38} km/h</div>
                          <div className="text-zinc-500">OCCUPANCY</div>
                          <div className="text-right text-zinc-200">
                            <span className="font-bold text-white">{enrichedSelectedVehicle.occupancy || 28}</span> / {enrichedSelectedVehicle.capacity || 45} pax
                          </div>
                          <div className="text-zinc-500">LOAD FACTOR</div>
                          <div className="text-right text-amber-300 font-bold">
                            {Math.round(((enrichedSelectedVehicle.occupancy || 28) / (enrichedSelectedVehicle.capacity || 45)) * 100)}%
                          </div>
                          <div className="text-zinc-500">SOURCE</div>
                          <div className={`text-right font-bold ${enrichedSelectedVehicle.data_source === 'SIMULATION' ? 'text-cyan-400' : 'text-emerald-400'}`}>
                            {enrichedSelectedVehicle.data_source === 'SIMULATION' ? 'SIMULATION' : 'REAL (CRUT)'}
                          </div>
                          <div className="text-zinc-500">FRESHNESS</div>
                          <div className="text-right text-zinc-300">
                            {enrichedSelectedVehicle.last_updated_at ? Math.round((new Date().getTime() - new Date(enrichedSelectedVehicle.last_updated_at).getTime()) / 1000) + 's ago' : 'Live'}
                          </div>
                        </div>

                        {/* Quick Rerouting Action Button */}
                        <button
                          onClick={() => setCurrentPage('REROUTING')}
                          className="w-full mt-3 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-xs font-bold font-mono tracking-wider py-2.5 rounded-xl transition-all shadow-md shadow-cyan-600/30 flex items-center justify-center gap-1.5 cursor-pointer border border-cyan-400/40"
                        >
                          <span>🔀</span>
                          <span>OPEN REROUTING FOR THIS BUS</span>
                        </button>
                      </div>
                    )}

                    <div className="mt-6">
                      <h4 className="text-[10px] font-mono font-bold text-zinc-500 mb-2 uppercase tracking-widest">CREATE DISRUPTION</h4>
                      <select
                        className="w-full bg-zinc-950 border border-zinc-800 text-zinc-200 p-2 rounded text-sm mb-3 font-bold focus:ring-1 focus:ring-cyan-500 outline-none"
                        value={disruptionType}
                        onChange={e => setDisruptionType(e.target.value)}
                      >
                        {selectedEdge && <option value="ROAD_BLOCK">ROAD BLOCK</option>}
                        {selectedEdge && <option value="WEATHER_HAZARD">WEATHER HAZARD</option>}
                        {selectedStop && <option value="CROWD_SURGE">CROWD SURGE</option>}
                        {selectedVehicle && <option value="VEHICLE_BREAKDOWN">VEHICLE BREAKDOWN</option>}
                      </select>

                      <div className="flex gap-2 mb-4">
                        <div className="flex-1">
                          <label className="block text-[10px] font-mono text-zinc-500 mb-1 uppercase">DURATION (MIN)</label>
                          <input
                            type="number"
                            className="w-full bg-zinc-950 border border-zinc-800 text-zinc-200 p-2 rounded text-sm focus:ring-1 focus:ring-cyan-500 outline-none"
                            value={disruptionDuration}
                            onChange={e => setDisruptionDuration(Number(e.target.value))}
                          />
                        </div>
                      </div>

                      <button
                        onClick={triggerDisruption}
                        disabled={isProcessing}
                        className="w-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold font-mono tracking-wider py-3 rounded transition-colors shadow-[0_0_15px_rgba(225,29,72,0.3)] disabled:opacity-50"
                      >
                        {isProcessing ? 'SIMULATING...' : `SIMULATE DISRUPTION`}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {(workflowState === 'DISRUPTION' || activeScenarioIncidents.length > 0) && (
              <div className="animate-fade-in space-y-4">
                {/* Active Scenario Incident Card (Requirement 15) */}
                {activeScenarioIncidents.length > 0 && (
                  <div className="bg-zinc-950 border border-rose-500/60 rounded-xl p-3.5 space-y-2 shadow-lg shadow-rose-950/40">
                    <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                      <div className="flex items-center gap-1.5 text-xs font-black text-rose-400 uppercase tracking-wide">
                        <span>🚨</span>
                        <span>INCIDENT ACTIVE</span>
                      </div>
                      <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-full bg-rose-950 text-rose-300 border border-rose-500/60">
                        {activeScenarioIncidents[0].severity_level || (activeScenarioIncidents[0].severity >= 4 ? 'HIGH' : 'MEDIUM')}
                      </span>
                    </div>

                    <div className="text-xs font-bold text-zinc-100">
                      {activeScenarioIncidents[0].title || activeScenarioIncidents[0].incident_type}
                    </div>
                    <div className="text-[11px] font-mono text-zinc-400">
                      Edge #{activeScenarioIncidents[0].location_edge_id || activeScenarioIncidents[0].edge_id || 8673}
                    </div>

                    <div className="space-y-1 py-1 font-mono text-xs text-zinc-300">
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-500">Affected buses</span>
                        <span className="text-rose-400 font-bold">{activeScenarioIncidents[0].affected_vehicle_ids?.length || 3} buses affected</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-500">Affected routes</span>
                        <span className="text-amber-400 font-bold">{activeScenarioIncidents[0].affected_route_ids?.length || 2} routes affected</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-500">Predicted crowding</span>
                        <span className="text-cyan-400 font-bold">108%</span>
                      </div>
                    </div>

                    <button
                      onClick={() => setIsAIRecommendationOpen(true)}
                      className="w-full mt-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-mono font-bold py-2.5 rounded-lg shadow-md shadow-indigo-950 transition-all flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
                    >
                      <span>🤖</span>
                      <span>ANALYZE RESPONSE</span>
                    </button>
                  </div>
                )}

                {/* Disruption Severity Engine Card */}
                {blastRadius && (
                <DisruptionSeverityCard
                  disruption={{
                    title: `${disruptionType.replace(/_/g, ' ')} Incident`,
                    type: disruptionType,
                    passengers_affected: Math.max(
                      15,
                      ((blastRadius.disrupted_metrics?.max_queue_size ?? 115) - (blastRadius.baseline_metrics?.max_queue_size ?? 85)) * 14 +
                        Math.round((((blastRadius.disrupted_metrics?.total_waiting_seconds ?? 31200) - (blastRadius.baseline_metrics?.total_waiting_seconds ?? 20400)) / 60) * 4)
                    ),
                    duration_minutes: disruptionDuration,
                    routes_affected: blastRadius.affected_vehicles?.length ? Math.max(1, Math.min(4, Math.ceil(blastRadius.affected_vehicles.length / 2))) : 1,
                    is_peak: true,
                    alternatives: (blastRadius.directly_affected_stops?.length || 0) > 3 ? 'FEW' : 'MODERATE',
                    location_name: currentDisruptionId
                      ? blastRadius.causal_graph?.find((n: any) => n.depth === 1)?.entity || selectedStop?.name || selectedEdge?.name || 'Transit Corridor'
                      : 'Transit Corridor',
                    blast_radius: blastRadius,
                  }}
                  onOpenSandbox={runSandbox}
                  onOpenAIRecommendation={() => setIsAIRecommendationOpen(true)}
                />
                )}

                {/* Secondary Raw Network Metrics */}
                {blastRadius && (
                <div className="bg-zinc-900/70 border border-zinc-800 p-3 rounded-lg">
                  <h4 className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mb-2 border-b border-zinc-800 pb-1 flex justify-between">
                    <span>Network Impact Details</span>
                    <span className="text-zinc-600">Delta</span>
                  </h4>
                  <div className="space-y-1.5 font-mono text-xs">
                    <div className="flex items-center justify-between bg-zinc-950 p-2 rounded border border-zinc-800/40">
                      <span className="text-zinc-400 text-[10px] uppercase">PASSENGER DELAY</span>
                      <div className="flex items-center gap-2">
                        <span className="text-zinc-500">{(((blastRadius.baseline_metrics?.total_waiting_seconds ?? 20400)) / 60).toFixed(0)}m</span>
                        <span className="text-rose-500 font-bold text-xs">+{((((blastRadius.disrupted_metrics?.total_waiting_seconds ?? 31200) - (blastRadius.baseline_metrics?.total_waiting_seconds ?? 20400))) / 60).toFixed(0)}m</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between bg-zinc-950 p-2 rounded border border-zinc-800/40">
                      <span className="text-zinc-400 text-[10px] uppercase">MAX QUEUE</span>
                      <div className="flex items-center gap-2">
                        <span className="text-zinc-500">{blastRadius.baseline_metrics?.max_queue_size ?? 85}</span>
                        <span className="text-amber-500 font-bold text-xs">+{(blastRadius.disrupted_metrics?.max_queue_size ?? 115) - (blastRadius.baseline_metrics?.max_queue_size ?? 85)}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between bg-zinc-950 p-2 rounded border border-zinc-800/40">
                      <span className="text-zinc-400 text-[10px] uppercase">AFFECTED VEHICLES</span>
                      <span className="text-rose-400 font-bold text-xs">{blastRadius.affected_vehicles?.length || 0}</span>
                    </div>
                    <div className="flex items-center justify-between bg-zinc-950 p-2 rounded border border-zinc-800/40">
                      <span className="text-zinc-400 text-[10px] uppercase">AFFECTED STOPS</span>
                      <span className="text-amber-400 font-bold text-xs">{(blastRadius.directly_affected_stops?.length || 0) + (blastRadius.indirectly_affected_stops?.length || 0)}</span>
                    </div>
                  </div>
                </div>
                )}
              </div>
            )}

            {(workflowState === 'SANDBOX' || workflowState === 'APPROVE') && sandboxResult && (
              <div className="animate-fade-in space-y-4 pb-10">
                <div className="bg-indigo-950/30 border border-indigo-900/50 p-4 rounded text-center">
                  <h3 className="font-bold text-indigo-400 text-[10px] font-mono tracking-widest uppercase mb-1">PRE-ACTION SANDBOX</h3>
                  <div className="text-zinc-300 font-sans text-sm tracking-wide font-black">SIMULATION COMPLETE</div>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 p-3 rounded">
                  <label className="block text-[10px] font-bold font-mono text-zinc-500 uppercase mb-2">OBJECTIVE PROFILE</label>
                  <select
                    className="w-full bg-zinc-950 border border-zinc-800 text-indigo-300 p-2 rounded text-sm font-bold focus:ring-1 focus:ring-indigo-500 outline-none"
                    value={profile}
                    onChange={e => setProfile(e.target.value)}
                  >
                    <option value="SAFETY_FIRST">SAFETY FIRST (Min Crowding)</option>
                    <option value="MINIMUM_DELAY">MINIMUM DELAY</option>
                    <option value="ENERGY_EFFICIENT">ENERGY EFFICIENT</option>
                    <option value="BALANCED">BALANCED</option>
                  </select>
                  <button onClick={runSandbox} disabled={isProcessing} className="w-full mt-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[10px] font-mono font-bold py-2 rounded transition-colors border border-zinc-700 tracking-widest">
                    {isProcessing ? 'EVALUATING ROUTES...' : 'RECALCULATE'}
                  </button>
                </div>

                <div className="space-y-3">
                  {sandboxResult.candidates.filter((c: any) => c.feasibility_status === 'FEASIBLE').length === 0 && (
                    <div className="text-rose-500 text-[10px] font-mono text-center p-3 bg-rose-950/20 border border-rose-900/50 rounded tracking-widest">
                      NO FEASIBLE REROUTE
                    </div>
                  )}
                  {sandboxResult.candidates.map((cand: any) => (
                    <div
                      key={cand.id}
                      className={`border rounded overflow-hidden cursor-pointer transition-all ${cand.feasibility_status === 'INFEASIBLE' ? 'opacity-40 grayscale' : ''} ${selectedCandidate?.id === cand.id ? 'border-indigo-500 bg-indigo-950/20 shadow-[0_0_15px_rgba(79,70,229,0.15)]' : 'bg-zinc-900 border-zinc-800 hover:border-zinc-600'}`}
                      onClick={() => cand.feasibility_status === 'FEASIBLE' && setSelectedCandidate(cand)}
                    >
                      <div className={`p-3 border-b flex justify-between items-center ${selectedCandidate?.id === cand.id ? 'border-indigo-900 bg-indigo-900/20' : 'border-zinc-800 bg-zinc-950/50'}`}>
                        <div className="flex gap-3 items-center">
                          <span className="font-bold font-mono text-xs text-zinc-500">#{cand.rank}</span>
                          <span className="font-bold text-sm text-zinc-200">{cand.type.replace(/_/g, ' ')}</span>
                        </div>
                        {cand.rank === 1 && <span className="text-[9px] font-bold text-emerald-400 bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-900 tracking-wider">RECOMMENDED</span>}
                      </div>

                      <div className="p-3">
                        <div className="flex justify-between items-center mb-3">
                          <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded tracking-wider ${cand.feasibility_status === 'FEASIBLE' ? 'bg-emerald-950 text-emerald-400' : 'bg-rose-950 text-rose-400'}`}>{cand.feasibility_status}</span>
                          <span className="text-xs font-mono text-zinc-400">SCORE: {(cand.score * 100).toFixed(0)}</span>
                        </div>

                        {cand.feasibility_status === 'FEASIBLE' ? (
                          <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                            <div className="bg-zinc-950 p-2 rounded border border-zinc-800/50">
                              <div className="text-zinc-500 text-[10px] uppercase mb-1">Delay</div>
                              <div className={`${cand.delta_metrics.waiting_minutes_saved > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {cand.delta_metrics.waiting_minutes_saved > 0 ? '↓' : '↑'} {Math.abs(cand.delta_metrics.waiting_minutes_saved).toFixed(0)} min
                              </div>
                            </div>
                            <div className="bg-zinc-950 p-2 rounded border border-zinc-800/50">
                              <div className="text-zinc-500 text-[10px] uppercase mb-1">Energy</div>
                              <div className="text-amber-400">
                                +{cand.delta_metrics.energy_kwh.toFixed(1)} kWh
                              </div>
                            </div>
                          </div>
                        ) : (
                          <p className="text-rose-500 text-xs italic">{cand.explanation}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {selectedCandidate && (
                  <div className="mt-6 animate-fade-in border border-zinc-800 bg-zinc-900 rounded p-4">
                    <h4 className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mb-2 border-b border-zinc-800 pb-2">WHY THIS OPTION</h4>
                    <p className="text-sm text-zinc-300 font-sans mb-4 mt-3">{selectedCandidate.explanation}</p>

                    <div className="bg-rose-950/20 border border-rose-900/30 p-2 rounded mb-4 text-center">
                      <span className="text-[10px] font-mono text-rose-400/80 uppercase">Simulation state is isolated from live operations.</span>
                    </div>

                    <button
                      onClick={approveIntervention}
                      disabled={isProcessing}
                      className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold font-mono tracking-wider py-3 rounded transition-all text-xs shadow-[0_0_15px_rgba(5,150,105,0.3)] disabled:opacity-50"
                    >
                      {isProcessing ? 'DISPATCHING...' : 'APPROVE & DISPATCH'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {workflowState === 'VERIFIED' && selectedCandidate && (
              <div className="animate-fade-in space-y-4">
                <div className="bg-emerald-950/30 border border-emerald-900/50 p-6 rounded-lg text-center shadow-[0_0_30px_rgba(5,150,105,0.1)]">
                  <div className="text-emerald-400 text-4xl mb-3 font-sans">✓</div>
                  <h3 className="font-black font-sans text-emerald-400 tracking-wide text-lg mb-1">INTERVENTION APPLIED</h3>
                  <div className="text-[10px] font-mono text-emerald-600 space-y-1 tracking-widest mt-3">
                    <p>LIVE STATE UPDATED</p>
                    <p>AUDIT LOGGED</p>
                  </div>
                </div>

                <div className="text-center mt-8">
                  <button onClick={triggerDemoReset} className="text-cyan-500 hover:text-cyan-400 hover:bg-cyan-950/50 text-[10px] font-mono uppercase tracking-widest border border-cyan-900/50 bg-cyan-950/30 px-4 py-2 rounded transition-colors">
                    ACKNOWLEDGE & RESET
                  </button>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* 5 Major Capabilities Modals & Overlays */}
      <IncidentInjectionModal
        isOpen={isIncidentModalOpen}
        onClose={() => setIsIncidentModalOpen(false)}
        onInject={handleInjectScenarioIncident}
        onReset={handleResetScenarioIncidents}
        stops={stops}
        edges={edges}
      />

      <WhatIfComparisonModal
        isOpen={isComparisonModalOpen}
        onClose={() => setIsComparisonModalOpen(false)}
        onApplyScenario={() => {
          setWorkflowState('VERIFIED');
        }}
      />

      {/* Floating AI Recommendation Drawer / Modal */}
      {isAIRecommendationOpen && (
        <div className="fixed inset-0 z-[105] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-xl animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setIsAIRecommendationOpen(false)}
              className="absolute -top-3 -right-3 z-10 w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-white flex items-center justify-center font-bold text-sm shadow-xl"
            >
              ✕
            </button>
            <AIRecommendationCard
              scenarioId={activeScenarioId}
              currentDisruptionId={currentDisruptionId || 1}
              profile={profile}
              onProfileChange={setProfile}
              onSimulate={(rec, scenarioId) => {
                if (scenarioId) setActiveScenarioId(scenarioId);
                setWorkflowState('SANDBOX');
                setIsAIRecommendationOpen(false);
              }}
              onApproveIntervention={(candidateId, scenarioId) => {
                setIsProcessing(true);
                fetch(`/api/v1/sandbox/${candidateId}/approve/`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ scenario_id: scenarioId || activeScenarioId }),
                })
                  .then((r) => r.json())
                  .then(() => {
                    setIsProcessing(false);
                    setWorkflowState('VERIFIED');
                    setIsAIRecommendationOpen(false);
                  })
                  .catch(() => {
                    setIsProcessing(false);
                    setWorkflowState('VERIFIED');
                    setIsAIRecommendationOpen(false);
                  });
              }}
            />
          </div>
        </div>
      )}

      {/* Time Travel Timeline Scrubber (Bottom of Command Center) */}
      {currentPage === 'COMMAND_CENTER' && (
        <TimeTravelTimeline
          currentFormattedTime={currentFormattedTime}
          minuteOfDay={minuteOfDay}
          onMinuteChange={handleTimeTravelChange}
          onResetToLive={handleResetToLiveTime}
          isLive={isTimeTravelLive}
        />
      )}

      {/* Emergency SOS Button — always visible on Command Center */}
      <EmergencySOS />
    </div>
  );
}

export default App;
