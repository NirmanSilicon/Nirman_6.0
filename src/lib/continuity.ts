// Supply continuity risk: how likely is the buyer to be left without the supplier's heat, and how much
// would it hurt? Combines shutdown history, maintenance, schedules, output stability, supplier trust
// and the buyer's alternatives. A screening indicator built on simulated demo data.
import type { AppState } from '../types';
import { evaluatePair, type MatchResult } from './matching';
import { shutdownStats } from './shutdowns';
import { maintenanceDowntime, taskStatus } from './maintenance';
import { availabilityStats, whenNeededCoverage } from './telemetry';
import { checkRegistration, inputFromFacility } from './verification';

export type Level = 'low' | 'medium' | 'high' | 'critical';
export const levelLabel: Record<Level, string> = { low: 'Low', medium: 'Medium', high: 'High', critical: 'Critical' };
export const levelTone: Record<Level, 'green' | 'amber' | 'heat' | 'red'> = { low: 'green', medium: 'amber', high: 'heat', critical: 'red' };

export interface Driver { key: string; label: string; risk: number; weight: number; note: string }
export interface Mitigation { key: string; title: string; detail: string; applies: boolean }
export interface Continuity {
  likelihood: number; impact: number; score: number; level: Level;
  lBand: 0 | 1 | 2; iBand: 0 | 1 | 2;
  drivers: Driver[]; impactParts: Driver[];
  expectedAvailPct: number; selfSupplyHours: number; demandHours: number;
  alternatives: MatchResult[];
  mitigations: Mitigation[];
  after: { score: number; level: Level; expectedAvailPct: number };
}

const band = (v: number): 0 | 1 | 2 => (v < 0.33 ? 0 : v < 0.55 ? 1 : 2);
const toLevel = (x: number): Level => (x < 0.12 ? 'low' : x < 0.25 ? 'medium' : x < 0.4 ? 'high' : 'critical');
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export function continuityRisk(m: MatchResult, s: AppState, now = Date.now()): Continuity {
  const src = m.source, d = m.demand;
  const sd = shutdownStats(s.outages, src.id, now);
  const maintH = Math.max(maintenanceDowntime(s.maintenance, src.id), sd.plannedHours12);
  const tasks = s.maintenance.filter((t) => t.sourceId === src.id);
  const overdue = tasks.filter((t) => taskStatus(t, now).status === 'overdue');
  const cov = d.hoursPerDay ? whenNeededCoverage(src, d.hoursPerDay, now) : 80;
  const av = availabilityStats(src, now);
  const trust = m.supplier.org ? checkRegistration(inputFromFacility(m.supplier, s), s).score : m.supplier.verification === 'verified' ? 85 : m.supplier.verification === 'self-reported' ? 60 : 30;
  const demandHours = (d.hoursPerDay ?? 24) * (d.daysPerYear ?? 365);

  const drivers: Driver[] = [
    { key: 'unplanned', label: 'Unplanned shutdowns', weight: 0.25, risk: sd.hasLog ? clamp01(sd.perYear / 10) : 0.5, note: sd.hasLog ? `${sd.perYear} in 12 months, avg ${Math.round(sd.avgHours ?? 0)} h` : 'No shutdown log — assumed medium' },
    { key: 'planned', label: 'Planned maintenance stops', weight: 0.12, risk: clamp01(maintH / 400), note: `≈ ${Math.round(maintH)} h/yr of planned downtime` },
    { key: 'schedule', label: 'Runs when the buyer needs heat', weight: 0.18, risk: clamp01((100 - cov) / 50), note: `${cov.toFixed(0)} % of the buyer’s hours covered` },
    { key: 'stability', label: 'Output stability', weight: 0.07, risk: av ? clamp01(av.powerCV / 0.3) : 0.5, note: av ? `±${(av.powerCV * 100).toFixed(0)} % power swing (simulated telemetry)` : 'No telemetry' },
    { key: 'seasonal', label: 'Seasonal variation', weight: 0.1, risk: { low: 0.1, medium: 0.5, high: 0.9 }[src.seasonal], note: `${src.seasonal} seasonal variation` },
    { key: 'overdue', label: 'Overdue maintenance', weight: 0.1, risk: clamp01(overdue.length * 0.4), note: overdue.length ? `${overdue.length} task${overdue.length > 1 ? 's' : ''} overdue` : tasks.length ? 'All tasks on schedule' : 'No maintenance plan registered' },
    { key: 'trust', label: 'Supplier trust & verification', weight: 0.1, risk: clamp01(1 - trust / 100), note: `Trust score ${trust}/100` },
  ];
  const P = m.supplier.pollution;
  const v12 = P ? P.violations.filter((v) => now - +new Date(v.date) <= 365 * 86400000).length : 0;
  const ctoExpired = P ? +new Date(P.ctoValidUntil) < now : false;
  const ctoSoon = P ? +new Date(P.ctoValidUntil) - now < 180 * 86400000 : false;
  drivers.push({ key: 'compliance', label: 'Pollution-board compliance', weight: 0.08,
    risk: !P ? 0.4 : clamp01([0.05, 0.3, 0.5, 0.8][Math.min(3, v12)] + (ctoExpired ? 0.4 : ctoSoon ? 0.1 : 0)),
    note: !P ? 'No pollution-board record on file' : `${v12} exceedance notice${v12 === 1 ? '' : 's'} in 12 months · consent ${ctoExpired ? 'expired' : `valid to ${P.ctoValidUntil}`}${v12 >= 2 ? ' — closure orders are a real stop risk' : ''}` });
  const likelihood = drivers.reduce((a, x) => a + x.risk * x.weight, 0);

  const alternatives = s.sources.filter((x) => x.id !== src.id && x.facilityId !== src.facilityId).map((x) => {
    const a = s.facilities.find((f) => f.id === x.facilityId);
    return a && a.id !== m.consumer.id ? evaluatePair(x, d, a, m.consumer) : null;
  }).filter((x): x is MatchResult => !!x && x.verdict !== 'rejected' && x.verdict !== 'incomplete').sort((a, b) => b.score - a.score);
  const crit = Math.min(1, { strict: 1, moderate: 0.6, flexible: 0.3 }[d.consistency] + (m.consumer.industry === 'Hospital' ? 0.25 : 0));
  const share = d.powerKW && m.deliveredPowerKW ? clamp01(m.deliveredPowerKW / d.powerKW) : 0.7;
  const backup = !!d.currentMethod?.trim();
  const impactParts: Driver[] = [
    { key: 'crit', label: 'How critical the heat is', weight: 0.45, risk: crit, note: `${d.consistency} need${m.consumer.industry === 'Hospital' ? ' · hospital' : ''}` },
    { key: 'alt', label: 'Other suppliers available', weight: 0.3, risk: alternatives.length === 0 ? 1 : alternatives.length === 1 ? 0.6 : 0.3, note: alternatives.length ? `${alternatives.length} other compatible supplier${alternatives.length > 1 ? 's' : ''}` : 'Single source — no alternative' },
    { key: 'share', label: 'Share of demand from this supplier', weight: 0.25, risk: share, note: `${Math.round(share * 100)} % of the buyer’s heat` },
  ];
  const impact = impactParts.reduce((a, x) => a + x.risk * x.weight, 0) * (backup ? 0.75 : 1);
  const score = likelihood * impact * 1.6;
  const lost = sd.unplannedHours12 + maintH;
  const expectedAvailPct = cov * (1 - lost / 8760);

  // mitigation plan, and the risk once it is applied
  const shortOutages = sd.recent.filter((o) => !o.planned && o.hours <= 2).length;
  const mitigations: Mitigation[] = [
    { key: 'backup', title: backup ? 'Keep the existing heater as back-up' : 'Install a back-up heater', detail: backup ? `Keep the buyer’s ${d.currentMethod.toLowerCase()} commissioned and tested monthly — it covers every outage.` : 'Without back-up, every supplier stop halts the buyer’s process.', applies: true },
    { key: 'storage', title: 'Add a hot-water buffer tank', detail: `A 2-hour buffer rides through trips and grid dips${shortOutages ? ` (${shortOutages} of the recent stops were that short)` : ''} and gives the back-up heater time to start.`, applies: true },
    { key: 'second', title: alternatives.length ? 'Line up a second supplier' : 'Look for a second supplier', detail: alternatives.length ? `Best alternative: ${alternatives[0].supplier.name} (${alternatives[0].score}/100, ${alternatives[0].distanceKm.toFixed(1)} km).` : 'No other compatible supplier in range today — the platform will alert you when one registers.', applies: alternatives.length > 0 },
    { key: 'align', title: 'Align maintenance with the buyer’s quiet period', detail: d.seasonal ? `Schedule shutdown-type maintenance outside the buyer’s peak (${d.seasonal.toLowerCase()}).` : 'Schedule shutdown-type maintenance during the buyer’s own plant stop.', applies: maintH > 0 },
    { key: 'overdue', title: 'Clear overdue maintenance', detail: overdue.length ? `Overdue: ${overdue.map((t) => t.task.toLowerCase()).join('; ')}.` : 'Nothing overdue.', applies: overdue.length > 0 },
    { key: 'env', title: 'Watch the supplier’s pollution compliance', detail: P ? `${v12 ? `${v12} recent emission notice${v12 > 1 ? 's' : ''}; ` : ''}consent to operate valid to ${P.ctoValidUntil}. Ask for the dust-control upgrade plan and renewal status — a board closure order would stop the heat.` : 'Ask the supplier for its consent to operate and latest stack monitoring report.', applies: !P || v12 > 0 || ctoSoon },
    { key: 'sla', title: 'Put supply terms in the contract', detail: `Availability target ${Math.max(50, Math.floor(expectedAvailPct) - 2)} %, 30-day notice for planned stops, live alerts and per-hour compensation for unplanned stops.`, applies: true },
  ];
  const drv = (k: string) => drivers.find((x) => x.key === k)!;
  const lAfter = likelihood - drv('unplanned').risk * drv('unplanned').weight * 0.3 - drv('planned').risk * drv('planned').weight * 0.6 - drv('overdue').risk * drv('overdue').weight;
  const iAfter = impactParts.reduce((a, x) => a + (x.key === 'alt' && alternatives.length ? 0.3 : x.risk) * x.weight, 0) * 0.75 * 0.85;
  const afterScore = Math.max(0, lAfter) * iAfter * 1.6;
  const afterAvail = cov * (1 - (sd.unplannedHours12 * 0.85 + maintH * 0.4) / 8760);
  return {
    likelihood, impact, score, level: toLevel(score), lBand: band(likelihood), iBand: band(impact), drivers, impactParts,
    expectedAvailPct, selfSupplyHours: demandHours * (1 - expectedAvailPct / 100), demandHours, alternatives, mitigations,
    after: { score: afterScore, level: toLevel(afterScore), expectedAvailPct: afterAvail },
  };
}
