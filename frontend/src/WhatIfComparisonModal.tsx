import React, { useState } from 'react';
import {
  Scale,
  X,
  TrendingDown,
  TrendingUp,
  CheckCircle2,
  Zap,
  RotateCcw,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  BatteryCharging,
  Users,
} from 'lucide-react';

interface WhatIfComparisonModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyScenario?: (scenarioName: string) => void;
  initialOptionA?: any;
  initialOptionB?: any;
}

export const WhatIfComparisonModal: React.FC<WhatIfComparisonModalProps> = ({
  isOpen,
  onClose,
  onApplyScenario,
  initialOptionA,
  initialOptionB,
}) => {
  const [selectedWinner, setSelectedWinner] = useState<'OPTION_A' | 'OPTION_B'>('OPTION_A');
  const [comparisonData, setComparisonData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [optionA, setOptionA] = useState(initialOptionA || { action_type: 'INCREASE_FREQUENCY', label: 'Increase Frequency on Route 4' });
  const [optionB, setOptionB] = useState(initialOptionB || { action_type: 'DISPATCH_ADDITIONAL', label: 'Dispatch Reserve Bus B17' });

  const fetchComparison = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/v1/comparison/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          option_a: optionA,
          option_b: optionB,
          objective_profile: 'BALANCED',
        }),
      });
      const data = await res.json();
      setComparisonData(data);
    } catch (err) {
      console.error('Failed to run comparison:', err);
    }
    setIsLoading(false);
  };

  React.useEffect(() => {
    if (isOpen) {
      fetchComparison();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const baseline = comparisonData?.baseline?.metrics || {
    passenger_delay_minutes: 42.0,
    average_travel_time_minutes: 26.5,
    max_crowding_pct: 108.0,
    avg_crowding_pct: 74.0,
    safety_risk_index: 6.8,
    energy_kwh: 18.4,
    accessibility_score: 92.0,
    affected_passengers: 340,
    affected_vehicles: 4,
    affected_routes: 2,
  };

  const optA = comparisonData?.option_a;
  const optB = comparisonData?.option_b;

  const renderDelta = (valPct: number, isGoodWhenLower = true) => {
    const isGood = isGoodWhenLower ? valPct < 0 : valPct > 0;
    const isNeutral = valPct === 0;
    const arrow = valPct < 0 ? '↓' : valPct > 0 ? '↑' : '→';
    const color = isNeutral
      ? 'text-zinc-500'
      : isGood
      ? 'text-emerald-400 bg-emerald-950/60 border-emerald-500/30'
      : 'text-amber-400 bg-amber-950/60 border-amber-500/30';

    return (
      <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border ${color}`}>
        <span>{arrow}</span>
        <span>{Math.abs(valPct)}%</span>
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-[110] bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-zinc-950 border border-cyan-500/40 rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto shadow-[0_0_50px_rgba(6,182,212,0.25)] font-sans text-zinc-100 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-zinc-800 bg-gradient-to-r from-cyan-950/40 via-zinc-950 to-indigo-950/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-600/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.3)]">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black tracking-wide uppercase text-white flex items-center gap-2">
                Side-by-Side What-If Comparison
              </h2>
              <p className="text-xs font-mono text-zinc-400">
                Quantify performance trade-offs across baseline vs. alternative interventions
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* AI Winner Recommendation Banner */}
        {comparisonData?.recommendation && (
          <div className="mx-6 mt-5 bg-gradient-to-r from-cyan-950/50 to-indigo-950/50 border border-cyan-500/30 p-3.5 rounded-xl flex items-center justify-between text-xs font-mono">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-cyan-400 animate-pulse" />
              <div>
                <span className="text-cyan-300 font-bold uppercase tracking-wider">AI RECOMMENDATION:</span>
                <span className="text-zinc-200 ml-1.5 font-sans font-medium">{comparisonData.recommendation.summary}</span>
              </div>
            </div>
            <span className="text-[10px] font-bold bg-cyan-950 text-cyan-300 border border-cyan-500/50 px-2 py-0.5 rounded-full">
              OPTIMAL CHOICE
            </span>
          </div>
        )}

        {/* 3-Column Comparison Table */}
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Column 1: BASELINE */}
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4 font-mono">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                <div>
                  <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">Reference</span>
                  <h3 className="text-sm font-black text-zinc-300">BASELINE (No Action)</h3>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 font-bold">LIVE STATE</span>
              </div>

              <div className="mt-3.5 space-y-3 text-xs">
                <div className="flex justify-between items-center py-1 border-b border-zinc-800/40">
                  <span className="text-zinc-500 text-[11px]">Passenger Delay</span>
                  <span className="text-zinc-200 font-bold">{baseline.passenger_delay_minutes} min</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-zinc-800/40">
                  <span className="text-zinc-500 text-[11px]">Avg Travel Time</span>
                  <span className="text-zinc-200 font-bold">{baseline.average_travel_time_minutes} min</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-zinc-800/40">
                  <span className="text-zinc-500 text-[11px]">Peak Crowding</span>
                  <span className="text-rose-400 font-bold">{baseline.max_crowding_pct}%</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-zinc-800/40">
                  <span className="text-zinc-500 text-[11px]">Avg Crowding</span>
                  <span className="text-zinc-200 font-bold">{baseline.avg_crowding_pct}%</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-zinc-800/40">
                  <span className="text-zinc-500 text-[11px]">Safety Risk</span>
                  <span className="text-amber-400 font-bold">{baseline.safety_risk_index} / 10</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-zinc-800/40">
                  <span className="text-zinc-500 text-[11px]">Energy Usage</span>
                  <span className="text-zinc-200 font-bold">{baseline.energy_kwh} kWh</span>
                </div>
                <div className="flex justify-between items-center py-1">
                  <span className="text-zinc-500 text-[11px]">Accessibility</span>
                  <span className="text-emerald-400 font-bold">{baseline.accessibility_score}%</span>
                </div>
              </div>
            </div>

            {/* Column 2: OPTION A */}
            {optA && (
              <div className={`bg-gradient-to-b from-indigo-950/40 to-zinc-900 border rounded-xl p-4 font-mono transition-all ${
                selectedWinner === 'OPTION_A' ? 'border-indigo-500 shadow-lg shadow-indigo-950/50' : 'border-zinc-800'
              }`}>
                <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                  <div>
                    <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest block">Intervention 1</span>
                    <h3 className="text-sm font-black text-white">{optA.name}</h3>
                  </div>
                  <input
                    type="radio"
                    name="winner-select"
                    checked={selectedWinner === 'OPTION_A'}
                    onChange={() => setSelectedWinner('OPTION_A')}
                    className="accent-indigo-500 w-4 h-4 cursor-pointer"
                  />
                </div>

                <div className="mt-3.5 space-y-3 text-xs">
                  <div className="flex justify-between items-center py-1 border-b border-zinc-800/40">
                    <span className="text-zinc-500 text-[11px]">Passenger Delay</span>
                    <div className="flex items-center gap-2">
                      <span className="text-zinc-200 font-bold">{optA.metrics.passenger_delay_minutes} min</span>
                      {renderDelta(optA.deltas.passenger_delay_pct)}
                    </div>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-zinc-800/40">
                    <span className="text-zinc-500 text-[11px]">Avg Travel Time</span>
                    <div className="flex items-center gap-2">
                      <span className="text-zinc-200 font-bold">{optA.metrics.average_travel_time_minutes} min</span>
                      {renderDelta(optA.deltas.travel_time_pct)}
                    </div>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-zinc-800/40">
                    <span className="text-zinc-500 text-[11px]">Peak Crowding</span>
                    <div className="flex items-center gap-2">
                      <span className="text-emerald-400 font-bold">{optA.metrics.max_crowding_pct}%</span>
                      {renderDelta(optA.deltas.max_crowding_pct)}
                    </div>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-zinc-800/40">
                    <span className="text-zinc-500 text-[11px]">Avg Crowding</span>
                    <span className="text-zinc-200 font-bold">{optA.metrics.avg_crowding_pct}%</span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-zinc-800/40">
                    <span className="text-zinc-500 text-[11px]">Safety Risk</span>
                    <div className="flex items-center gap-2">
                      <span className="text-cyan-400 font-bold">{optA.metrics.safety_risk_index}</span>
                      {renderDelta(optA.deltas.safety_risk_pct)}
                    </div>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-zinc-800/40">
                    <span className="text-zinc-500 text-[11px]">Energy Usage</span>
                    <div className="flex items-center gap-2">
                      <span className="text-zinc-200 font-bold">{optA.metrics.energy_kwh} kWh</span>
                      {renderDelta(optA.deltas.energy_kwh_pct, false)}
                    </div>
                  </div>
                  <div className="flex justify-between items-center py-1">
                    <span className="text-zinc-500 text-[11px]">Accessibility</span>
                    <span className="text-emerald-400 font-bold">{optA.metrics.accessibility_score}%</span>
                  </div>
                </div>
              </div>
            )}

            {/* Column 3: OPTION B */}
            {optB && (
              <div className={`bg-gradient-to-b from-cyan-950/40 to-zinc-900 border rounded-xl p-4 font-mono transition-all ${
                selectedWinner === 'OPTION_B' ? 'border-cyan-500 shadow-lg shadow-cyan-950/50' : 'border-zinc-800'
              }`}>
                <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                  <div>
                    <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest block">Intervention 2</span>
                    <h3 className="text-sm font-black text-white">{optB.name}</h3>
                  </div>
                  <input
                    type="radio"
                    name="winner-select"
                    checked={selectedWinner === 'OPTION_B'}
                    onChange={() => setSelectedWinner('OPTION_B')}
                    className="accent-cyan-500 w-4 h-4 cursor-pointer"
                  />
                </div>

                <div className="mt-3.5 space-y-3 text-xs">
                  <div className="flex justify-between items-center py-1 border-b border-zinc-800/40">
                    <span className="text-zinc-500 text-[11px]">Passenger Delay</span>
                    <div className="flex items-center gap-2">
                      <span className="text-zinc-200 font-bold">{optB.metrics.passenger_delay_minutes} min</span>
                      {renderDelta(optB.deltas.passenger_delay_pct)}
                    </div>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-zinc-800/40">
                    <span className="text-zinc-500 text-[11px]">Avg Travel Time</span>
                    <div className="flex items-center gap-2">
                      <span className="text-zinc-200 font-bold">{optB.metrics.average_travel_time_minutes} min</span>
                      {renderDelta(optB.deltas.travel_time_pct)}
                    </div>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-zinc-800/40">
                    <span className="text-zinc-500 text-[11px]">Peak Crowding</span>
                    <div className="flex items-center gap-2">
                      <span className="text-emerald-400 font-bold">{optB.metrics.max_crowding_pct}%</span>
                      {renderDelta(optB.deltas.max_crowding_pct)}
                    </div>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-zinc-800/40">
                    <span className="text-zinc-500 text-[11px]">Avg Crowding</span>
                    <span className="text-zinc-200 font-bold">{optB.metrics.avg_crowding_pct}%</span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-zinc-800/40">
                    <span className="text-zinc-500 text-[11px]">Safety Risk</span>
                    <div className="flex items-center gap-2">
                      <span className="text-cyan-400 font-bold">{optB.metrics.safety_risk_index}</span>
                      {renderDelta(optB.deltas.safety_risk_pct)}
                    </div>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-zinc-800/40">
                    <span className="text-zinc-500 text-[11px]">Energy Usage</span>
                    <div className="flex items-center gap-2">
                      <span className="text-zinc-200 font-bold">{optB.metrics.energy_kwh} kWh</span>
                      {renderDelta(optB.deltas.energy_kwh_pct, false)}
                    </div>
                  </div>
                  <div className="flex justify-between items-center py-1">
                    <span className="text-zinc-500 text-[11px]">Accessibility</span>
                    <span className="text-emerald-400 font-bold">{optB.metrics.accessibility_score}%</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer CTAs */}
          <div className="flex items-center justify-between gap-3 pt-6 mt-4 border-t border-zinc-800">
            <button
              onClick={fetchComparison}
              disabled={isLoading}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-900 text-xs font-mono font-bold transition-colors disabled:opacity-50"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Recalculate Comparison</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-mono font-bold transition-colors"
              >
                Close
              </button>
              <button
                onClick={() => {
                  const winnerName = selectedWinner === 'OPTION_A' ? optA?.name || 'Option A' : optB?.name || 'Option B';
                  if (onApplyScenario) onApplyScenario(winnerName);
                  onClose();
                }}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-xs font-mono font-black shadow-[0_0_20px_rgba(6,182,212,0.4)] transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>APPLY SELECTED SCENARIO</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WhatIfComparisonModal;
