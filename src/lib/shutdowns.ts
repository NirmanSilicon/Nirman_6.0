// Unplanned-shutdown tracking: how often a supplier's heat stream stops without warning, what that
// costs a buyer, and how to protect against it. History in the demo is SIMULATED. Forecasts use a
// simple Poisson model on the last 12 months — a screening indicator, not a guarantee.
import type { HeatDemand, HeatSource, Outage, OutageCause } from '../types';
import { FUELS } from './util';

const DAY = 86400000;
export type ShutdownRisk = 'low' | 'medium' | 'high' | 'unknown';

export interface ShutdownStats {
  hasLog: boolean;
  unplanned12: number;
  planned12: number;
  perYear: number; // unplanned shutdowns per year (last 12 months)
  avgHours: number | null; // mean unplanned outage duration
  longestHours: number;
  unplannedHours12: number;
  plannedHours12: number;
  mtbfDays: number | null; // mean time between unplanned shutdowns
  daysSinceLast: number | null;
  last6: number;
  prev6: number;
  trend: 'improving' | 'stable' | 'worsening';
  risk: ShutdownRisk;
  pNext30: number; // probability of ≥ 1 unplanned shutdown in the next 30 days
  expectedNext12: number;
  byCause: { cause: OutageCause; n: number; hours: number }[];
  monthly: { label: string; unplanned: number; planned: number; unplannedHours: number }[];
  upcoming: Outage[];
  recent: Outage[];
}

export const riskLabel: Record<ShutdownRisk, string> = { low: 'Low risk', medium: 'Medium risk', high: 'High risk', unknown: 'No log yet' };
export const riskTone: Record<ShutdownRisk, 'green' | 'amber' | 'red' | 'slate'> = { low: 'green', medium: 'amber', high: 'red', unknown: 'slate' };

export function shutdownStats(all: Outage[] | undefined, sourceId: string, now = Date.now()): ShutdownStats {
  const evs = (all ?? []).filter((o) => o.sourceId === sourceId);
  const past = evs.filter((o) => +new Date(o.start) <= now);
  const in12 = past.filter((o) => now - +new Date(o.start) <= 365 * DAY);
  const u12 = in12.filter((o) => !o.planned), p12 = in12.filter((o) => o.planned);
  const last6 = u12.filter((o) => now - +new Date(o.start) <= 182 * DAY).length;
  const prev6 = u12.length - last6;
  const perYear = u12.length;
  const avgHours = u12.length ? u12.reduce((a, o) => a + o.hours, 0) / u12.length : null;
  const lastU = past.filter((o) => !o.planned).sort((a, b) => b.start.localeCompare(a.start))[0];
  const hasLog = past.length > 0;
  let risk: ShutdownRisk = !hasLog ? 'unknown' : perYear <= 2 ? 'low' : perYear <= 5 ? 'medium' : 'high';
  if (risk === 'low' && avgHours != null && avgHours > 24) risk = 'medium';
  else if (risk === 'medium' && avgHours != null && avgHours > 24) risk = 'high';
  const trend = last6 > prev6 + 1 ? 'worsening' : prev6 > last6 + 1 ? 'improving' : 'stable';
  const causes = new Map<OutageCause, { n: number; hours: number }>();
  for (const o of u12) { const c = causes.get(o.cause) ?? { n: 0, hours: 0 }; c.n++; c.hours += o.hours; causes.set(o.cause, c); }
  const monthly: ShutdownStats['monthly'] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now); d.setDate(1); d.setMonth(d.getMonth() - i);
    const inMonth = past.filter((o) => { const t = new Date(o.start); return t.getFullYear() === d.getFullYear() && t.getMonth() === d.getMonth(); });
    monthly.push({
      label: d.toLocaleString('en-IN', { month: 'short' }),
      unplanned: inMonth.filter((o) => !o.planned).length,
      planned: inMonth.filter((o) => o.planned).length,
      unplannedHours: inMonth.filter((o) => !o.planned).reduce((a, o) => a + o.hours, 0),
    });
  }
  return {
    hasLog, unplanned12: u12.length, planned12: p12.length, perYear, avgHours,
    longestHours: u12.reduce((a, o) => Math.max(a, o.hours), 0),
    unplannedHours12: u12.reduce((a, o) => a + o.hours, 0), plannedHours12: p12.reduce((a, o) => a + o.hours, 0),
    mtbfDays: perYear > 0 ? 365 / perYear : null,
    daysSinceLast: lastU ? Math.floor((now - +new Date(lastU.start)) / DAY) : null,
    last6, prev6, trend, risk,
    pNext30: 1 - Math.exp((-perYear * 30) / 365), expectedNext12: perYear,
    byCause: [...causes.entries()].map(([cause, v]) => ({ cause, ...v })).sort((a, b) => b.n - a.n),
    monthly,
    upcoming: evs.filter((o) => +new Date(o.start) > now).sort((a, b) => a.start.localeCompare(b.start)),
    recent: past.sort((a, b) => b.start.localeCompare(a.start)),
  };
}

export interface OutageImpact {
  heatLostMWh: number; // heat the buyer must make itself during unplanned outages, per year
  backupCostINR: number; // fuel cost of making that heat with the buyer's own boiler
  shareOfHoursPct: number; // unplanned downtime as % of the buyer's operating hours
  storageForHours: number; // hours of outage a reasonably sized hot-water tank can bridge
  tankM3: number; // tank volume for that bridge
  tankForAvgM3: number | null; // tank needed to bridge the average outage
  penaltyPerHourINR: number; // suggested compensation per unplanned hour (cost of back-up heat)
  backupRequired: boolean;
  advice: string[];
}

/** What unplanned shutdowns mean for one buyer receiving `deliveredKW` from this source. */
export function outageImpact(st: ShutdownStats, source: HeatSource, demand: HeatDemand, deliveredKW: number): OutageImpact {
  const fuel = FUELS[demand.fuel];
  const boilerEff = demand.fuel === 'electricity' ? 0.98 : 0.85;
  const hours = st.unplannedHours12;
  const heatLostMWh = (deliveredKW * hours) / 1000;
  const costPerKWh = fuel.costPerKWhTh; // ₹ per kWh of useful heat from the buyer's own heater
  const backupCostINR = heatLostMWh * 1000 * costPerKWh;
  const buyerHours = (demand.hoursPerDay ?? 24) * (demand.daysPerYear ?? 365);
  // hot-water storage, 40 K usable temperature swing: kWh = m·cp·ΔT  →  m³ ≈ kWh × 3600 / (4.19 × 40 × 975)
  const m3PerKWh = 3600 / (4.19 * 40 * 975);
  const bridge = 2;
  const tankM3 = deliveredKW * bridge * m3PerKWh;
  const tankForAvgM3 = st.avgHours != null ? deliveredKW * st.avgHours * m3PerKWh : null;
  const backupRequired = demand.consistency !== 'flexible' || (st.avgHours ?? 0) > bridge || st.risk === 'high';
  const advice: string[] = [];
  if (!st.hasLog) advice.push('No shutdown history yet — ask the supplier for 12 months of outage records before signing.');
  advice.push(backupRequired
    ? `Keep the existing ${fuel.label.toLowerCase()} heater commissioned as back-up: an average outage lasts ${st.avgHours != null ? Math.round(st.avgHours) : '—'} h, far longer than storage can bridge.`
    : 'Short outages and a flexible process: a small hot-water tank plus the existing heater on standby is enough.');
  advice.push(`A ${fmt0(tankM3)} m³ hot-water tank bridges about ${bridge} h — enough for trips and grid dips, so the back-up heater has time to fire up.`);
  if (st.risk === 'high') advice.push('High shutdown frequency: put an availability guarantee and per-hour compensation in the heat-supply contract, or consider a second supplier.');
  if (st.trend === 'worsening') advice.push(`Shutdowns are rising (${st.last6} in the last 6 months vs ${st.prev6} before) — review the supplier's maintenance plan.`);
  if (source.pattern !== 'continuous') advice.push('The stream is not continuous even without faults — plan back-up for normal stoppages too.');
  advice.push('Contract: require advance notice of planned shutdowns (at least 30 days) and live alerts for unplanned ones via HEATBRIDGE.');
  return {
    heatLostMWh, backupCostINR, shareOfHoursPct: buyerHours > 0 ? (hours / buyerHours) * 100 : 0,
    storageForHours: bridge, tankM3, tankForAvgM3, penaltyPerHourINR: deliveredKW * costPerKWh, backupRequired, advice,
  };
}

/** Reliability-score factor (max 10) for unplanned shutdowns. */
export function unplannedFactor(st: ShutdownStats | null) {
  if (!st || !st.hasLog) return { score: 5, note: 'no shutdown log yet' };
  let score = 10 * Math.max(0, 1 - st.perYear / 10);
  if (st.avgHours != null && st.avgHours > 24) score *= 0.7;
  return { score, note: `${st.perYear} unplanned in 12 months${st.avgHours != null ? `, avg ${Math.round(st.avgHours)} h` : ''}` };
}

/** Feasibility adjustment: the share of contracted heat lost to unplanned shutdowns. */
export function availabilityFactor(st: ShutdownStats, hoursPerYear: number) {
  return hoursPerYear > 0 ? Math.max(0, 1 - st.unplannedHours12 / hoursPerYear) : 1;
}

const fmt0 = (v: number) => Math.round(v).toLocaleString('en-IN');
