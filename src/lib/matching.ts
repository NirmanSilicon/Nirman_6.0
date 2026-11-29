// HEATBRIDGE Smart Matching Engine (v0.3, heuristic).
// Screens supplier/consumer pairs with hard technical gates first, then scores the survivors.
// Output is a preliminary screening result — NOT an engineering assessment.
import type { Facility, HeatDemand, HeatSource } from '../types';
import { clamp, distanceKm } from './util';

export const ENGINE = {
  maxDistanceKm: 25, // beyond this, transport losses + pipeline capex rarely work for heat
  fullScoreDistanceKm: 3,
  approachK: { gas: 40, liquid: 10, steam: 15 } as Record<string, number>, // min exchanger temperature approach
  transportDropKPerKm: 0.8, // delivered-temperature drop of the intermediate loop
  exchangerEff: { gas: 0.65, liquid: 0.85, steam: 0.8 } as Record<string, number>,
  pipeLossPerKm: 0.012, // fraction of heat lost per km of insulated pipe
  minCoverage: 0.15,
  minScheduleOverlap: 0.3,
  heatPumpMaxLiftK: 70, // industrial heat pumps typically provide lifts up to ~70 K
  weights: { distance: 20, temperature: 25, power: 20, schedule: 15, consistency: 10, safety: 10 },
};

/** Estimated heating COP: 55 % of the Carnot limit between the waste-heat source (−5 K) and the sink (+5 K). */
export function heatPumpCOP(sourceC: number, sinkC: number) {
  const tc = sourceC - 5 + 273.15, th = sinkC + 5 + 273.15;
  return Math.max(1.2, Math.min(6, 0.55 * (th / Math.max(1, th - tc))));
}

export type Verdict = 'strong' | 'possible' | 'weak' | 'rejected' | 'incomplete';

export interface MatchFactor { key: keyof typeof ENGINE.weights; label: string; score: number; max: number; note: string }
export interface MatchResult {
  sourceId: string;
  demandId: string;
  supplier: Facility;
  consumer: Facility;
  source: HeatSource;
  demand: HeatDemand;
  distanceKm: number;
  score: number; // 0-100 (0 when rejected/incomplete)
  verdict: Verdict;
  factors: MatchFactor[];
  multipliers: { label: string; factor: number }[];
  deliveredTempC: number | null;
  deliveredPowerKW: number | null;
  coverage: number | null;
  scheduleOverlap: number | null;
  reasons: string[]; // why it matches
  concerns: string[]; // what makes it unsuitable / risky
  rejections: string[]; // hard-gate failures
  missing: string[];
  checks: string[]; // technical checks required
  heatPumpNote: string | null;
}

const reuseAvail = { no: 1, partial: 0.5, full: 0 } as const;
const patternRel = { continuous: 1, batch: 0.7, intermittent: 0.5 } as const;
const seasonalRel = { low: 1, medium: 0.85, high: 0.65 } as const;
const needRel = { strict: 0.9, moderate: 0.7, flexible: 0.5 } as const;

export function evaluatePair(source: HeatSource, demand: HeatDemand, supplier: Facility, consumer: Facility): MatchResult {
  const d = distanceKm(supplier, consumer);
  const r: MatchResult = {
    sourceId: source.id, demandId: demand.id, supplier, consumer, source, demand,
    distanceKm: d, score: 0, verdict: 'possible', factors: [], multipliers: [],
    deliveredTempC: null, deliveredPowerKW: null, coverage: null, scheduleOverlap: null,
    reasons: [], concerns: [], rejections: [], missing: [], checks: [], heatPumpNote: null,
  };

  // ---------- data completeness ----------
  if (source.tempC == null) r.missing.push('Source temperature');
  if (source.powerKW == null) r.missing.push('Source available thermal power');
  if (source.hoursPerDay == null || source.daysPerYear == null) r.missing.push('Source operating schedule');
  if (demand.tempC == null) r.missing.push('Consumer required temperature');
  if (demand.powerKW == null) r.missing.push('Consumer required thermal power');
  if (demand.hoursPerDay == null || demand.daysPerYear == null) r.missing.push('Consumer operating schedule');
  const critical = r.missing.length > 0;
  if (!source.flow) r.missing.push('Measured heat-carrier flow rate');
  if (demand.annualSpendINR == null) r.missing.push('Consumer current energy expenditure');
  if (!source.existingRecovery || source.existingRecovery === 'Unknown') r.missing.push('Details of existing heat-recovery equipment');
  r.missing.push('Hourly load / availability profiles (both sides)', 'Pipe route survey and right-of-way');

  // ---------- hard gates ----------
  if (supplier.id === consumer.id) r.rejections.push('Same facility — internal heat integration is outside inter-company matching.');
  if (source.reuse === 'full') r.rejections.push('Supplier reports this heat is already fully reused on site.');
  if (d > ENGINE.maxDistanceKm)
    r.rejections.push(`Distance ≈ ${d.toFixed(1)} km exceeds the ${ENGINE.maxDistanceKm} km screening limit — heat losses and pipeline cost make a direct heat link unlikely.`);

  const medium = source.medium;
  if (source.tempC != null && demand.tempC != null) {
    const delivered = source.tempC - ENGINE.approachK[medium] - ENGINE.transportDropKPerKm * d;
    r.deliveredTempC = delivered;
    if (delivered < demand.tempC) {
      const similar = source.tempC >= demand.tempC;
      r.rejections.push(
        `Estimated delivered temperature ≈ ${Math.round(delivered)} °C is below the required ${demand.tempC} °C` +
          (similar ? ` — the source (${source.tempC} °C) is nominally hotter, but exchanger approach (${ENGINE.approachK[medium]} K) and transport losses close the gap.` : '.'),
      );
      // heat pumps upgrade genuinely low-grade heat (source colder than the process need)
      if (demand.tempC - delivered <= ENGINE.heatPumpMaxLiftK && source.tempC >= 35 && source.tempC < demand.tempC) {
        const cop = heatPumpCOP(source.tempC, demand.tempC);
        r.heatPumpNote = `Heat-pump upgrade path: an industrial heat pump could lift ≈ ${Math.round(demand.tempC - delivered)} K (estimated COP ≈ ${cop.toFixed(1)}: 1 kWh of electricity + ${(cop - 1).toFixed(1)} kWh of waste heat → ${cop.toFixed(1)} kWh of useful heat). Not scored by the engine.`;
      }
    }
  }
  if (source.powerKW != null && demand.powerKW != null) {
    const avail = reuseAvail[source.reuse];
    const delivered = source.powerKW * avail * ENGINE.exchangerEff[medium] * clamp(1 - ENGINE.pipeLossPerKm * d, 0, 1);
    r.deliveredPowerKW = delivered;
    r.coverage = delivered / demand.powerKW;
    if (r.coverage < ENGINE.minCoverage)
      r.rejections.push(`Deliverable heat ≈ ${Math.round(delivered)} kW would cover only ${(r.coverage * 100).toFixed(0)} % of the ${demand.powerKW} kW demand.`);
  }
  if (source.hoursPerDay != null && source.daysPerYear != null && demand.hoursPerDay != null && demand.daysPerYear != null) {
    const o = (Math.min(source.hoursPerDay, demand.hoursPerDay) / demand.hoursPerDay) * (Math.min(source.daysPerYear, demand.daysPerYear) / demand.daysPerYear);
    r.scheduleOverlap = o;
    if (o < ENGINE.minScheduleOverlap) r.rejections.push(`Operating schedules overlap for only ≈ ${(o * 100).toFixed(0)} % of the consumer's demand hours.`);
  }
  const reliability = patternRel[source.pattern] * seasonalRel[source.seasonal];
  if (demand.consistency === 'strict' && source.pattern === 'intermittent')
    r.rejections.push('Consumer needs a strictly continuous supply; this source is intermittent.');
  if (source.contaminant === 'toxic' && demand.category.toLowerCase().includes('food'))
    r.rejections.push('Toxic heat-carrier stream next to a food process — not screened as acceptable even with indirect exchange.');

  if (r.heatPumpNote && r.rejections.length > 1) r.heatPumpNote = null; // only when temperature is the sole blocker

  if (critical) {
    r.verdict = 'incomplete';
    r.concerns.push('Critical registration data is missing, so a compatibility score cannot be computed.');
    if (r.rejections.length) r.verdict = 'rejected';
    addChecks(r);
    return r;
  }

  // ---------- scoring ----------
  const W = ENGINE.weights;
  const distScore = W.distance * clamp(1 - (d - ENGINE.fullScoreDistanceKm) / (ENGINE.maxDistanceKm - ENGINE.fullScoreDistanceKm), 0, 1);
  const margin = (r.deliveredTempC ?? 0) - (demand.tempC ?? 0);
  const tempScore = margin < 0 ? 0 : margin >= 60 ? W.temperature : W.temperature * (0.48 + 0.52 * (margin / 60));
  const cov = r.coverage ?? 0;
  const powerScore = W.power * Math.pow(clamp(cov, 0, 1), 0.8);
  const schedScore = W.schedule * (r.scheduleOverlap ?? 0);
  const consScore = W.consistency * clamp(reliability / needRel[demand.consistency], 0, 1);
  const safetyBase = { none: 1, dust: 0.7, corrosive: 0.5, toxic: 0.2 }[source.contaminant];
  const safetyScore = W.safety * safetyBase;

  r.factors = [
    { key: 'distance', label: 'Distance', score: distScore, max: W.distance, note: `${d.toFixed(1)} km straight-line` },
    { key: 'temperature', label: 'Temperature', score: tempScore, max: W.temperature, note: margin >= 0 ? `+${Math.round(margin)} K margin after losses` : `${Math.round(margin)} K short` },
    { key: 'power', label: 'Thermal power', score: powerScore, max: W.power, note: `${Math.round((cov) * 100)} % of demand coverable` },
    { key: 'schedule', label: 'Schedule overlap', score: schedScore, max: W.schedule, note: `${Math.round((r.scheduleOverlap ?? 0) * 100)} % of demand hours` },
    { key: 'consistency', label: 'Supply consistency', score: consScore, max: W.consistency, note: `${source.pattern}, ${source.seasonal} seasonal variation vs ${demand.consistency} need` },
    { key: 'safety', label: 'Technical & safety', score: safetyScore, max: W.safety, note: source.contaminant === 'none' ? 'Clean heat carrier' : `${source.contaminant} stream` },
  ];

  if (demand.consistency === 'strict' && source.pattern !== 'continuous')
    r.multipliers.push({ label: 'Strict continuity needed but source is not continuous — full backup capacity required', factor: 0.8 });
  if (demand.hazardousArea)
    r.multipliers.push({ label: 'Consumer interface sits in a classified hazardous area — certified equipment & permits', factor: 0.75 });
  if (source.contaminant === 'corrosive' && (source.tempC ?? 0) < 220)
    r.multipliers.push({ label: 'Corrosive low-temperature flue gas — acid dew-point limits usable heat', factor: 0.9 });

  let score = r.factors.reduce((s, f) => s + f.score, 0);
  for (const m of r.multipliers) score *= m.factor;
  score -= Math.min(6, Math.max(0, r.missing.length - 2) * 2); // data-gap penalty
  r.score = r.rejections.length ? 0 : Math.round(clamp(score, 0, 100));

  // ---------- explanations ----------
  if (d <= 10) r.reasons.push(`Close proximity (${d.toFixed(1)} km) keeps transport losses and pipeline cost manageable.`);
  else if (d <= ENGINE.maxDistanceKm) r.concerns.push(`At ${d.toFixed(1)} km the pipeline becomes a major cost item; route length may be 1.2–1.5× straight-line.`);
  if (margin >= 60) r.reasons.push(`Ample temperature headroom: ≈ ${Math.round(r.deliveredTempC!)} °C deliverable vs ${demand.tempC} °C needed.`);
  else if (margin >= 0) r.concerns.push(`Tight temperature margin (${Math.round(margin)} K) — sensitive to fouling and part-load operation.`);
  if (cov >= 1) r.reasons.push(`Deliverable heat (≈ ${Math.round(r.deliveredPowerKW!)} kW) can cover the full ${demand.powerKW} kW demand.`);
  else if (cov >= ENGINE.minCoverage) r.concerns.push(`Partial coverage: ≈ ${Math.round(cov * 100)} % of demand; the existing heater stays in service for the rest.`);
  if ((r.scheduleOverlap ?? 0) >= 0.9) r.reasons.push('Operating schedules align well.');
  else if ((r.scheduleOverlap ?? 0) >= ENGINE.minScheduleOverlap) r.concerns.push('Schedules only partly overlap — thermal storage could help.');
  if (reliability >= needRel[demand.consistency]) r.reasons.push(`Supply pattern (${source.pattern}) meets the consumer's ${demand.consistency} consistency requirement.`);
  else r.concerns.push(`Supply pattern (${source.pattern}) is less steady than the consumer's ${demand.consistency} requirement.`);
  if (source.reuse === 'partial') r.concerns.push('Supplier already reuses part of this stream; only the remainder is counted.');
  for (const m of r.multipliers) r.concerns.push(m.label + '.');

  r.verdict = r.rejections.length ? 'rejected' : r.score >= 75 ? 'strong' : r.score >= 55 ? 'possible' : 'weak';
  addChecks(r);
  return r;
}

function addChecks(r: MatchResult) {
  const s = r.source;
  r.checks.push('Site survey and measured temperature / flow logging (≥ 2 weeks) at the source');
  if (s.medium === 'gas') r.checks.push('Flue-gas composition analysis and exchanger fouling / corrosion assessment');
  if (s.contaminant === 'corrosive') r.checks.push('Acid dew-point calculation and material selection');
  if (s.contaminant === 'dust') r.checks.push('Dust loading assessment — soot-blowing / filtration design');
  r.checks.push('Intermediate loop design (pressurised water / thermal oil) and heat-exchanger sizing');
  r.checks.push('Pipeline route, insulation and pumping-energy study');
  if (r.demand.category.toLowerCase().includes('food') || r.consumer.industry === 'Pharmaceutical')
    r.checks.push('Hygiene: confirm indirect exchange only — no contact between heat carrier and product');
  if (r.demand.hazardousArea) r.checks.push('Hazardous-area classification review and statutory approvals');
  r.checks.push('Back-up heating strategy for supplier shutdowns, and a commercial heat-supply agreement');
}

export function matchesForSource(source: HeatSource, demands: HeatDemand[], facilities: Facility[]): MatchResult[] {
  const sup = facilities.find((f) => f.id === source.facilityId);
  if (!sup) return [];
  return demands
    .map((d) => { const c = facilities.find((f) => f.id === d.facilityId); return c ? evaluatePair(source, d, sup, c) : null; })
    .filter((x): x is MatchResult => !!x && x.supplier.id !== x.consumer.id);
}

export function matchesForDemand(demand: HeatDemand, sources: HeatSource[], facilities: Facility[]): MatchResult[] {
  const con = facilities.find((f) => f.id === demand.facilityId);
  if (!con) return [];
  return sources
    .map((s) => { const f = facilities.find((x) => x.id === s.facilityId); return f ? evaluatePair(s, demand, f, con) : null; })
    .filter((x): x is MatchResult => !!x && x.supplier.id !== x.consumer.id);
}

export function allMatches(sources: HeatSource[], demands: HeatDemand[], facilities: Facility[]): MatchResult[] {
  return sources.flatMap((s) => matchesForSource(s, demands, facilities));
}

export const verdictLabel: Record<Verdict, string> = {
  strong: 'Strong candidate', possible: 'Possible', weak: 'Weak', rejected: 'Rejected', incomplete: 'Incomplete data',
};
