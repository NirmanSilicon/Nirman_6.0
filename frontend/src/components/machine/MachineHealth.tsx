import React, { useMemo } from 'react';
import { useMechGuardStore } from '../../store/useMechGuardStore';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid 
} from 'recharts';
import { 
  Activity, 
  Thermometer, 
  Zap, 
  AlertTriangle, 
  CheckCircle2, 
  Gauge, 
  Cpu, 
  RotateCw,
  Wrench,
  Radio
} from 'lucide-react';

export const MachineHealth: React.FC = () => {
  const { state, history } = useMechGuardStore();

  // Synthetic 16-bin FFT Spectrum derived from dominant frequency and harmonics
  const fftData = useMemo(() => {
    const dom = state.dominant_frequency_hz || 25.0;
    const baseAmp = state.vibration_rms_g;
    const bins = [5, 10, 15, 20, 25, 30, 35, 40, 50, 60, 75, 90, 100, 120, 150, 180];
    
    return bins.map((freq) => {
      let amp = 0.05 + Math.random() * 0.08;
      // Fundamental peak
      if (Math.abs(freq - dom) <= 6) {
        amp += baseAmp * 0.85;
      }
      // 2nd harmonic peak
      if (Math.abs(freq - (dom * 2)) <= 8) {
        amp += baseAmp * 0.45;
      }
      return {
        freq: `${freq}Hz`,
        amplitude: parseFloat(amp.toFixed(3))
      };
    });
  }, [state.dominant_frequency_hz, state.vibration_rms_g]);

  const componentsHealth = [
    { name: "Drive Motor Stator", health: state.temperature_c > 50 ? 64 : 96, status: state.temperature_c > 50 ? "WARNING" : "HEALTHY", wear: "Low" },
    { name: "Deep-Groove Ball Bearings", health: state.vibration_rms_g > 1.4 ? 52 : 94, status: state.vibration_rms_g > 1.4 ? "ANOMALY" : "HEALTHY", wear: state.vibration_rms_g > 1.4 ? "Moderate" : "Normal" },
    { name: "Flexible Drive Coupler", health: state.vibration_rms_g > 2.0 ? 45 : 98, status: state.vibration_rms_g > 2.0 ? "CRITICAL" : "HEALTHY", wear: "Normal" },
    { name: "Conveyor Belt Tension", health: state.motor_current_a > 1.8 ? 58 : 92, status: state.motor_current_a > 1.8 ? "OVERLOAD" : "HEALTHY", wear: "Minimal" },
  ];

  return (
    <div className="space-y-6">
      {/* Top Overview Banner */}
      <div className="glass-card p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#38D6E8]/10 border border-[#38D6E8]/30">
              <Activity className="w-6 h-6 text-[#38D6E8]" />
            </div>
            <div>
              <h2 className="text-xl font-heading font-bold text-slate-100">
                Machine Health Diagnostics — {state.machine_id}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Multi-axis vibration spectroscopy, thermal dissipation, and electrical load profiling
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-[#080F1B] border border-slate-800 text-right">
            <span className="text-[10px] font-mono text-slate-500 uppercase block">Overall Health</span>
            <span className={`text-xl font-mono font-bold ${
              state.diagnostics.health_index >= 80 ? "text-[#61E7AD]" :
              state.diagnostics.health_index >= 50 ? "text-[#F5B95E]" : "text-[#FB7A82]"
            }`}>
              {state.diagnostics.health_index}%
            </span>
          </div>
          <div className="px-4 py-2 rounded-xl bg-[#080F1B] border border-slate-800 text-right">
            <span className="text-[10px] font-mono text-slate-500 uppercase block">Fault Prediction</span>
            <span className="text-xs font-mono font-bold text-[#38D6E8]">
              {state.diagnostics.prediction}
            </span>
          </div>
        </div>
      </div>

      {/* 4 Metric KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono">VIBRATION RMS</span>
            <Radio className="w-4 h-4 text-[#38D6E8]" />
          </div>
          <div className="text-2xl font-mono font-bold text-slate-100">
            {state.vibration_rms_g} <span className="text-xs font-normal text-slate-400">g</span>
          </div>
          <div className="text-[11px] font-mono text-slate-500 mt-2 flex items-center justify-between">
            <span>Peak: {state.vibration_peak_g} g</span>
            <span>Crest: {(state.vibration_peak_g / (state.vibration_rms_g || 1)).toFixed(2)}</span>
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono">SURFACE TEMPERATURE</span>
            <Thermometer className="w-4 h-4 text-[#F5B95E]" />
          </div>
          <div className="text-2xl font-mono font-bold text-slate-100">
            {state.temperature_c} <span className="text-xs font-normal text-slate-400">°C</span>
          </div>
          <div className="text-[11px] font-mono text-slate-500 mt-2 flex items-center justify-between">
            <span>Max Limit: 65.0°C</span>
            <span className={state.temperature_c > 50 ? "text-[#FB7A82]" : "text-[#61E7AD]"}>
              {state.temperature_c > 50 ? "Elevated" : "Nominal"}
            </span>
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono">MOTOR CURRENT</span>
            <Zap className="w-4 h-4 text-[#8B5CF6]" />
          </div>
          <div className="text-2xl font-mono font-bold text-slate-100">
            {state.motor_current_a} <span className="text-xs font-normal text-slate-400">A</span>
          </div>
          <div className="text-[11px] font-mono text-slate-500 mt-2 flex items-center justify-between">
            <span>Idle Baseline: 0.25 A</span>
            <span>Rated: 1.80 A</span>
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono">DOMINANT FREQ</span>
            <Cpu className="w-4 h-4 text-[#61E7AD]" />
          </div>
          <div className="text-2xl font-mono font-bold text-slate-100">
            {state.dominant_frequency_hz} <span className="text-xs font-normal text-slate-400">Hz</span>
          </div>
          <div className="text-[11px] font-mono text-slate-500 mt-2 flex items-center justify-between">
            <span>Shaft RPM: {(state.dominant_frequency_hz * 60).toFixed(0)}</span>
            <span>Sampling: 100 Hz</span>
          </div>
        </div>
      </div>

      {/* Vibration FFT Spectrum & Dynamic Current Wave */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* FFT Bar Spectrum */}
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-heading font-semibold text-sm text-slate-100">
                Fast Fourier Transform (FFT) Frequency Spectrum
              </h3>
              <p className="text-[11px] text-slate-400">
                100 Hz discrete frequency bins showing rotational unbalance & bearing defects
              </p>
            </div>
            <span className="text-xs font-mono text-[#38D6E8] bg-[#38D6E8]/10 px-2 py-0.5 rounded border border-[#38D6E8]/30">
              Peak: {state.dominant_frequency_hz} Hz
            </span>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={fftData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="freq" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#080F1B', borderColor: '#38D6E8', borderRadius: '8px', fontSize: '11px' }}
                />
                <Bar dataKey="amplitude" fill="#38D6E8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Telemetry Multi-Trend History */}
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-heading font-semibold text-sm text-slate-100">
                Historical Telemetry Trends (Vibration & Thermal)
              </h3>
              <p className="text-[11px] text-slate-400">
                Synchronized historical sensor trends over continuous rolling windows
              </p>
            </div>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history.length > 0 ? history : [{ time: '0', vibration: 0.44, temperature: 32 }]}>
                <defs>
                  <linearGradient id="vGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38D6E8" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#38D6E8" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="tGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F5B95E" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#F5B95E" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#080F1B', borderColor: '#38D6E8', borderRadius: '8px', fontSize: '11px' }} />
                <Area type="monotone" dataKey="vibration" stroke="#38D6E8" fill="url(#vGrad)" strokeWidth={2} isAnimationActive={false} />
                <Area type="monotone" dataKey="temperature" stroke="#F5B95E" fill="url(#tGrad)" strokeWidth={1.5} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Subsystem Component Health Breakdown */}
      <div className="glass-card p-5">
        <h3 className="font-heading font-semibold text-sm text-slate-100 mb-4 flex items-center gap-2">
          <Wrench className="w-4 h-4 text-[#38D6E8]" />
          Subsystem Component Degradation Index
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {componentsHealth.map((c, i) => (
            <div key={i} className="p-4 rounded-xl bg-[#080F1B] border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">{c.name}</span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                  c.status === "HEALTHY" ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300"
                }`}>
                  {c.status}
                </span>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${
                    c.health >= 80 ? "bg-[#61E7AD]" : c.health >= 50 ? "bg-[#F5B95E]" : "bg-[#FB7A82]"
                  }`}
                  style={{ width: `${c.health}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-1">
                <span>Health: {c.health}%</span>
                <span>Wear: {c.wear}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
