import React from 'react';
import { useMechGuardStore } from '../../store/useMechGuardStore';
import { ShieldAlert, Activity, Wifi, WifiOff, AlertTriangle, Play, Sparkles } from 'lucide-react';

export const Header: React.FC = () => {
  const { state, wsConnected } = useMechGuardStore();

  const getRiskColor = (score: number) => {
    if (score >= 80) return "text-[#FB7A82] border-[#FB7A82] bg-[#FB7A82]/10 shadow-[0_0_15px_rgba(251,122,130,0.3)]";
    if (score >= 60) return "text-[#F5B95E] border-[#F5B95E] bg-[#F5B95E]/10";
    if (score >= 30) return "text-yellow-400 border-yellow-400/40 bg-yellow-400/10";
    return "text-[#61E7AD] border-[#61E7AD] bg-[#61E7AD]/10";
  };

  const triggerScenario = async (mode: string) => {
    if (mode === "safe") {
      await fetch("http://localhost:8000/api/v1/safety/update?persons=1&missing_helmet=false&missing_vest=false&zone_violation=false", { method: "POST" });
    } else if (mode === "ppe_breach") {
      await fetch("http://localhost:8000/api/v1/safety/update?persons=1&missing_helmet=true&missing_vest=false&zone_violation=false", { method: "POST" });
    } else if (mode === "zone_breach") {
      await fetch("http://localhost:8000/api/v1/safety/update?persons=1&missing_helmet=true&missing_vest=false&zone_violation=true", { method: "POST" });
    }
  };

  return (
    <header className="h-16 border-b border-[#38D6E8]/20 bg-[#080F1B]/90 backdrop-blur-md px-6 flex items-center justify-between z-20">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-[#38D6E8]/10 border border-[#38D6E8]/30">
            <ShieldAlert className="w-5 h-5 text-[#38D6E8]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-heading font-bold text-lg tracking-wider text-slate-100">MECHGUARD</span>
              <span className="text-[10px] font-mono uppercase bg-[#8B5CF6]/20 text-[#8B5CF6] border border-[#8B5CF6]/40 px-1.5 py-0.5 rounded font-semibold">
                Industry 5.0
              </span>
            </div>
            <p className="text-[11px] text-[#94A3B8]">AstraX Unified Safety & Diagnostics</p>
          </div>
        </div>

        <div className="h-6 w-[1px] bg-slate-800 mx-2 hidden md:block" />

        {/* Machine Badge */}
        <div className="hidden lg:flex items-center gap-2 px-3 py-1 rounded-md bg-[#13283D]/60 border border-slate-700/60 text-xs">
          <Activity className="w-3.5 h-3.5 text-[#38D6E8]" />
          <span className="text-slate-400">Target:</span>
          <span className="font-mono font-medium text-slate-200">{state.machine_id}</span>
          <span className="text-[10px] text-slate-500 font-mono">[{state.protocol.toUpperCase()}]</span>
        </div>
      </div>

      {/* Center Scenario Injector for Live Judging */}
      <div className="hidden xl:flex items-center gap-2 bg-[#13283D]/50 border border-slate-700/40 px-3 py-1.5 rounded-lg text-xs">
        <Sparkles className="w-3.5 h-3.5 text-[#38D6E8]" />
        <span className="text-slate-400 font-medium">Demo Injection:</span>
        <button
          onClick={() => triggerScenario("safe")}
          className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 transition text-[11px] border border-emerald-500/40"
        >
          Normal
        </button>
        <button
          onClick={() => triggerScenario("ppe_breach")}
          className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 transition text-[11px] border border-amber-500/40"
        >
          No Helmet
        </button>
        <button
          onClick={() => triggerScenario("zone_breach")}
          className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 transition text-[11px] border border-rose-500/40"
        >
          Zone Breach
        </button>
      </div>

      <div className="flex items-center gap-4">
        {/* Sensor & Stream Status */}
        <div className="flex items-center gap-2">
          {state.sensor_status === "CONNECTED" && wsConnected ? (
            <div className="flex items-center gap-1.5 text-xs text-[#61E7AD] bg-[#61E7AD]/10 border border-[#61E7AD]/30 px-2.5 py-1 rounded-full">
              <span className="w-2 h-2 rounded-full bg-[#61E7AD] animate-pulse" />
              <Wifi className="w-3.5 h-3.5" />
              <span className="font-mono">LIVE ESP32</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-xs text-[#FB7A82] bg-[#FB7A82]/10 border border-[#FB7A82]/30 px-2.5 py-1 rounded-full">
              <WifiOff className="w-3.5 h-3.5" />
              <span className="font-mono">{state.sensor_status}</span>
            </div>
          )}
        </div>

        {/* Unified Risk Score Meter */}
        <div className={`flex items-center gap-2 px-3.5 py-1 rounded-lg border font-mono text-xs font-semibold ${getRiskColor(state.risk.score)}`}>
          <AlertTriangle className="w-4 h-4" />
          <span>RISK: {state.risk.score}/100</span>
          <span className="text-[10px] uppercase tracking-wide">({state.risk.level})</span>
        </div>
      </div>
    </header>
  );
};
