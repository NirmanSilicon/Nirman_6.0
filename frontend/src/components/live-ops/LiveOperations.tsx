import React from 'react';
import { useMechGuardStore } from '../../store/useMechGuardStore';
import { WorkerFigure } from '../safety/WorkerFigure';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip 
} from 'recharts';
import { 
  ShieldCheck, 
  ShieldAlert, 
  AlertTriangle, 
  Thermometer, 
  Zap, 
  Waves, 
  CheckCircle2, 
  ChevronRight,
  Eye,
  Radio,
  Cpu
} from 'lucide-react';

export const LiveOperations: React.FC = () => {
  const { state, history } = useMechGuardStore();

  const isVibAlert = state.vibration_rms_g >= 1.4;
  const isTempAlert = state.temperature_c >= 45.0;
  const isCurrAlert = state.motor_current_a >= 1.8;

  // Severity color maps
  const getSeverityBadge = (sev: string) => {
    if (sev === "CRITICAL") return "bg-[#FB7A82]/20 text-[#FB7A82] border-[#FB7A82]/40";
    if (sev === "WARNING") return "bg-[#F5B95E]/20 text-[#F5B95E] border-[#F5B95E]/40";
    return "bg-[#61E7AD]/20 text-[#61E7AD] border-[#61E7AD]/40";
  };

  return (
    <div className="space-y-6">
      {/* Top Banner: Actionable Prescriptive Recommendation */}
      <div className={`p-4 rounded-xl border flex items-center justify-between transition-all ${
        state.risk.score >= 80
          ? "bg-[#FB7A82]/15 border-[#FB7A82]/40 shadow-criticalGlow"
          : state.risk.score >= 40
          ? "bg-[#F5B95E]/15 border-[#F5B95E]/40 shadow-warningGlow"
          : "bg-[#13283D]/60 border-[#38D6E8]/20"
      }`}>
        <div className="flex items-center gap-3.5">
          <div className={`p-2.5 rounded-lg ${
            state.risk.score >= 60 ? "bg-rose-500/20 text-rose-400" : "bg-[#38D6E8]/20 text-[#38D6E8]"
          }`}>
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono uppercase font-bold tracking-wider text-slate-400">
                AI Prescriptive Action [{state.recommendation.priority}]
              </span>
              {state.risk.active_rules.length > 0 && (
                <span className="text-[10px] bg-rose-500/30 text-rose-200 border border-rose-500/50 px-2 py-0.5 rounded-full font-mono font-semibold">
                  {state.risk.active_rules[0]}
                </span>
              )}
            </div>
            <p className="text-sm font-semibold text-slate-100 mt-0.5">
              {state.recommendation.instruction}
            </p>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-2 text-xs font-mono text-[#38D6E8]">
          <span>ACTION CODE: {state.recommendation.action}</span>
          <ChevronRight className="w-4 h-4" />
        </div>
      </div>

      {/* 4-Panel Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* PANEL 1: Telemetry-Linked Digital Twin Visualizer */}
        <div className="glass-card p-5 relative overflow-hidden flex flex-col justify-between min-h-[340px]">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#38D6E8]" />
              <h3 className="font-heading font-semibold text-sm tracking-wide text-slate-200">
                CONVEYOR DRIVE DIGITAL TWIN (P1)
              </h3>
            </div>
            <span className={`text-[11px] font-mono px-2 py-0.5 rounded border ${getSeverityBadge(state.diagnostics.severity)}`}>
              {state.diagnostics.severity} ({state.diagnostics.health_index}%)
            </span>
          </div>

          {/* Interactive Motor & Belt SVG Visualizer */}
          <div className="relative h-56 flex items-center justify-center">
            {/* Ambient heat glow */}
            <div 
              className="absolute w-44 h-44 rounded-full blur-2xl transition-all duration-700 pointer-events-none"
              style={{
                backgroundColor: state.temperature_c >= 55 ? 'rgba(251, 122, 130, 0.45)' : 
                                 state.temperature_c >= 40 ? 'rgba(245, 185, 94, 0.35)' : 
                                 'rgba(56, 214, 232, 0.15)'
              }}
            />

            {/* Conveyor & Motor Animated Assembly */}
            <div 
              className="relative transition-transform duration-100"
              style={{
                transform: isVibAlert ? `translate(${(Math.random() - 0.5) * 4}px, ${(Math.random() - 0.5) * 4}px)` : 'none'
              }}
            >
              <svg width="340" height="160" viewBox="0 0 340 160" fill="none" xmlns="http://www.w3.org/2000/svg">
                {/* Motor Body */}
                <rect x="30" y="35" width="90" height="90" rx="8" fill="#13283D" stroke={isVibAlert ? "#FB7A82" : "#38D6E8"} strokeWidth="2" />
                {/* Motor Cooling Fins */}
                <line x1="45" y1="35" x2="45" y2="125" stroke="#38D6E8" strokeWidth="1.5" strokeOpacity="0.4" />
                <line x1="60" y1="35" x2="60" y2="125" stroke="#38D6E8" strokeWidth="1.5" strokeOpacity="0.4" />
                <line x1="75" y1="35" x2="75" y2="125" stroke="#38D6E8" strokeWidth="1.5" strokeOpacity="0.4" />
                <line x1="90" y1="35" x2="90" y2="125" stroke="#38D6E8" strokeWidth="1.5" strokeOpacity="0.4" />
                
                {/* Shaft & Coupler */}
                <rect x="120" y="70" width="30" height="20" fill="#94A3B8" />
                
                {/* Drive Pulley Wheel */}
                <circle cx="170" cy="80" r="30" fill="#080F1B" stroke="#38D6E8" strokeWidth="3" />
                <circle cx="170" cy="80" r="10" fill="#38D6E8" className={state.motor_current_a > 0.3 ? "animate-spin" : ""} />

                {/* Conveyor Belt Loop */}
                <path d="M 170 50 L 300 50 A 30 30 0 0 1 300 110 L 170 110" stroke="#64748B" strokeWidth="6" strokeDasharray="6 4" />
                
                {/* Driven Pulley */}
                <circle cx="300" cy="80" r="30" fill="#080F1B" stroke="#64748B" strokeWidth="3" />

                {/* Sensor Indicators */}
                {/* MPU6050 Vibration Indicator */}
                <circle cx="75" cy="50" r="5" fill={isVibAlert ? "#FB7A82" : "#61E7AD"}>
                  <animate attributeName="r" values="4;6;4" dur="1s" repeatCount="indefinite" />
                </circle>
                <text x="50" y="25" fill="#94A3B8" fontSize="10" fontFamily="monospace">MPU-6050</text>

                {/* DS18B20 Temp Indicator */}
                <circle cx="75" cy="110" r="5" fill={isTempAlert ? "#FB7A82" : "#61E7AD"} />
                <text x="50" y="145" fill="#94A3B8" fontSize="10" fontFamily="monospace">DS18B20</text>
              </svg>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-xs font-mono">
            <div>
              <span className="text-slate-500 block">Vibration RMS</span>
              <span className={`font-bold text-sm ${isVibAlert ? "text-[#FB7A82]" : "text-slate-200"}`}>
                {state.vibration_rms_g} g
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Surface Temp</span>
              <span className={`font-bold text-sm ${isTempAlert ? "text-[#FB7A82]" : "text-slate-200"}`}>
                {state.temperature_c}°C
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Motor Current</span>
              <span className={`font-bold text-sm ${isCurrAlert ? "text-[#FB7A82]" : "text-slate-200"}`}>
                {state.motor_current_a} A
              </span>
            </div>
          </div>
        </div>

        {/* PANEL 2: Worker Safety Copilot & CCTV Stream Overlay */}
        <div className="glass-card p-5 flex flex-col justify-between min-h-[340px]">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#38D6E8]" />
              <h3 className="font-heading font-semibold text-sm tracking-wide text-slate-200">
                WORKER SAFETY COPILOT [CCTV CAM-01]
              </h3>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-400">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              <span>YOLO PPE DETECTOR</span>
            </div>
          </div>

          {/* CCTV Feed Canvas with Hazardous Zone & Bounding Box */}
          <div className="relative h-56 rounded-lg bg-[#080F1B] border border-slate-800 overflow-hidden flex items-center justify-center">
            {/* Industrial Plant Background Grid */}
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#38D6E8_1px,transparent_1px)] [background-size:16px_16px]" />

            {/* Polygon Hazardous Zone Overlay */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
              <polygon
                points="40,45 85,45 95,95 35,95"
                fill={state.safety.zone_violation ? "rgba(251, 122, 130, 0.25)" : "rgba(245, 185, 94, 0.15)"}
                stroke={state.safety.zone_violation ? "#FB7A82" : "#F5B95E"}
                strokeWidth="1.5"
                strokeDasharray={state.safety.zone_violation ? "none" : "3 2"}
              />
              <text x="45" y="52" fill="#F5B95E" fontSize="4" fontFamily="monospace">
                HAZARD PERIMETER
              </text>
            </svg>

            {/* Simulated Detected Worker with Bounding Box and Body Graphic */}
            {state.safety.persons_detected > 0 ? (
              <div 
                className={`absolute transition-all duration-500 rounded-lg p-1 border-2 flex flex-col justify-between overflow-hidden ${
                  state.safety.zone_violation || state.safety.missing_ppe.length > 0
                    ? "border-[#FB7A82] bg-[#FB7A82]/15 shadow-criticalGlow"
                    : "border-[#61E7AD] bg-[#61E7AD]/10"
                }`}
                style={{
                  top: state.safety.zone_violation ? "42%" : "25%",
                  left: state.safety.zone_violation ? "54%" : "14%",
                  width: "105px",
                  height: "155px"
                }}
              >
                <div className="text-[9px] font-mono font-bold space-y-0.5 z-10">
                  <div className={`px-1 rounded text-black font-extrabold flex items-center justify-between ${
                    state.safety.zone_violation ? "bg-[#FB7A82]" : "bg-[#61E7AD]"
                  }`}>
                    <span>WORKER #01</span>
                    <span className="text-[7px]">0.94</span>
                  </div>
                  {state.safety.missing_ppe.includes("helmet") ? (
                    <div className="bg-rose-500 text-white px-1 rounded text-[7px] font-semibold">NO HELMET</div>
                  ) : (
                    <div className="bg-emerald-600 text-white px-1 rounded text-[7px]">HELMET OK</div>
                  )}
                  {state.safety.zone_violation && (
                    <div className="bg-rose-600 text-white px-1 rounded text-[7px] animate-pulse">ZONE BREACH</div>
                  )}
                </div>

                {/* Worker Silhouette & PPE Graphic */}
                <div className="flex-1 w-full flex items-end justify-center pt-0.5">
                  <WorkerFigure 
                    hasHelmet={!state.safety.missing_ppe.includes("helmet")}
                    hasVest={!state.safety.missing_ppe.includes("vest")}
                    inZone={state.safety.zone_violation}
                  />
                </div>
              </div>
            ) : (
              <span className="text-slate-500 font-mono text-xs">No personnel in camera view</span>
            )}

            {/* Camera Overlay HUD */}
            <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-[10px] font-mono text-slate-400 bg-black/60 px-2.5 py-1 rounded">
              <span>FPS: 14.8 | RES: 640x480</span>
              <span>ZONE STATUS: {state.safety.zone_violation ? "BREACHED" : "CLEAR"}</span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">PPE Compliance:</span>
              {state.safety.missing_ppe.length === 0 ? (
                <span className="text-[#61E7AD] font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> 100% Compliant
                </span>
              ) : (
                <span className="text-[#FB7A82] font-semibold">
                  Missing {state.safety.missing_ppe.join(", ")}
                </span>
              )}
            </div>
            <span className="text-slate-500 font-mono text-[11px]">Cam: Logitech C920 / RTSP</span>
          </div>
        </div>

        {/* PANEL 3: Live Synchronized Telemetry Graphs */}
        <div className="glass-card p-5 min-h-[300px]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Waves className="w-4 h-4 text-[#38D6E8]" />
              <h3 className="font-heading font-semibold text-sm tracking-wide text-slate-200">
                REAL-TIME TELEMETRY (100 Hz Streaming)
              </h3>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-mono">
              <span className="flex items-center gap-1 text-[#38D6E8]">
                <span className="w-2 h-2 rounded-full bg-[#38D6E8]" /> Vibration RMS
              </span>
              <span className="flex items-center gap-1 text-[#F5B95E]">
                <span className="w-2 h-2 rounded-full bg-[#F5B95E]" /> Temperature
              </span>
              <span className="flex items-center gap-1 text-[#8B5CF6]">
                <span className="w-2 h-2 rounded-full bg-[#8B5CF6]" /> Current
              </span>
            </div>
          </div>

          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history.length > 0 ? history : [{ time: '0', vibration: 0.44, temperature: 32, current: 0.85 }]}>
                <defs>
                  <linearGradient id="vibGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38D6E8" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#38D6E8" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F5B95E" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#F5B95E" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="time" stroke="#475569" tick={{ fontSize: 10 }} />
                <YAxis stroke="#475569" tick={{ fontSize: 10 }} domain={['auto', 'auto']} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#080F1B', borderColor: '#38D6E8', borderRadius: '8px', fontSize: '11px' }} 
                />
                <Area type="monotone" dataKey="vibration" stroke="#38D6E8" fillOpacity={1} fill="url(#vibGrad)" strokeWidth={2} isAnimationActive={false} />
                <Area type="monotone" dataKey="temperature" stroke="#F5B95E" fillOpacity={1} fill="url(#tempGrad)" strokeWidth={1.5} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center justify-between text-slate-500 text-xs font-mono pt-3 border-t border-slate-800">
            <span>Dominant Frequency: {state.dominant_frequency_hz} Hz</span>
            <span>Rolling Window: 3.0s (300 samples)</span>
          </div>
        </div>

        {/* PANEL 4: AI Diagnostics & Unified Risk Correlation Engine */}
        <div className="glass-card p-5 min-h-[300px] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#8B5CF6]" />
                <h3 className="font-heading font-semibold text-sm tracking-wide text-slate-200">
                  AI RISK CORRELATION ENGINE (R1 - R4)
                </h3>
              </div>
              <span className="text-xs font-mono text-[#8B5CF6] font-semibold">
                Risk = M + P + Z + C
              </span>
            </div>

            {/* Heuristic Formula Breakdown */}
            <div className="grid grid-cols-4 gap-2 text-center my-3 font-mono">
              <div className="p-2 rounded-lg bg-[#080F1B] border border-slate-800">
                <span className="text-[10px] text-slate-500 block">Machine (M)</span>
                <span className="text-sm font-bold text-slate-200">+{state.risk.machine_component}</span>
              </div>
              <div className="p-2 rounded-lg bg-[#080F1B] border border-slate-800">
                <span className="text-[10px] text-slate-500 block">PPE (P)</span>
                <span className="text-sm font-bold text-slate-200">+{state.risk.ppe_component}</span>
              </div>
              <div className="p-2 rounded-lg bg-[#080F1B] border border-slate-800">
                <span className="text-[10px] text-slate-500 block">Zone (Z)</span>
                <span className="text-sm font-bold text-slate-200">+{state.risk.zone_component}</span>
              </div>
              <div className="p-2 rounded-lg bg-[#080F1B] border border-slate-800">
                <span className="text-[10px] text-slate-500 block">Correlation (C)</span>
                <span className={`text-sm font-bold ${state.risk.correlation_bonus > 0 ? "text-[#FB7A82]" : "text-slate-400"}`}>
                  +{state.risk.correlation_bonus}
                </span>
              </div>
            </div>

            {/* Active Factor List */}
            <div className="space-y-1.5 my-3">
              <span className="text-[11px] font-mono text-slate-400 uppercase font-semibold">Active Risk Factors:</span>
              <div className="space-y-1">
                {state.risk.factors.map((f, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs text-slate-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#FB7A82]" />
                    <span>{f}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#13283D]/80 border border-slate-700/60 flex items-center justify-between text-xs">
            <div>
              <span className="text-slate-400 block text-[11px]">Anomaly Score (Isolation Forest)</span>
              <span className="font-mono font-bold text-[#38D6E8] text-sm">
                {state.diagnostics.anomaly_score} / 1.00
              </span>
            </div>
            <div className="text-right">
              <span className="text-slate-400 block text-[11px]">Probable Fault</span>
              <span className="font-semibold text-slate-200">
                {state.diagnostics.probable_fault || "No Anomaly Detected"}
              </span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
