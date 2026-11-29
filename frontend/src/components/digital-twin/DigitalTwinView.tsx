import React, { useState } from 'react';
import { useMechGuardStore } from '../../store/useMechGuardStore';
import { 
  Box, 
  Layers, 
  Maximize2, 
  RotateCw, 
  Thermometer, 
  Activity, 
  Cpu, 
  Info,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

export const DigitalTwinView: React.FC = () => {
  const { state } = useMechGuardStore();
  const [selectedPart, setSelectedPart] = useState<string>("motor");
  const [viewMode, setViewMode] = useState<"shaded" | "wireframe" | "thermal">("shaded");

  const isVibAlert = state.vibration_rms_g >= 1.4;
  const isTempAlert = state.temperature_c >= 45.0;

  const partDetails: Record<string, { title: string; desc: string; temp: number; vib: number; wear: string; status: string }> = {
    motor: {
      title: "DC Geared Motor Stator & Rotor",
      desc: "Primary drive unit with electromagnetic coil windings and internal planetary reduction gears.",
      temp: state.temperature_c,
      vib: state.vibration_rms_g * 0.9,
      wear: state.temperature_c > 50 ? "Elevated" : "Normal",
      status: state.temperature_c > 50 ? "WARNING" : "OPTIMAL"
    },
    bearing: {
      title: "Deep-Groove Bearing Assembly (Drive End)",
      desc: "Mounted ball bearings absorbing radial thrust from conveyor tension.",
      temp: state.temperature_c - 2.5,
      vib: state.vibration_rms_g,
      wear: state.vibration_rms_g > 1.4 ? "High Vibration Wear" : "Nominal",
      status: state.vibration_rms_g > 1.4 ? "ANOMALY" : "OPTIMAL"
    },
    coupler: {
      title: "Flexible Elastomer Shaft Coupler",
      desc: "Dampens torsional vibration between motor gearbox output shaft and conveyor drive roller.",
      temp: state.temperature_c - 5.0,
      vib: state.vibration_rms_g * 0.7,
      wear: "Nominal",
      status: "OPTIMAL"
    },
    belt: {
      title: "Conveyor Flat Belt & Return Rollers",
      desc: "Reinforced polyurethane industrial conveying belt spanning 1.8 meters.",
      temp: state.temperature_c - 8.0,
      vib: state.vibration_rms_g * 0.4,
      wear: state.motor_current_a > 1.8 ? "High Friction Tension" : "Normal",
      status: state.motor_current_a > 1.8 ? "OVERLOAD" : "OPTIMAL"
    }
  };

  const currentPart = partDetails[selectedPart];

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="glass-card p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#38D6E8]/10 border border-[#38D6E8]/30">
            <Box className="w-6 h-6 text-[#38D6E8]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-heading font-bold text-slate-100">
                Industrial Digital Twin Visualizer
              </h2>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#38D6E8]/20 text-[#38D6E8] border border-[#38D6E8]/40 font-bold">
                P1 Interactive Model
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Telemetry-coupled 3D state reflection with mechanical stress & infrared thermal gradient mapping
            </p>
          </div>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#080F1B] border border-slate-800 text-xs font-mono">
          <button
            onClick={() => setViewMode("shaded")}
            className={`px-3 py-1.5 rounded-lg transition ${
              viewMode === "shaded" ? "bg-[#38D6E8]/20 text-[#38D6E8] border border-[#38D6E8]/40" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Shaded Mesh
          </button>
          <button
            onClick={() => setViewMode("wireframe")}
            className={`px-3 py-1.5 rounded-lg transition ${
              viewMode === "wireframe" ? "bg-[#38D6E8]/20 text-[#38D6E8] border border-[#38D6E8]/40" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Wireframe
          </button>
          <button
            onClick={() => setViewMode("thermal")}
            className={`px-3 py-1.5 rounded-lg transition ${
              viewMode === "thermal" ? "bg-rose-500/20 text-rose-300 border border-rose-500/40" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Thermal IR
          </button>
        </div>
      </div>

      {/* Main 3D Twin Showcase + Hotspot Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Interactive 3D Canvas (Spans 2 cols) */}
        <div className="lg:col-span-2 glass-card p-6 flex flex-col justify-between min-h-[460px] relative overflow-hidden">
          {/* Top Controls Overlay */}
          <div className="flex items-center justify-between text-xs z-10">
            <span className="font-mono text-slate-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#38D6E8] animate-ping" />
              PHYSICAL ASSET ID: MOTOR_01 [ESP32 I2C LINKED]
            </span>
            <span className="font-mono text-slate-400">
              ROTATION: {state.motor_current_a > 0.3 ? "ACTIVE RUNNING" : "IDLE"}
            </span>
          </div>

          {/* Isometric Mechanical Graphic with Dynamic Vibration & Thermal Shaders */}
          <div className="relative h-96 flex items-center justify-center">
            {/* Ambient thermal background glow */}
            <div 
              className="absolute w-72 h-72 rounded-full blur-3xl transition-all duration-700 pointer-events-none"
              style={{
                backgroundColor: viewMode === "thermal"
                  ? (state.temperature_c >= 50 ? 'rgba(251, 122, 130, 0.6)' : 'rgba(245, 185, 94, 0.4)')
                  : (state.temperature_c >= 50 ? 'rgba(251, 122, 130, 0.35)' : 'rgba(56, 214, 232, 0.15)')
              }}
            />

            {/* Dynamic Oscillating Asset */}
            <div 
              className="relative transition-transform duration-75 select-none"
              style={{
                transform: isVibAlert 
                  ? `translate(${(Math.random() - 0.5) * 6}px, ${(Math.random() - 0.5) * 6}px) rotate(${isVibAlert ? (Math.random() - 0.5) * 1.5 : 0}deg)` 
                  : 'none'
              }}
            >
              <svg width="560" height="280" viewBox="0 0 560 280" fill="none" xmlns="http://www.w3.org/2000/svg">
                {/* Foundation Ground Plate */}
                <polygon points="40,220 520,220 480,260 0,260" fill="#080F1B" stroke="#1e293b" strokeWidth="2" />
                
                {/* Conveyor Bed Structure */}
                <polygon points="180,140 480,140 460,200 160,200" 
                  fill={viewMode === "wireframe" ? "none" : "#13283D"} 
                  stroke={viewMode === "thermal" ? "#F5B95E" : "#38D6E8"} 
                  strokeWidth="2" 
                />

                {/* Conveyor Belt Loop */}
                <rect x="220" y="110" width="260" height="25" rx="6" 
                  fill={viewMode === "wireframe" ? "none" : "#1e293b"} 
                  stroke="#64748B" 
                  strokeWidth="3" 
                  strokeDasharray={state.motor_current_a > 0.3 ? "10 5" : "none"}
                />

                {/* Main Motor Housing */}
                <g onClick={() => setSelectedPart("motor")} className="cursor-pointer group">
                  <rect x="60" y="100" width="120" height="110" rx="10" 
                    fill={viewMode === "thermal" 
                      ? (state.temperature_c > 50 ? "#FB7A82" : "#F5B95E") 
                      : (viewMode === "wireframe" ? "none" : "#13283D")
                    } 
                    stroke={selectedPart === "motor" ? "#38D6E8" : (isVibAlert ? "#FB7A82" : "#475569")} 
                    strokeWidth={selectedPart === "motor" ? "3" : "2"} 
                  />
                  {/* Cooling Fins */}
                  <line x1="80" y1="100" x2="80" y2="210" stroke="#38D6E8" strokeWidth="1.5" strokeOpacity="0.4" />
                  <line x1="100" y1="100" x2="100" y2="210" stroke="#38D6E8" strokeWidth="1.5" strokeOpacity="0.4" />
                  <line x1="120" y1="100" x2="120" y2="210" stroke="#38D6E8" strokeWidth="1.5" strokeOpacity="0.4" />
                  <line x1="140" y1="100" x2="140" y2="210" stroke="#38D6E8" strokeWidth="1.5" strokeOpacity="0.4" />
                </g>

                {/* Coupler Assembly */}
                <g onClick={() => setSelectedPart("coupler")} className="cursor-pointer">
                  <rect x="180" y="135" width="40" height="40" rx="4" 
                    fill={selectedPart === "coupler" ? "#38D6E8" : "#475569"} 
                    stroke="#94A3B8" 
                    strokeWidth="1.5" 
                  />
                </g>

                {/* Drive Pulley & Bearing End */}
                <g onClick={() => setSelectedPart("bearing")} className="cursor-pointer">
                  <circle cx="230" cy="155" r="35" 
                    fill={viewMode === "thermal" ? "#F5B95E" : "#080F1B"} 
                    stroke={selectedPart === "bearing" ? "#38D6E8" : (isVibAlert ? "#FB7A82" : "#38D6E8")} 
                    strokeWidth="3" 
                  />
                  <circle cx="230" cy="155" r="14" fill="#38D6E8" className={state.motor_current_a > 0.3 ? "animate-spin" : ""} />
                </g>

                {/* Idler Roller */}
                <g onClick={() => setSelectedPart("belt")} className="cursor-pointer">
                  <circle cx="480" cy="155" r="35" fill="#080F1B" stroke="#64748B" strokeWidth="3" />
                  <circle cx="480" cy="155" r="10" fill="#64748B" />
                </g>

                {/* Hotspot Pulse Badges */}
                <circle cx="120" cy="120" r="6" fill="#38D6E8" className="animate-ping" opacity="0.6" />
                <circle cx="120" cy="120" r="4" fill="#38D6E8" />
                <text x="128" y="123" fill="#38D6E8" fontSize="10" fontFamily="monospace">MOTOR</text>

                <circle cx="230" cy="125" r="6" fill={isVibAlert ? "#FB7A82" : "#61E7AD"} className="animate-ping" opacity="0.6" />
                <circle cx="230" cy="125" r="4" fill={isVibAlert ? "#FB7A82" : "#61E7AD"} />
                <text x="238" y="128" fill="#94A3B8" fontSize="10" fontFamily="monospace">BEARING</text>
              </svg>
            </div>
          </div>

          {/* Quick Hotspot Buttons */}
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-800 text-xs font-mono">
            <span className="text-slate-500">Inspect Subassembly:</span>
            {["motor", "bearing", "coupler", "belt"].map((part) => (
              <button
                key={part}
                onClick={() => setSelectedPart(part)}
                className={`px-3 py-1 rounded-lg uppercase transition ${
                  selectedPart === part
                    ? "bg-[#38D6E8] text-black font-bold"
                    : "bg-[#080F1B] text-slate-300 hover:bg-slate-800 border border-slate-800"
                }`}
              >
                {part}
              </button>
            ))}
          </div>
        </div>

        {/* Hotspot Inspector Panel */}
        <div className="glass-card p-6 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-xs font-mono uppercase text-[#38D6E8] font-semibold">
                Component Telemetry Telemetry
              </span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                currentPart.status === "OPTIMAL" ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300"
              }`}>
                {currentPart.status}
              </span>
            </div>

            <div>
              <h3 className="text-base font-heading font-bold text-slate-100">
                {currentPart.title}
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                {currentPart.desc}
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <div className="p-3 rounded-xl bg-[#080F1B] border border-slate-800 flex items-center justify-between font-mono text-xs">
                <span className="text-slate-400">Surface Temp:</span>
                <span className="font-bold text-slate-100">{currentPart.temp.toFixed(1)}°C</span>
              </div>
              <div className="p-3 rounded-xl bg-[#080F1B] border border-slate-800 flex items-center justify-between font-mono text-xs">
                <span className="text-slate-400">Vibration Stress:</span>
                <span className="font-bold text-slate-100">{currentPart.vib.toFixed(2)} g</span>
              </div>
              <div className="p-3 rounded-xl bg-[#080F1B] border border-slate-800 flex items-center justify-between font-mono text-xs">
                <span className="text-slate-400">Wear Estimation:</span>
                <span className="font-bold text-slate-100">{currentPart.wear}</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#13283D] border border-[#38D6E8]/30 mt-6 text-xs">
            <span className="text-[#38D6E8] font-mono font-bold block mb-1">
              ADVISORY MAINTENANCE NOTE
            </span>
            <p className="text-slate-300 text-[11px]">
              {state.recommendation.instruction}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
