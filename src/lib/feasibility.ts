// Preliminary techno-economic estimate. NOT an engineering-certified feasibility study.
import type { FeasibilityInputs } from '../types';
import type { MatchResult } from './matching';
import { ENGINE } from './matching';
import { FUELS, clamp } from './util';

export interface FeasibilityInputsExt extends FeasibilityInputs {
  demandCapKW: number;
  otherCapex: number; // crossings, civil works, contingency (₹)
  projectLife: number; // years
  discountPct: number; // % per year
  fuelEscPct: number; // displaced-fuel price escalation, % per year
  opexEscPct: number; // operating-cost escalation, % per year
  carbonPrice: number; // ₹ per t CO₂ (internal carbon price / credits), 0 = ignore
  routeLabel?: string;
}

export interface FeasibilityResult {
  recoverableKW: number;
  usefulKW: number;
  usefulMWh: number;
  fuelDisplacedMWh: number;
  savingsINR: number;
  capexINR: number;
  annualCostINR: number;
  netINR: number;
  paybackYears: number; // Infinity if never
  co2t: number;
  npv10: number; // NPV over project life at the chosen discount rate (name kept for compatibility)
  cumulative: { year: number; value: number }[];
  cashflows: { year: number; savings: number; cost: number; carbon: number; net: number; cumulative: number; discountedCum: number }[];
  roiPct: number; // simple annual ROI = year-1 net ÷ capex
  irrPct: number | null;
  discountedPayback: number; // years, Infinity if never
  lcoh: number; // levelised cost of recovered heat, ₹/kWh
  capexBreakdown: { label: string; inr: number }[];
  carbonValueINR: number;
  viable: 'promising' | 'marginal' | 'not-viable';
}

export function computeFeasibility(i: FeasibilityInputsExt): FeasibilityResult {
  const recoverableKW = Math.max(0, i.powerKW * i.usableFraction * i.efficiency);
  const usefulKW = i.demandCapKW > 0 ? Math.min(recoverableKW, i.demandCapKW) : recoverableKW;
  const usefulMWh = (usefulKW * i.hoursPerYear) / 1000;
  const fuelDisplacedMWh = usefulMWh / clamp(i.boilerEfficiency, 0.1, 1);
  const savingsINR = usefulMWh * 1000 * i.altCostPerKWh;
  const pipeline = i.pipelineKm * i.pipelineCostPerKm;
  const other = i.otherCapex ?? 0;
  const capexINR = i.infraCost + pipeline + other;
  const annualCostINR = capexINR * (i.maintenancePct / 100) + i.opexPerYear;
  const co2t = (fuelDisplacedMWh * 1000 * FUELS[i.fuel].kgPerKWh) / 1000;
  const carbonValueINR = co2t * (i.carbonPrice ?? 0);
  const netINR = savingsINR + carbonValueINR - annualCostINR;
  const paybackYears = netINR > 0 ? capexINR / netINR : Infinity;
  const life = Math.max(1, Math.round(i.projectLife ?? 15));
  const r = (i.discountPct ?? 10) / 100, gF = (i.fuelEscPct ?? 0) / 100, gO = (i.opexEscPct ?? 0) / 100;
  const cashflows: FeasibilityResult['cashflows'] = [{ year: 0, savings: 0, cost: capexINR, carbon: 0, net: -capexINR, cumulative: -capexINR, discountedCum: -capexINR }];
  let cum = -capexINR, dcum = -capexINR, dpb = Infinity;
  for (let y = 1; y <= life; y++) {
    const sv = savingsINR * Math.pow(1 + gF, y - 1), cs = annualCostINR * Math.pow(1 + gO, y - 1), cb = carbonValueINR;
    const net = sv + cb - cs; const prevD = dcum;
    cum += net; dcum += net / Math.pow(1 + r, y);
    if (dpb === Infinity && dcum >= 0 && net > 0) dpb = y - 1 + (-prevD) / (dcum - prevD);
    cashflows.push({ year: y, savings: sv, cost: cs, carbon: cb, net, cumulative: cum, discountedCum: dcum });
  }
  const npvAt = (rate: number) => cashflows.reduce((a, c) => a + c.net / Math.pow(1 + rate, c.year), 0);
  let irrPct: number | null = null;
  if (npvAt(0) > 0) { let lo = -0.9, hi = 3; for (let k = 0; k < 80; k++) { const mid = (lo + hi) / 2; if (npvAt(mid) > 0) lo = mid; else hi = mid; } irrPct = ((lo + hi) / 2) * 100; }
  const crf = r > 0 ? (r * Math.pow(1 + r, life)) / (Math.pow(1 + r, life) - 1) : 1 / life;
  const lcoh = usefulMWh > 0 ? (capexINR * crf + annualCostINR) / (usefulMWh * 1000) : Infinity;
  const viable = paybackYears <= 4 ? 'promising' : paybackYears <= 8 ? 'marginal' : 'not-viable';
  return {
    recoverableKW, usefulKW, usefulMWh, fuelDisplacedMWh, savingsINR, capexINR, annualCostINR, netINR, paybackYears, co2t,
    npv10: npvAt(r), cumulative: cashflows.map((c) => ({ year: c.year, value: c.cumulative })), cashflows, viable,
    roiPct: capexINR > 0 ? (netINR / capexINR) * 100 : 0, irrPct, discountedPayback: dpb, lcoh,
    capexBreakdown: [{ label: 'Heat exchangers & controls', inr: i.infraCost }, { label: 'Pipeline', inr: pipeline }, { label: 'Crossings, civil & contingency', inr: other }],
    carbonValueINR,
  };
}

export const DEFAULT_INPUTS: FeasibilityInputsExt = {
  powerKW: 6200, usableFraction: 0.9, hoursPerYear: 6600, efficiency: 0.59, altCostPerKWh: 4.6, fuel: 'natural_gas',
  boilerEfficiency: 0.85, infraCost: 34000000, pipelineKm: 10.4, pipelineCostPerKm: 18000000, maintenancePct: 3,
  opexPerYear: 2500000, demandCapKW: 2800, otherCapex: 0, projectLife: 15, discountPct: 10, fuelEscPct: 3, opexEscPct: 5, carbonPrice: 0,
};

/** Prefill calculator inputs from a match, using the same loss assumptions as the matching engine. */
export function inputsFromMatch(m: MatchResult): FeasibilityInputsExt {
  const s = m.source, d = m.demand;
  const avail = { no: 1, partial: 0.5, full: 0 }[s.reuse];
  const eff = ENGINE.exchangerEff[s.medium] * clamp(1 - ENGINE.pipeLossPerKm * m.distanceKm, 0, 1);
  const hours = Math.min(s.hoursPerDay ?? 0, d.hoursPerDay ?? 0) * Math.min(s.daysPerYear ?? 0, d.daysPerYear ?? 0);
  const deliveredKW = Math.min((s.powerKW ?? 0) * avail * 0.9 * eff, d.powerKW ?? Infinity);
  return {
    powerKW: s.powerKW ?? 0,
    usableFraction: +(avail * 0.9).toFixed(2),
    hoursPerYear: Math.round(hours) || 6000,
    efficiency: +eff.toFixed(2),
    altCostPerKWh: FUELS[d.fuel].costPerKWhTh,
    fuel: d.fuel,
    boilerEfficiency: d.fuel === 'electricity' ? 0.98 : 0.85,
    infraCost: Math.round((deliveredKW * 12000) / 100000) * 100000,
    pipelineKm: +(m.distanceKm * 1.3).toFixed(1),
    pipelineCostPerKm: 18000000,
    maintenancePct: 3,
    opexPerYear: 2500000,
    demandCapKW: d.powerKW ?? 0,
    otherCapex: 0, projectLife: 15, discountPct: 10, fuelEscPct: 3, opexEscPct: 5, carbonPrice: 0,
  };
}

export const ASSUMPTIONS = [
  'Useful heat is capped at the consumer’s stated demand; excess supplier heat is not monetised.',
  'Heat-transfer efficiency bundles exchanger effectiveness and insulated-pipe losses (engine default: 0.65 gas / 0.85 liquid, minus 1.2 % per km).',
  'Pipeline length defaults to 1.3 × straight-line distance; cost per km is an editable placeholder, not a quotation.',
  'Savings are valued at the consumer’s current cost per kWh of delivered heat; fuel-price changes are not modelled.',
  'CO₂ factors are typical defaults per kWh of fuel (natural gas 0.202, coal 0.341, fuel oil 0.279, LPG 0.227 kg/kWh; grid electricity ≈ 0.71 kg/kWh). Replace with site-specific factors for any claim.',
  'No taxes, subsidies, financing costs or heat-pricing agreement between the parties are included. Carbon value is counted only if you enter a carbon price.',
  'Simple payback and ROI use year-1 values; NPV, IRR and discounted payback apply the escalation and discount rates over the project life.',
];
export const REQUIRED_WORK = [
  'Engineering site surveys at both facilities', 'Measured temperature, flow and composition data', 'Heat-exchanger thermal and mechanical design',
  'Material compatibility (corrosion, fouling, acid dew point)', 'Safety, HAZOP and statutory permitting', 'Pipe route, right-of-way and distance assessment',
  'Infrastructure planning, pumping and controls', 'Commercial heat-supply agreement and back-up strategy',
];
