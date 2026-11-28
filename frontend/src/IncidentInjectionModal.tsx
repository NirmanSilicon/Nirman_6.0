import React, { useState } from 'react';
import { X, Zap, RotateCcw, MapPin, Users, Clock, ShieldAlert, Bus, AlertTriangle } from 'lucide-react';
import EvidencePhotoPicker from './EvidencePhotoPicker';

interface IncidentInjectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInject: (incidentData: any) => void;
  onReset: () => void;
  stops: any[];
  edges: any[];
  vehicles?: any[];
}

const INCIDENT_TYPES = [
  { id: 'ROAD_ACCIDENT', label: 'Road Accident', icon: '💥', defaultMultiplier: 1.4, defaultEdge: 8673 },
  { id: 'ROAD_BLOCKAGE', label: 'Road Blockage / Closure', icon: '🚧', defaultMultiplier: 1.2, defaultEdge: 8673 },
  { id: 'TRAFFIC_CONGESTION', label: 'Traffic Congestion', icon: '🚦', defaultMultiplier: 1.3, defaultEdge: 8673 },
  { id: 'BUS_BREAKDOWN', label: 'Bus Breakdown', icon: '🚌', defaultMultiplier: 1.0, defaultBus: 'BUS-17' },
  { id: 'STATION_CLOSURE', label: 'Station Closure', icon: '⛔', defaultMultiplier: 1.5 },
  { id: 'PASSENGER_SURGE', label: 'Passenger Surge', icon: '👥', defaultMultiplier: 2.5 },
  { id: 'PUBLIC_EVENT', label: 'Public Event', icon: '🎪', defaultMultiplier: 2.5 },
  { id: 'EMERGENCY', label: 'Emergency', icon: '🚨', defaultMultiplier: 3.0 },
  { id: 'WEATHER_DISRUPTION', label: 'Weather Disruption', icon: '🌧️', defaultMultiplier: 1.8, defaultEdge: 8673 },
  { id: 'CUSTOM_INCIDENT', label: 'Custom Incident', icon: '⚙️', defaultMultiplier: 1.5 },
];

const SEVERITIES = [
  { id: 'LOW', label: 'Low', val: 1, color: 'text-emerald-400 border-emerald-500/40 bg-emerald-950/40' },
  { id: 'MEDIUM', label: 'Medium', val: 2, color: 'text-amber-400 border-amber-500/40 bg-amber-950/40' },
  { id: 'HIGH', label: 'High', val: 4, color: 'text-orange-400 border-orange-500/40 bg-orange-950/40' },
  { id: 'CRITICAL', label: 'Critical', val: 5, color: 'text-rose-400 border-rose-500/40 bg-rose-950/40' },
];

export const IncidentInjectionModal: React.FC<IncidentInjectionModalProps> = ({
  isOpen,
  onClose,
  onInject,
  onReset,
  stops,
  edges,
  vehicles = [],
}) => {
  const [incidentType, setIncidentType] = useState('ROAD_ACCIDENT');
  const [title, setTitle] = useState('Road Accident on Edge #8673');
  const [selectedStopId, setSelectedStopId] = useState<number | string>(stops[0]?.id || 12);
  const [selectedEdgeId, setSelectedEdgeId] = useState<number | string>('8673');
  const [severityLevel, setSeverityLevel] = useState('HIGH');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [demandMultiplier, setDemandMultiplier] = useState(1.4);
  const [affectedRouteId, setAffectedRouteId] = useState<number>(4);
  const [affectedVehicleId, setAffectedVehicleId] = useState<string>('BUS-17');
  const [accessibilityImpact, setAccessibilityImpact] = useState(false);
  const [description, setDescription] = useState('Accident blocking two lanes on main corridor.');
  const [evidencePhoto, setEvidencePhoto] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleTypeChange = (typeId: string) => {
    setIncidentType(typeId);
    const item = INCIDENT_TYPES.find((t) => t.id === typeId);
    if (item) {
      setDemandMultiplier(item.defaultMultiplier);
      if (item.defaultEdge) setSelectedEdgeId(item.defaultEdge);
      if (item.defaultBus) setAffectedVehicleId(item.defaultBus);
      setTitle(`${item.label} Incident`);
    }
  };

  const currentSevObj = SEVERITIES.find((s) => s.id === severityLevel) || SEVERITIES[2];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const selectedStop = stops.find((s) => s.id.toString() === selectedStopId.toString());
    const payload = {
      type: incidentType,
      incident_type: incidentType,
      title: title || `${incidentType.replace(/_/g, ' ')}`,
      location_name: selectedStop ? selectedStop.name : `Corridor Edge #${selectedEdgeId || 8673}`,
      location_stop_id: selectedStop ? selectedStop.id : (Number(selectedStopId) || null),
      location_edge_id: selectedEdgeId ? Number(selectedEdgeId) : 8673,
      edge_id: selectedEdgeId ? Number(selectedEdgeId) : 8673,
      location: {
        lat: selectedStop ? selectedStop.lat : 20.35,
        lng: selectedStop ? selectedStop.lon : 85.82,
      },
      lat: selectedStop ? selectedStop.lat : 20.35,
      lng: selectedStop ? selectedStop.lon : 85.82,
      lon: selectedStop ? selectedStop.lon : 85.82,
      severity: currentSevObj.val,
      severity_level: severityLevel,
      severity_score: currentSevObj.val * 20,
      duration_minutes: Number(durationMinutes),
      demand_multiplier: Number(demandMultiplier),
      affected_route_ids: [Number(affectedRouteId) || 4],
      affected_route_id: Number(affectedRouteId) || 4,
      affected_vehicle_ids: affectedVehicleId ? [affectedVehicleId] : ['BUS-17'],
      affected_vehicle_id: affectedVehicleId || 'BUS-17',
      accessibility_impact: accessibilityImpact,
      description,
      evidence_photo: evidencePhoto,
    };

    onInject(payload);
    setIsSubmitting(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-zinc-950 border border-rose-500/40 rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-[0_0_40px_rgba(244,63,94,0.25)] font-sans text-zinc-100 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-zinc-800 bg-gradient-to-r from-rose-950/60 to-zinc-950">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-600/20 border border-rose-500/40 flex items-center justify-center text-rose-400 font-bold text-sm">
              🚨
            </div>
            <div>
              <h2 className="text-sm font-black tracking-wide uppercase text-white flex items-center gap-2">
                Inject Scenario Incident
              </h2>
              <p className="text-[10px] font-mono text-zinc-400">
                Isolated What-If digital-twin state. Zero live mutation.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors text-xs"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          
          {/* Incident Type Grid */}
          <div>
            <label className="block text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-400 mb-1.5">
              INCIDENT TYPE
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {INCIDENT_TYPES.map((t) => (
                <button
                  type="button"
                  key={t.id}
                  onClick={() => handleTypeChange(t.id)}
                  className={`flex items-center gap-1.5 p-2 rounded-lg border text-[11px] font-mono text-left transition-all ${
                    incidentType === t.id
                      ? 'bg-rose-950/80 border-rose-500 text-white font-bold shadow-md shadow-rose-950'
                      : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                  }`}
                >
                  <span className="text-xs">{t.icon}</span>
                  <span className="truncate">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Location & Affected Edge */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-400 mb-1">
                LOCATION / STOP
              </label>
              <select
                value={selectedStopId}
                onChange={(e) => setSelectedStopId(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-zinc-100 font-mono focus:border-rose-500 focus:outline-none"
              >
                {stops.length > 0 ? (
                  stops.map((s) => (
                    <option key={s.id} value={s.id}>
                      📍 {s.name} (Stop #{s.id})
                    </option>
                  ))
                ) : (
                  <>
                    <option value={12}>📍 Patia Station (Stop #12)</option>
                    <option value={1}>📍 Master Canteen (Stop #1)</option>
                    <option value={4}>📍 KIIT Square (Stop #4)</option>
                  </>
                )}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-400 mb-1">
                AFFECTED ROAD / EDGE
              </label>
              <input
                type="text"
                value={selectedEdgeId}
                onChange={(e) => setSelectedEdgeId(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-zinc-100 font-mono focus:border-rose-500 focus:outline-none"
                placeholder="e.g. 8673"
              />
            </div>
          </div>

          {/* Severity & Duration */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-zinc-900/40 p-3 rounded-xl border border-zinc-800/60">
            <div>
              <label className="block text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-400 mb-1.5">
                SEVERITY
              </label>
              <div className="grid grid-cols-4 gap-1">
                {SEVERITIES.map((s) => (
                  <button
                    type="button"
                    key={s.id}
                    onClick={() => setSeverityLevel(s.id)}
                    className={`py-1.5 px-2 rounded-lg border text-[10px] font-mono font-bold text-center transition-all ${
                      severityLevel === s.id
                        ? s.color
                        : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-400 mb-1.5">
                DURATION
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="5"
                  max="180"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-1.5 text-xs text-zinc-100 font-mono focus:border-rose-500 focus:outline-none"
                />
                <span className="text-xs font-mono text-zinc-400">min</span>
              </div>
            </div>
          </div>

          {/* Affected Route & Vehicle */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-400 mb-1">
                AFFECTED ROUTE (OPTIONAL)
              </label>
              <select
                value={affectedRouteId}
                onChange={(e) => setAffectedRouteId(Number(e.target.value))}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-zinc-100 font-mono focus:border-rose-500 focus:outline-none"
              >
                {[4, 1, 2, 3, 5, 9, 11, 16, 20].map((r) => (
                  <option key={r} value={r}>
                    Route {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-400 mb-1">
                AFFECTED BUS (OPTIONAL)
              </label>
              <input
                type="text"
                value={affectedVehicleId}
                onChange={(e) => setAffectedVehicleId(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-zinc-100 font-mono focus:border-rose-500 focus:outline-none"
                placeholder="e.g. BUS-17"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-400 mb-1">
              DESCRIPTION (OPTIONAL)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-zinc-100 font-mono focus:border-rose-500 focus:outline-none"
              placeholder="e.g. Accident blocking two lanes on corridor"
            />
          </div>

          {/* Photo / Evidence */}
          <div>
            <label className="block text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-400 mb-1">
              PHOTO / EVIDENCE
            </label>
            <EvidencePhotoPicker
              value={evidencePhoto}
              onChange={(photo) => setEvidencePhoto(photo)}
            />
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-between gap-3 pt-3 border-t border-zinc-800">
            <button
              type="button"
              onClick={() => {
                onReset();
                onClose();
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-800 text-xs font-mono font-bold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Scenario</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-mono font-bold transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white text-xs font-mono font-black shadow-[0_0_20px_rgba(225,29,72,0.4)] transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>INJECT INCIDENT</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default IncidentInjectionModal;
