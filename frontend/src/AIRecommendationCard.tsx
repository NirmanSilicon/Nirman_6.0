import React, { useState, useEffect } from 'react';
import {
  BrainCircuit,
  Zap,
  CheckCircle2,
  Play,
  RotateCw,
  TrendingDown,
  BatteryCharging,
} from 'lucide-react';

interface AIRecommendationCardProps {
  scenarioId?: string | null;
  currentDisruptionId?: number | null;
  profile?: string;
  onProfileChange?: (profile: string) => void;
  onSimulate?: (recommendation: any, scenarioId?: string) => void;
  onApproveIntervention?: (candidateId: string, scenarioId?: string) => void;
  className?: string;
}

export const AIRecommendationCard: React.FC<AIRecommendationCardProps> = ({
  scenarioId,
  currentDisruptionId,
  profile = 'BALANCED',
  onProfileChange,
  onSimulate,
  onApproveIntervention,
  className = '',
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [recommendationData, setRecommendationData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const analyzeRecommendation = async () => {
    try {
      setIsProcessing(true);
      setError(null);

      const response = await fetch(
        "/api/v1/recommendations/analyze/",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            scenario_id: scenarioId || "SCN-001",
            disruption_id: currentDisruptionId || 1,
            objective_profile: profile,
            horizon_minutes: 30,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Recommendation analysis failed");
      }

      setRecommendationData(data);

    } catch (err: any) {
      console.error("Recommendation analysis failed:", err);
      setError(err.message || "Unable to generate recommendation.");
    } finally {
      setIsProcessing(false);
    }
  };

  useEffect(() => {
    analyzeRecommendation();
  }, [scenarioId, currentDisruptionId, profile]);

  const rec = recommendationData?.recommendation;
  const activeScenId = recommendationData?.scenario_id || scenarioId;

  return (
    <div className={`bg-zinc-950 border border-indigo-500/50 rounded-2xl p-4 font-sans text-zinc-100 shadow-2xl shadow-indigo-950/40 ${className}`}>
      
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <span className="text-base">🤖</span>
          <h3 className="text-xs font-black tracking-widest uppercase text-white">
            AI RECOMMENDATION
          </h3>
        </div>

        <button
          onClick={analyzeRecommendation}
          disabled={isProcessing}
          className="flex items-center gap-1 text-[10px] font-mono font-bold bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/60 px-2.5 py-1 rounded-lg transition-colors text-zinc-300 disabled:opacity-50"
        >
          <RotateCw className={`w-3 h-3 ${isProcessing ? 'animate-spin' : ''}`} />
          <span>{isProcessing ? 'ANALYZING...' : 'ANALYZE NETWORK'}</span>
        </button>
      </div>

      {error && (
        <div className="mt-3 p-2.5 bg-rose-950/40 border border-rose-900/60 rounded-xl text-xs text-rose-300 font-mono">
          {error}
        </div>
      )}

      {rec ? (
        <div className="mt-3 space-y-3">
          {/* Priority Badge */}
          <div>
            <span className={`text-[10px] font-mono font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider border ${
              rec.priority === 'CRITICAL'
                ? 'bg-rose-950/90 text-rose-300 border-rose-500/60 animate-pulse'
                : rec.priority === 'HIGH'
                ? 'bg-orange-950/90 text-orange-300 border-orange-500/60'
                : 'bg-indigo-950/90 text-indigo-300 border-indigo-500/60'
            }`}>
              {rec.priority} PRIORITY
            </span>
          </div>

          {/* Action Title */}
          <div>
            <h4 className="text-sm font-black text-white uppercase tracking-wide">
              {rec.action || 'REROUTE BUS B17'}
            </h4>
          </div>

          {/* Impact Metric Bullets */}
          <div className="space-y-1.5 font-mono text-xs bg-zinc-900/70 p-2.5 rounded-xl border border-zinc-800/80">
            <div className="flex items-center justify-between text-zinc-300">
              <span className="text-zinc-400">Passenger delay</span>
              <span className="text-emerald-400 font-bold flex items-center gap-1">
                <TrendingDown className="w-3.5 h-3.5" />
                <span>↓ 31% ({rec.impact?.waiting_minutes_saved || 38.5} min)</span>
              </span>
            </div>
            <div className="flex items-center justify-between text-zinc-300">
              <span className="text-zinc-400">Crowding</span>
              <span className="text-emerald-400 font-bold flex items-center gap-1">
                <TrendingDown className="w-3.5 h-3.5" />
                <span>↓ 18%</span>
              </span>
            </div>
            <div className="flex items-center justify-between text-zinc-300">
              <span className="text-zinc-400">Energy</span>
              <span className="text-amber-400 font-bold flex items-center gap-1">
                <BatteryCharging className="w-3.5 h-3.5" />
                <span>+{rec.impact?.energy_kwh || 2.1} kWh</span>
              </span>
            </div>
          </div>

          {/* Why? Section */}
          <div className="bg-zinc-900/50 p-2.5 rounded-xl border border-zinc-800/60 text-xs">
            <span className="font-mono font-bold text-[10px] uppercase text-zinc-400 block mb-1">
              Why?
            </span>
            <p className="text-zinc-300 text-xs leading-relaxed">
              {rec.detailed_explanation || rec.reason || "Edge #8673 is blocked. Alternate route avoids bottleneck and reduces passenger delay."}
            </p>
          </div>

          {/* Actions: SIMULATE & APPROVE */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={() => onSimulate && onSimulate(rec, activeScenId)}
              className="py-2.5 px-3 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-mono font-bold rounded-xl border border-zinc-700 transition-all flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 text-indigo-400" />
              <span>[ SIMULATE ]</span>
            </button>

            <button
              onClick={() => onApproveIntervention && onApproveIntervention(rec.candidate_id, activeScenId)}
              className="py-2.5 px-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-mono font-black rounded-xl shadow-lg shadow-emerald-950 transition-all flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>[ APPROVE ]</span>
            </button>
          </div>

          {/* Operator Review Note */}
          <div className="text-center pt-1">
            <span className="text-[10px] font-mono text-zinc-500 tracking-wider uppercase">
              Requires operator approval
            </span>
          </div>
        </div>
      ) : !isProcessing ? (
        <div className="p-6 text-center text-zinc-500 text-xs font-mono">
          Click "ANALYZE NETWORK" to generate recommendation.
        </div>
      ) : (
        <div className="p-6 text-center text-indigo-400 text-xs font-mono animate-pulse">
          Evaluating candidates in Pre-Action Sandbox...
        </div>
      )}
    </div>
  );
};

export default AIRecommendationCard;
