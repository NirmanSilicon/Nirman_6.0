import React from 'react';
import { Source, Layer } from 'react-map-gl/maplibre';
import { Flame, X, Layers, Activity } from 'lucide-react';

export type HeatmapMetric = 'CROWDING' | 'PREDICTED_CROWDING' | 'DEMAND' | 'PREDICTED_DEMAND';

interface DemandHeatmapLayerProps {
  isVisible: boolean;
  metric: HeatmapMetric;
  onMetricChange: (m: HeatmapMetric) => void;
  stops: any[];
  heatmapGeojson?: any;
}

export const DemandHeatmapLayer: React.FC<DemandHeatmapLayerProps> = ({
  isVisible,
  metric,
  stops,
  heatmapGeojson,
}) => {
  if (!isVisible) return null;

  // Build GeoJSON features from stops if heatmapGeojson not provided
  const geojson = heatmapGeojson || {
    type: 'FeatureCollection',
    features: stops.map((s) => {
      const lat = s.lat || 20.29;
      const lon = s.lon || 85.83;
      const cap = s.capacity || 150;
      const queue = s.queue_count || Math.round(cap * 0.4);
      const crowding = s.crowding_ratio || Math.min(1.0, queue / cap);
      const demand = s.current_demand || Math.round(queue * 1.8);

      let weight = crowding;
      if (metric === 'PREDICTED_CROWDING') weight = s.predicted_crowding_ratio || Math.min(1.0, crowding * 1.2);
      else if (metric === 'DEMAND') weight = Math.min(1.0, demand / (cap * 2.0));
      else if (metric === 'PREDICTED_DEMAND') weight = Math.min(1.0, (demand * 1.25) / (cap * 2.0));

      return {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [lon, lat] },
        properties: {
          id: s.id,
          name: s.name,
          weight: Math.max(0.1, weight),
          crowding_ratio: crowding,
          demand,
        },
      };
    }),
  };

  return (
    <Source id="demand-heatmap-source" type="geojson" data={geojson}>
      {/* Heatmap blur radius layer */}
      <Layer
        id="demand-heatmap-blur"
        type="heatmap"
        paint={{
          'heatmap-weight': ['get', 'weight'],
          'heatmap-intensity': 1.6,
          'heatmap-color': [
            'interpolate',
            ['linear'],
            ['heatmap-density'],
            0,
            'rgba(0, 0, 0, 0)',
            0.2,
            'rgba(34, 197, 94, 0.65)',   // Green (Low)
            0.45,
            'rgba(234, 179, 8, 0.8)',    // Yellow (Moderate)
            0.7,
            'rgba(249, 115, 22, 0.9)',   // Orange (High)
            1.0,
            'rgba(239, 68, 68, 0.98)',   // Red (Critical)
          ],
          'heatmap-radius': 42,
          'heatmap-opacity': 0.8,
        }}
      />

      {/* Pulse circles on high-density nodes */}
      <Layer
        id="demand-heatmap-points"
        type="circle"
        paint={{
          'circle-radius': ['interpolate', ['linear'], ['get', 'weight'], 0.1, 5, 1.0, 14],
          'circle-color': [
            'interpolate',
            ['linear'],
            ['get', 'weight'],
            0.1,
            '#22c55e',
            0.4,
            '#eab308',
            0.7,
            '#f97316',
            1.0,
            '#ef4444',
          ],
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff',
          'circle-opacity': 0.9,
        }}
      />
    </Source>
  );
};

interface DemandHeatmapWidgetProps {
  isVisible: boolean;
  metric: HeatmapMetric;
  onMetricChange: (m: HeatmapMetric) => void;
  onClose?: () => void;
  className?: string;
}

export const DemandHeatmapWidget: React.FC<DemandHeatmapWidgetProps> = ({
  isVisible,
  metric,
  onMetricChange,
  onClose,
  className = '',
}) => {
  if (!isVisible) return null;

  return (
    <div
      className={`bg-zinc-950/95 border-2 border-orange-500/80 backdrop-blur-2xl p-3.5 rounded-2xl shadow-[0_0_35px_rgba(249,115,22,0.35)] font-mono text-xs text-zinc-100 pointer-events-auto w-72 z-50 animate-in fade-in zoom-in-95 duration-200 ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-2.5 pb-2 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-orange-600/30 border border-orange-500/60 flex items-center justify-center text-orange-400 shadow-[0_0_10px_rgba(249,115,22,0.5)]">
            <Flame className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider text-white">Demand Heatmap</h4>
            <span className="text-[9px] text-orange-400 font-bold block">ACTIVE SPATIAL OVERLAY</span>
          </div>
        </div>

        {onClose && (
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
            title="Hide Heatmap"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Metric Selector Tabs */}
      <div className="mb-3">
        <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1.5">
          Select Metric:
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {[
            { id: 'CROWDING' as const, label: '👥 Crowding' },
            { id: 'PREDICTED_CROWDING' as const, label: '📈 Pred. Crowd' },
            { id: 'DEMAND' as const, label: '🎫 Demand' },
            { id: 'PREDICTED_DEMAND' as const, label: '🔮 Pred. Demand' },
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => onMetricChange(m.id)}
              className={`px-2.5 py-1.5 text-[10px] rounded-xl transition-all font-bold text-left truncate border ${
                metric === m.id
                  ? 'bg-gradient-to-r from-orange-600 to-amber-600 text-white border-orange-400 shadow-md shadow-orange-950 scale-[1.02]'
                  : 'bg-zinc-900/90 text-zinc-400 hover:text-zinc-200 border-zinc-800 hover:border-zinc-700'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Density Scale Legend */}
      <div className="bg-zinc-900/80 p-2 rounded-xl border border-zinc-800/80 space-y-1.5">
        <div className="flex items-center justify-between text-[10px] font-bold">
          <span className="text-zinc-400">Intensity Scale:</span>
          <span className="text-orange-400">0% → 100%</span>
        </div>
        <div className="grid grid-cols-4 gap-1 text-[9px] text-center font-bold">
          <div className="flex flex-col items-center gap-1 bg-zinc-950/60 p-1 rounded-lg border border-emerald-500/30">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(34,197,94,0.8)]" />
            <span className="text-emerald-400">Low</span>
          </div>
          <div className="flex flex-col items-center gap-1 bg-zinc-950/60 p-1 rounded-lg border border-amber-500/30">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-[0_0_6px_rgba(234,179,8,0.8)]" />
            <span className="text-amber-400">Mod</span>
          </div>
          <div className="flex flex-col items-center gap-1 bg-zinc-950/60 p-1 rounded-lg border border-orange-500/30">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500 shadow-[0_0_6px_rgba(249,115,22,0.8)]" />
            <span className="text-orange-400">High</span>
          </div>
          <div className="flex flex-col items-center gap-1 bg-zinc-950/60 p-1 rounded-lg border border-rose-500/30">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-[0_0_6px_rgba(239,68,68,0.9)]" />
            <span className="text-rose-400">Critical</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DemandHeatmapLayer;
