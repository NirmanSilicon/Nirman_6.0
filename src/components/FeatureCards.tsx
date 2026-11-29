import { LuCircleCheck, LuCircleX, LuTriangleAlert, LuShieldCheck, LuThermometer } from 'react-icons/lu';
import type { Facility, HeatDemand, HeatSource } from '../types';
import { heatGrade, gradeLabel, type GradeResult } from '../lib/heatgrade';
import { reliabilityScore, type Reliability } from '../lib/reliability';
import { Badge, Bar, DataTag } from './ui';
import { useApp } from '../lib/store';
import { shutdownStats, riskLabel, riskTone } from '../lib/shutdowns';
import { LuPowerOff, LuFlaskConical, LuArrowRight } from 'react-icons/lu';
import { evaluateMatch } from '../lib/engLink';
import type { MatchResult } from '../lib/matching';

const gradeTone = { low: 'cool', medium: 'amber', high: 'heat' } as const;

/** Vertical temperature ladder: source → after exchanger → delivered vs required. */
export function GradeLadder({ g }: { g: GradeResult }) {
  if (!g.ladder.length) return null;
  const max = Math.max(...g.ladder.map((l) => l.tempC)) * 1.05, min = Math.min(0, ...g.ladder.map((l) => l.tempC));
  const W = 320, H = 150, x = (t: number) => 8 + ((t - min) / (max - min)) * (W - 16);
  const req = g.ladder.find((l) => l.kind === 'required')!;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Temperature ladder from source to buyer">
      <rect x={x(req.tempC)} y={0} width={Math.max(0, W - 8 - x(req.tempC))} height={H - 18} fill="rgba(34,211,238,.06)" />
      <line x1={x(req.tempC)} x2={x(req.tempC)} y1={0} y2={H - 18} stroke="#22d3ee" strokeDasharray="4 3" />
      {g.ladder.filter((l) => l.kind !== 'required').map((l, i) => {
        const y = 10 + i * 40, col = l.kind === 'source' ? '#f97316' : l.kind === 'loss' ? '#fbbf24' : l.tempC >= req.tempC ? '#22d3ee' : '#ef4444';
        return (
          <g key={l.label}>
            <rect x={8} y={y} width={Math.max(2, x(l.tempC) - 8)} height={16} rx={4} fill={col} opacity={.85} />
            <text x={10} y={y + 30} fill="#94a3b8" fontSize="9.5">{l.label}</text>
            <text x={Math.min(W - 4, x(l.tempC) + 4)} y={y + 12} fill="#e2e8f0" fontSize="10" textAnchor={x(l.tempC) > W - 50 ? 'end' : 'start'} dx={x(l.tempC) > W - 50 ? -8 : 0}>{Math.round(l.tempC)} °C</text>
          </g>
        );
      })}
      <text x={x(req.tempC)} y={H - 4} fill="#67e8f9" fontSize="9.5" textAnchor="middle">required {req.tempC} °C</text>
    </svg>
  );
}

export function HeatGradeCard({ source, demand, distanceKm, className = '' }: { source: HeatSource; demand: HeatDemand; distanceKm: number; className?: string }) {
  const g = heatGrade(source, demand, distanceKm);
  const icon = g.verdict === 'satisfies' ? <LuCircleCheck className="text-emerald-400" /> : g.verdict === 'heat-pump' ? <LuTriangleAlert className="text-amber-400" /> : <LuCircleX className="text-red-400" />;
  return (
    <div className={`rounded-xl border border-ink-600/70 bg-ink-900 p-4 ${className}`}>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 text-sm text-white font-medium"><LuThermometer className="text-heat-400" /> Heat-grade compatibility</div>
        <div className="flex gap-1.5">{g.sourceGrade && <Badge tone={gradeTone[g.sourceGrade]}>Source: {g.sourceGrade}</Badge>}{g.demandGrade && <Badge tone={gradeTone[g.demandGrade]}>Need: {g.demandGrade}</Badge>}</div>
      </div>
      <div className="flex items-start gap-2 mt-3 text-sm"><span className="mt-0.5">{icon}</span><span className="text-slate-100">{g.headline}</span></div>
      <div className="mt-3"><GradeLadder g={g} /></div>
      <dl className="grid grid-cols-2 gap-2 text-xs mt-2">
        <div className="rounded-lg bg-ink-800 p-2"><dt className="text-slate-500">Recommended transfer</dt><dd className="text-white mt-0.5">{g.carrier}</dd></div>
        <div className="rounded-lg bg-ink-800 p-2"><dt className="text-slate-500">Usable temperature window</dt><dd className="text-white mt-0.5">{g.usableWindowK != null ? `${Math.round(g.usableWindowK)} K of the stream` : '—'}</dd></div>
      </dl>
      {g.notes.length > 0 && <ul className="mt-2 space-y-1 text-[11px] text-slate-400">{g.notes.map((n) => <li key={n}>• {n}</li>)}</ul>}
      <p className="text-[10px] text-slate-500 mt-2">Grades: {gradeLabel.low}, {gradeLabel.medium}, {gradeLabel.high}.</p>
    </div>
  );
}

export const reliabilityTone = (r: Reliability) => (r.grade === 'A' ? 'green' : r.grade === 'B' ? 'cool' : r.grade === 'C' ? 'amber' : r.grade === 'D' ? 'red' : 'slate') as 'green' | 'cool' | 'amber' | 'red' | 'slate';

export function ReliabilityBadge({ source, facility }: { source: HeatSource; facility?: Facility | null }) {
  const { state } = useApp();
  const r = reliabilityScore(source, facility, null, Date.now(), state.outages);
  return <Badge tone={reliabilityTone(r)}><LuShieldCheck /> Reliability {r.score ?? '—'}{r.score != null ? ` · ${r.grade}` : ''}</Badge>;
}

export function ReliabilityCard({ source, facility, demand, className = '' }: { source: HeatSource; facility?: Facility | null; demand?: HeatDemand | null; className?: string }) {
  const { state, go } = useApp();
  const r = reliabilityScore(source, facility, demand, Date.now(), state.outages);
  const sd = shutdownStats(state.outages, source.id);
  const ring = r.score ?? 0;
  const col = r.grade === 'A' ? '#34d399' : r.grade === 'B' ? '#22d3ee' : r.grade === 'C' ? '#fbbf24' : '#f87171';
  return (
    <div className={`rounded-xl border border-ink-600/70 bg-ink-900 p-4 ${className}`}>
      <div className="flex items-center justify-between gap-2"><div className="flex items-center gap-2 text-sm text-white font-medium"><LuShieldCheck className="text-cool-300" /> Supplier reliability score</div><DataTag kind="simulated" /></div>
      {r.score == null ? <p className="text-sm text-slate-400 mt-3">{r.notes[0]}</p> : <>
        <div className="flex items-center gap-4 mt-3">
          <svg width="64" height="64" viewBox="0 0 64 64" role="img" aria-label={`Reliability ${r.score} of 100`}>
            <circle cx="32" cy="32" r="27" stroke="#1c2740" strokeWidth="6" fill="none" />
            <circle cx="32" cy="32" r="27" stroke={col} strokeWidth="6" fill="none" strokeLinecap="round" strokeDasharray={`${(ring / 100) * 169.6} 169.6`} transform="rotate(-90 32 32)" />
            <text x="32" y="30" textAnchor="middle" fill="#fff" fontSize="17" fontWeight="600" fontFamily="Space Grotesk">{r.score}</text>
            <text x="32" y="44" textAnchor="middle" fill={col} fontSize="10" fontWeight="600">{r.grade}</text>
          </svg>
          <div className="min-w-0"><div className="text-white font-medium">{r.label}</div>
            {r.whenNeededPct != null && <div className="text-xs text-slate-400 mt-0.5">Available in <span className="text-white">{r.whenNeededPct.toFixed(0)} %</span> of the buyer's demand hours</div>}</div>
        </div>
        <div className="space-y-2 mt-3">{r.factors.map((f) => (
          <div key={f.label}><div className="flex justify-between text-[11px]"><span className="text-slate-300">{f.label}</span><span className="text-slate-500 tabular">{f.score.toFixed(1)}/{f.max}</span></div><Bar value={f.score} max={f.max} tone={f.score / f.max >= 0.7 ? 'cool' : 'heat'} /><div className="text-[10px] text-slate-500">{f.note}</div></div>))}</div>
        {r.notes.length > 0 && <ul className="mt-3 space-y-1 text-[11px] text-slate-300">{r.notes.map((n) => <li key={n}>• {n}</li>)}</ul>}
        <button className="mt-3 w-full flex items-center justify-between gap-2 rounded-lg border border-ink-600/70 px-3 py-2 text-left text-xs hover:border-ink-500 cursor-pointer" onClick={() => go('shutdowns', { shutdownSourceId: source.id })}>
          <span className="flex items-center gap-2 text-slate-300"><LuPowerOff className="text-heat-400" /> {sd.hasLog ? `${sd.perYear} unplanned shutdown${sd.perYear === 1 ? '' : 's'} in 12 months` : 'No shutdown log yet'}</span>
          <Badge tone={riskTone[sd.risk]}>{riskLabel[sd.risk]}</Badge>
        </button>
      </>}
    </div>
  );
}

const PART_COLORS: Record<string, string> = { economics: '#f59e0b', technical: '#22d3ee', reliability: '#a78bfa', route: '#34d399', environment: '#4ade80', data: '#94a3b8' };
/** Engineering screen summary on a match card: six-part score bar, verdict, five KPIs and the money. */
export function EngineeringMini({ m }: { m: MatchResult }) {
  const { state, go } = useApp();
  if (m.verdict === 'incomplete') return null;
  const { result: r } = evaluateMatch(m, state);
  const L = (v: number) => (Math.abs(v) >= 1e7 ? `₹${(v / 1e7).toFixed(2)} Cr` : `₹${(v / 1e5).toFixed(1)} L`);
  return (
    <div className="mt-3 rounded-xl border border-ink-600/70 bg-ink-900 p-4">
      <div className="flex items-center justify-between gap-2"><div className="flex items-center gap-2 text-sm text-white font-medium"><LuFlaskConical className="text-heat-400" /> Engineering screen &amp; feasibility</div><DataTag kind="estimated" /></div>
      {r.score ? <>
        <div className="flex items-baseline gap-3 mt-2"><span className="font-display text-3xl text-white">{r.score.total}</span><span className="text-xs text-slate-400">/ 100 · {r.score.band}</span><Badge tone={r.econ.verdict === 'Feasible' ? 'green' : r.econ.verdict === 'Marginal' ? 'amber' : 'red'}>{r.econ.verdict}</Badge></div>
        <div className="flex h-2.5 rounded-full overflow-hidden bg-ink-700 mt-2">{r.score.parts.map((p) => <div key={p.key} title={`${p.label} ${p.pts.toFixed(1)}/${p.weight}`} style={{ width: `${p.pts}%`, background: PART_COLORS[p.key] }} />)}</div>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mt-3 text-[11px]">
          {[['Transport', `${r.kpi.transportPct.toFixed(1)} %`], ['Leverage', `${Math.round(r.kpi.leverage)}×`], ['Utilisation', `${r.kpi.utilisationPct.toFixed(0)} %`], ['CO₂ avoided', `${Math.round(r.kpi.co2t).toLocaleString('en-IN')} t`], ['Recovery', `${r.kpi.recoveryPct.toFixed(0)} %`]].map(([k, v]) => <div key={k}><div className="text-slate-500">{k}</div><div className="text-white tabular">{v}</div></div>)}
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mt-2 text-[11px]">
          {[['Capex', L(r.econ.capex)], ['Payback', `${r.econ.payback.toFixed(1)} yr`], ['IRR', r.econ.irr != null ? `${r.econ.irr.toFixed(0)} %` : '—'], ['LCOH', `₹${Math.round(r.econ.lcoh)}/MWh`], ['Buyer saves', `${L(r.econ.buyerSaving)}/yr`], ['Supplier earns', `${L(r.econ.supplierMargin)}/yr`]].map(([k, v]) => <div key={k}><div className="text-slate-500">{k}</div><div className="text-white tabular">{v}</div></div>)}
        </div>
      </> : <div className="mt-2 text-sm"><span className="text-red-300 font-medium">{r.verdict === 'incomplete' ? 'Incomplete data' : 'Rejected'}:</span> <span className="text-slate-300">{r.rejectReason}</span>{r.alternatives[0] && <div className="text-xs text-cool-200 mt-1">Alternative: {r.alternatives[0]}</div>}</div>}
      {r.flags.length > 0 && <div className="flex flex-wrap gap-1.5 mt-2">{r.flags.map((f) => <Badge key={f} tone="amber">{f}</Badge>)}</div>}
      <button className="mt-3 text-xs text-cool-300 hover:underline cursor-pointer flex items-center gap-1" onClick={() => go('engineering', { eng: { sourceId: m.sourceId, demandId: m.demandId } })}>Open full gates, sliders and profit split <LuArrowRight /></button>
    </div>
  );
}
