import React from 'react';
import { calculateDisruptionSeverity } from './severityEngine';
import type { DisruptionInput, SeverityResult } from './severityEngine';
import { AlertCircle, ShieldAlert, Zap, Users, Clock, Compass, Activity } from 'lucide-react';

interface DisruptionSeverityCardProps {
  disruption: DisruptionInput;
  title?: string;
  onOpenSandbox?: () => void;
  onOpenAIRecommendation?: () => void;
  compact?: boolean;
  className?: string;
}

export const DisruptionSeverityCard: React.FC<DisruptionSeverityCardProps> = ({
  disruption,
  title,
  onOpenSandbox,
  onOpenAIRecommendation,
  compact = false,
  className = '',
}) => {
  const result: SeverityResult = calculateDisruptionSeverity(disruption);
  const cardTitle = title || disruption.title || disruption.name || `🚨 ${disruption.type || disruption.disruption_type || 'Disruption'}`;

  const triggerEmergencyMobility = () => {
    window.dispatchEvent(new CustomEvent('open-emergency-sos'));
  };

  return (
    <div
      className={`rounded-xl border ${result.borderColor} ${result.bgColor} p-4 text-zinc-100 shadow-xl transition-all duration-300 font-sans ${className}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-zinc-800/80 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-lg">🚨</span>
            <h3 className="text-sm font-black tracking-wide uppercase text-zinc-100">
              {cardTitle}
            </h3>
          </div>
          {disruption.location_name && (
            <p className="text-[11px] font-mono text-zinc-400 mt-0.5">
              📍 {disruption.location_name}
            </p>
          )}
        </div>

        {/* Severity Badge */}
        <div className="text-right">
          <span
            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black tracking-wider border ${
              result.level === 'CRITICAL'
                ? 'bg-rose-950/80 text-rose-300 border-rose-500/60 shadow-[0_0_12px_rgba(244,63,94,0.4)] animate-pulse'
                : result.level === 'HIGH'
                ? 'bg-orange-950/80 text-orange-300 border-orange-500/60 shadow-[0_0_10px_rgba(249,115,22,0.3)]'
                : result.level === 'MODERATE'
                ? 'bg-amber-950/80 text-amber-300 border-amber-500/60'
                : 'bg-emerald-950/80 text-emerald-300 border-emerald-500/60'
            }`}
          >
            {result.badge}
          </span>
        </div>
      </div>

      {/* Score Meter */}
      <div className="mt-3 bg-zinc-950/70 p-3 rounded-lg border border-zinc-800/60">
        <div className="flex justify-between items-baseline mb-1.5">
          <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-400">
            Severity Index
          </span>
          <div className="font-mono">
            <span className={`text-xl font-black ${result.textColor}`}>
              {result.score}
            </span>
            <span className="text-xs text-zinc-500 font-bold">/100</span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2 bg-zinc-900 rounded-full overflow-hidden border border-zinc-800">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${Math.max(4, result.score)}%`,
              backgroundColor: result.color,
              boxShadow: `0 0 10px ${result.color}88`,
            }}
          />
        </div>

        {/* Score Breakdown Pills */}
        {!compact && (
          <div className="grid grid-cols-3 gap-1.5 mt-2.5 pt-2 border-t border-zinc-900 text-[10px] font-mono text-zinc-400">
            <div className="flex items-center gap-1">
              <Users className="w-3 h-3 text-cyan-400" />
              <span>Pax: {result.factors.passengersScore}/25</span>
            </div>
            <div className="flex items-center gap-1">
              <Clock className="w-3 h-3 text-amber-400" />
              <span>Dur: {result.factors.durationScore}/20</span>
            </div>
            <div className="flex items-center gap-1">
              <Compass className="w-3 h-3 text-indigo-400" />
              <span>Rts: {result.factors.routesScore}/15</span>
            </div>
          </div>
        )}
      </div>

      {/* "Why?" Causal Explanation */}
      <div className="mt-3">
        <h4 className="text-[11px] font-mono font-bold tracking-widest uppercase text-zinc-400 mb-1.5 flex items-center gap-1.5">
          <Activity className="w-3 h-3 text-zinc-400" />
          Why?
        </h4>
        <ul className="space-y-1 text-xs text-zinc-300 font-medium bg-zinc-950/40 p-2.5 rounded-lg border border-zinc-800/40">
          {result.reasons.map((reason, idx) => (
            <li key={idx} className="flex items-center gap-2">
              <span className="text-zinc-500 text-xs">•</span>
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Response Actions Hierarchy */}
      <div className="mt-3">
        <h4 className="text-[11px] font-mono font-bold tracking-widest uppercase text-zinc-400 mb-1.5 flex items-center gap-1.5">
          <AlertCircle className="w-3 h-3 text-zinc-400" />
          Response actions
        </h4>
        <div className="space-y-1 font-mono text-[11px]">
          {result.responseActionsHierarchy.map((item) => (
            <div
              key={item.level}
              className={`flex items-center justify-between px-2.5 py-1.5 rounded transition-all ${
                item.isActive
                  ? `${result.bgColor} border ${result.borderColor} font-bold shadow-sm`
                  : 'bg-zinc-950/20 text-zinc-500 opacity-60'
              }`}
            >
              <span className={`w-20 font-black ${item.isActive ? result.textColor : ''}`}>
                {item.level}
              </span>
              <span className="text-zinc-500 text-xs">→</span>
              <span
                className={`text-right flex-1 ml-2 truncate ${
                  item.isActive ? 'text-zinc-100 font-bold' : 'text-zinc-500'
                }`}
              >
                {item.action}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Action Buttons */}
      <div className="mt-4 flex flex-col gap-2">
        {result.level === 'CRITICAL' && (
          <button
            onClick={triggerEmergencyMobility}
            className="w-full bg-gradient-to-r from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 text-white font-mono font-bold text-xs py-2.5 px-3 rounded-lg flex items-center justify-center gap-2 shadow-[0_0_16px_rgba(225,29,72,0.4)] border border-rose-400/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <ShieldAlert className="w-4 h-4 text-white animate-bounce" />
            <span>DISPATCH EMERGENCY MOBILITY</span>
          </button>
        )}

        {onOpenAIRecommendation && (
          <button
            onClick={onOpenAIRecommendation}
            className="w-full bg-gradient-to-r from-indigo-900/70 to-purple-900/70 hover:from-indigo-800/80 hover:to-purple-800/80 text-indigo-200 font-mono font-bold text-xs py-2 px-3 rounded-lg flex items-center justify-center gap-2 border border-indigo-500/40 transition-colors shadow-md shadow-indigo-950/40"
          >
            <span className="text-sm">🤖</span>
            <span>AI RECOMMENDATION → ANALYZE NETWORK</span>
          </button>
        )}

        {onOpenSandbox && (
          <button
            onClick={onOpenSandbox}
            className="w-full bg-zinc-800 hover:bg-zinc-700 text-indigo-300 font-mono font-bold text-xs py-2 px-3 rounded-lg flex items-center justify-center gap-2 border border-indigo-500/30 transition-colors"
          >
            <Zap className="w-3.5 h-3.5 text-indigo-400" />
            <span>Open Pre-Action Sandbox</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default DisruptionSeverityCard;
