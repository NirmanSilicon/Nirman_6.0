// Supplier reliability score: can this source provide heat consistently, when the buyer needs it?
// Combines registration data with SIMULATED telemetry. A screening indicator, not a supply guarantee.
import type { Facility, HeatDemand, HeatSource, Outage } from '../types';
import { shutdownStats, unplannedFactor } from './shutdowns';
import { availabilityStats, whenNeededCoverage } from './telemetry';

export interface ReliabilityFactor { label: string; score: number; max: number; note: string }
export interface Reliability {
  score: number | null; // null = not enough data
  grade: 'A' | 'B' | 'C' | 'D' | '—';
  label: string;
  factors: ReliabilityFactor[];
  whenNeededPct: number | null;
  notes: string[];
}

export function reliabilityScore(s: HeatSource, fac?: Facility | null, demand?: HeatDemand | null, end = Date.now(), outages?: Outage[]): Reliability {
  const st = availabilityStats(s, end);
  if (!st) return { score: null, grade: '—', label: 'Insufficient data', factors: [], whenNeededPct: null, notes: ['Temperature, power and schedule are needed before reliability can be assessed.'] };
  const sched = ((s.hoursPerDay ?? 0) / 24) * ((s.daysPerYear ?? 0) / 365);
  const sd = outages ? shutdownStats(outages, s.id, end) : null;
  const uf = unplannedFactor(sd);
  const f: ReliabilityFactor[] = [
    { label: 'Measured uptime (7 d)', score: 25 * Math.min(1, st.availabilityPct / 100 / Math.max(0.3, sched)), max: 25, note: `${st.availabilityPct.toFixed(0)} % of intervals running vs ${(sched * 100).toFixed(0)} % scheduled` },
    { label: 'Operating pattern', score: { continuous: 20, batch: 14, intermittent: 7 }[s.pattern], max: 20, note: s.pattern },
    { label: 'Seasonal stability', score: { low: 10, medium: 7, high: 3 }[s.seasonal], max: 10, note: `${s.seasonal} seasonal variation` },
    { label: 'Output stability', score: 15 * Math.max(0, 1 - st.powerCV / 0.3), max: 15, note: `±${(st.powerCV * 100).toFixed(0)} % power swing, ${st.dips} dips < 70 %` },
    { label: 'Planned shutdowns', score: 10 * Math.max(0, 1 - (365 - (s.daysPerYear ?? 365)) / 60), max: 10, note: `${365 - (s.daysPerYear ?? 365)} non-operating days / yr` },
    { label: 'Unplanned shutdowns', score: uf.score, max: 10, note: uf.note },
    { label: 'Data quality', score: fac?.verification === 'verified' ? 10 : fac?.verification === 'self-reported' ? 6 : 3, max: 10, note: fac?.verification ?? 'unknown' },
  ];
  const score = Math.round(f.reduce((a, x) => a + x.score, 0));
  const grade = score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 55 ? 'C' : 'D';
  const notes: string[] = [];
  let whenNeededPct: number | null = null;
  if (demand?.hoursPerDay) {
    whenNeededPct = whenNeededCoverage(s, demand.hoursPerDay, end);
    const need = { strict: 95, moderate: 80, flexible: 60 }[demand.consistency];
    notes.push(whenNeededPct >= need
      ? `Available during ${whenNeededPct.toFixed(0)} % of the buyer's demand hours — meets the ${demand.consistency} requirement (≥ ${need} %).`
      : `Available during only ${whenNeededPct.toFixed(0)} % of the buyer's demand hours — below the ${demand.consistency} requirement (≥ ${need} %). Back-up heat or storage needed.`);
  }
  if (s.pattern !== 'continuous') notes.push('Non-continuous source: the buyer should keep its existing heater as back-up.');
  if (sd && sd.risk === 'high') notes.push(`${sd.perYear} unplanned shutdowns in the last 12 months — the buyer must keep back-up heat and agree outage compensation.`);
  if (sd && sd.trend === 'worsening') notes.push('Unplanned shutdowns are becoming more frequent.');
  if (st.dips > 20) notes.push('Frequent output dips — consider thermal storage to smooth supply.');
  return { score, grade, label: { A: 'Highly reliable', B: 'Reliable', C: 'Moderate', D: 'Unreliable' }[grade], factors: f, whenNeededPct, notes };
}
