import React from 'react';
import { Database } from 'lucide-react';

interface DemoDiagnosticsCardProps {
  isKolkata: boolean;
}

export const DemoDiagnosticsCard: React.FC<DemoDiagnosticsCardProps> = ({ isKolkata }) => (
  <div className="bg-[#FAF9F6] p-3.5 rounded-xl border border-[#E5E7EB] space-y-2">
    <span className="font-bold text-[#0F172A] flex items-center gap-1.5">
      <Database className="w-4 h-4 text-blue-600" />
      <span>Full-Stack Architecture Diagnostics</span>
    </span>

    <div className="space-y-1 text-xs font-mono">
      <div className="flex justify-between py-1 border-b border-gray-100">
        <span className="text-[#64748B]">Active Corridor:</span>
        <span className="text-emerald-700 font-bold">
          {isKolkata ? 'Howrah–Kharagpur (SER 115 km)' : 'Bhadrak–Puri (ECoR 206 km)'}
        </span>
      </div>
      <div className="flex justify-between py-1 border-b border-gray-100">
        <span className="text-[#64748B]">Backend REST API:</span>
        <span className="text-emerald-700 font-bold">FastAPI 0.115 (Port 8000)</span>
      </div>
      <div className="flex justify-between py-1 border-b border-gray-100">
        <span className="text-[#64748B]">WebSocket Stream:</span>
        <span className="text-emerald-700 font-bold">/ws/corridor (1.5s Ticks)</span>
      </div>
      <div className="flex justify-between py-1 border-b border-gray-100">
        <span className="text-[#64748B]">Vector Basemap:</span>
        <span className="text-emerald-700 font-bold">Mapbox Light + OSM Fallback</span>
      </div>
      <div className="flex justify-between py-1 border-b border-gray-100">
        <span className="text-[#64748B]">Map Renderer:</span>
        <span className="text-emerald-700 font-bold">MapLibre GL 60 FPS WebGL</span>
      </div>
      <div className="flex justify-between py-1 border-b border-gray-100">
        <span className="text-[#64748B]">ML Quantile Engine:</span>
        <span className="text-emerald-700 font-bold">LightGBM CQR Non-Crossing</span>
      </div>
      <div className="flex justify-between py-1">
        <span className="text-[#64748B]">Highway Routing:</span>
        <span className="text-emerald-700 font-bold">
          {isKolkata ? 'Kona Expressway & NH-16 Calibrated' : 'NH-16 Real-Time Calibrated'}
        </span>
      </div>
    </div>
  </div>
);
