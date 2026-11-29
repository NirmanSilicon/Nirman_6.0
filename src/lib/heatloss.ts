// Heat-loss predictor for a heat-transport pipeline (supply + return pipe).
// Steady-state model: each pipe loses heat to its surroundings in proportion to the temperature
// difference, so the water cools exponentially along the pipe:
//   T(x) = T_amb + (T_in − T_amb) · exp(−U·x / (ṁ·cp))
// U is a linear heat-loss coefficient (W per metre per K) that depends on pipe size, insulation
// class and how the pipe is laid. Values are typical screening figures, not a supplier datasheet.

export type Carrier = 'hot-water' | 'pressurised-water' | 'thermal-oil';
export type PipeSystem = 'buried' | 'overhead' | 'old';
export type Insulation = 'series1' | 'series2' | 'series3';

export const CARRIERS: Record<Carrier, { label: string; cp: number; rho: number; maxC: number; note: string }> = {
  'hot-water': { label: 'Hot water (≤ 100 °C)', cp: 4.19, rho: 975, maxC: 100, note: 'Cheapest carrier; unpressurised loops up to ~95–100 °C.' },
  'pressurised-water': { label: 'Pressurised hot water (≤ 180 °C)', cp: 4.25, rho: 920, maxC: 180, note: 'Needs pressure-rated pipe (≈ 10–16 bar).' },
  'thermal-oil': { label: 'Thermal oil (≤ 320 °C)', cp: 2.3, rho: 850, maxC: 320, note: 'High temperature at low pressure; lower heat capacity, so higher flow.' },
};
export const SYSTEMS: Record<PipeSystem, { label: string; mult: number; ambient: number; note: string }> = {
  buried: { label: 'Pre-insulated, buried', mult: 1.0, ambient: 27, note: 'Steel pipe in PUR foam and HDPE casing, ~1 m underground (ground ≈ 27 °C in Odisha).' },
  overhead: { label: 'Overhead pipe rack', mult: 1.6, ambient: 30, note: 'Insulated pipe on a rack; exposed to wind and rain.' },
  old: { label: 'Old / poorly insulated pipe', mult: 2.6, ambient: 30, note: 'Damaged or wet insulation — typical of ageing plant pipework.' },
};
export const INSULATION: Record<Insulation, { label: string; mult: number }> = {
  series1: { label: 'Standard (Series 1)', mult: 1.0 },
  series2: { label: 'Thicker (Series 2)', mult: 0.8 },
  series3: { label: 'Extra-thick (Series 3)', mult: 0.68 },
};
const DN = [50, 65, 80, 100, 125, 150, 200, 250, 300, 350, 400, 500];

export interface LossInputs {
  loadKW: number; // heat put into the pipe by the supplier
  supplyC: number; // temperature leaving the supplier's exchanger
  returnC: number; // temperature coming back from the buyer
  distanceKm: number; // route length (one way)
  carrier: Carrier;
  system: PipeSystem;
  insulation: Insulation;
  ambientC: number;
  monsoon: boolean; // wet season: wetter soil / rain on overhead lines
  dn: number | 'auto';
  hoursPerYear: number;
  heatValuePerKWh: number; // ₹ value of one kWh of delivered heat (buyer's displaced fuel)
  requiredC: number | null; // buyer's process temperature, if known
}

export interface LossResult {
  dn: number;
  flowKgS: number;
  velocity: number;
  uWmK: number;
  arrivalC: number; // supply temperature at the buyer
  dropK: number;
  supplyLossKW: number;
  returnLossKW: number;
  totalLossKW: number;
  lossPct: number;
  deliveredKW: number;
  lossMWhYr: number;
  lossValueINR: number;
  pumpingKW: number;
  maxKmFor10: number | null; // furthest distance keeping total losses ≤ 10 %
  tier: { id: 'excellent' | 'good' | 'acceptable' | 'high' | 'not-viable'; label: string; tone: 'green' | 'cool' | 'amber' | 'heat' | 'red' };
  meetsRequirement: boolean | null;
  warnings: string[];
}

export function linearU(dn: number, system: PipeSystem, ins: Insulation, monsoon: boolean) {
  const base = 0.12 + 0.0006 * dn; // W/m·K per pipe, pre-insulated Series 1 (same basis as the route planner)
  const wet = monsoon ? (system === 'buried' ? 1.1 : 1.2) : 1;
  return base * SYSTEMS[system].mult * INSULATION[ins].mult * wet;
}

export function predictLoss(i: LossInputs): LossResult {
  const c = CARRIERS[i.carrier];
  const dT = Math.max(5, i.supplyC - i.returnC);
  const flow = Math.max(0.01, i.loadKW / (c.cp * dT)); // kg/s
  const dReq = Math.sqrt((4 * (flow / (c.rho * 2.0))) / Math.PI) * 1000; // 2 m/s design velocity
  const dn = i.dn === 'auto' ? DN.find((x) => x >= dReq) ?? 500 : i.dn;
  const velocity = flow / c.rho / ((Math.PI * (dn / 1000) ** 2) / 4);
  const U = linearU(dn, i.system, i.insulation, i.monsoon);
  const L = Math.max(0, i.distanceKm) * 1000;
  const mcp = flow * c.cp * 1000; // W/K
  const k = Math.exp((-U * L) / mcp);
  const arrival = i.ambientC + (i.supplyC - i.ambientC) * k;
  const supplyLossKW = (mcp * (i.supplyC - arrival)) / 1000;
  const returnEnd = i.ambientC + (i.returnC - i.ambientC) * k;
  const returnLossKW = (mcp * (i.returnC - returnEnd)) / 1000;
  const total = Math.max(0, supplyLossKW) + Math.max(0, returnLossKW);
  const lossPct = i.loadKW > 0 ? (total / i.loadKW) * 100 : 0;
  const deliveredKW = Math.max(0, i.loadKW - Math.max(0, supplyLossKW));
  const lossMWhYr = (total * i.hoursPerYear) / 1000;
  const pumpingKW = (flow / c.rho) * (L * 2 * 150 + 150000) / 0.7 / 1000;
  const tier: LossResult['tier'] = lossPct < 5 ? { id: 'excellent', label: 'Excellent — under 5 % lost', tone: 'green' }
    : lossPct < 10 ? { id: 'good', label: 'Good — under 10 % lost', tone: 'cool' }
    : lossPct < 20 ? { id: 'acceptable', label: 'Acceptable — 10–20 % lost', tone: 'amber' }
    : lossPct < 35 ? { id: 'high', label: 'High — 20–35 % lost', tone: 'heat' }
    : { id: 'not-viable', label: 'Not viable — over 35 % lost', tone: 'red' };
  // furthest distance at ≤ 10 % total loss, with this load and pipe
  const pctAt = (km: number) => { const kk = Math.exp((-U * km * 1000) / mcp); return (((i.supplyC - i.ambientC) + (i.returnC - i.ambientC)) * (1 - kk) * mcp) / 1000 / i.loadKW * 100; };
  let maxKmFor10: number | null = null;
  if (pctAt(0.1) <= 10) { let lo = 0.1, hi = 200; if (pctAt(hi) <= 10) maxKmFor10 = hi; else { for (let n = 0; n < 50; n++) { const mid = (lo + hi) / 2; if (pctAt(mid) <= 10) lo = mid; else hi = mid; } maxKmFor10 = lo; } }
  const warnings: string[] = [];
  if (i.supplyC > c.maxC) warnings.push(`${c.label.split(' (')[0]} is limited to about ${c.maxC} °C — choose a higher-temperature carrier.`);
  if (i.returnC >= i.supplyC) warnings.push('Return temperature must be below the supply temperature.');
  if (velocity > 3) warnings.push(`Flow velocity ${velocity.toFixed(1)} m/s is high — choose a larger pipe to limit pumping power and erosion.`);
  if (velocity < 0.3) warnings.push(`Flow velocity ${velocity.toFixed(2)} m/s is very low — the pipe is oversized, so it loses heat without carrying much.`);
  if (i.loadKW < 500 && i.distanceKm > 5) warnings.push('Small loads lose a large share of their heat over long distances — look for a closer buyer.');
  const meetsRequirement = i.requiredC != null ? arrival >= i.requiredC : null;
  return {
    dn, flowKgS: flow, velocity, uWmK: U, arrivalC: arrival, dropK: i.supplyC - arrival, supplyLossKW, returnLossKW, totalLossKW: total, lossPct,
    deliveredKW, lossMWhYr, lossValueINR: lossMWhYr * 1000 * i.heatValuePerKWh, pumpingKW, maxKmFor10, tier, meetsRequirement, warnings,
  };
}

/** Loss % and arrival temperature along the distance axis, for the chart. */
export function lossCurve(i: LossInputs, maxKm = 25, steps = 26) {
  return Array.from({ length: steps }, (_, n) => {
    const km = (maxKm * n) / (steps - 1);
    const base = predictLoss({ ...i, distanceKm: km });
    const s3 = predictLoss({ ...i, distanceKm: km, insulation: 'series3', dn: base.dn });
    const oh = predictLoss({ ...i, distanceKm: km, system: i.system === 'buried' ? 'overhead' : 'buried', ambientC: SYSTEMS[i.system === 'buried' ? 'overhead' : 'buried'].ambient, dn: base.dn });
    return { km: `${km.toFixed(0)} km`, kmN: km, loss: +base.lossPct.toFixed(2), s3: +s3.lossPct.toFixed(2), alt: +oh.lossPct.toFixed(2), arrival: +base.arrivalC.toFixed(1) };
  });
}

/** What-if options that would cut the loss. */
export function whatIfs(i: LossInputs, base: LossResult) {
  const opts: { label: string; r: LossResult }[] = [];
  if (i.insulation !== 'series3') opts.push({ label: 'Extra-thick insulation (Series 3)', r: predictLoss({ ...i, insulation: 'series3', dn: base.dn }) });
  if (i.system !== 'buried') opts.push({ label: 'Bury a pre-insulated pipe instead', r: predictLoss({ ...i, system: 'buried', ambientC: SYSTEMS.buried.ambient, dn: base.dn }) });
  if (i.returnC - 10 > i.ambientC + 10) opts.push({ label: 'Return 10 K colder (buyer extracts more heat)', r: predictLoss({ ...i, returnC: i.returnC - 10 }) });
  if (i.distanceKm > 2) opts.push({ label: 'Half the distance (closer buyer)', r: predictLoss({ ...i, distanceKm: i.distanceKm / 2 }) });
  opts.push({ label: 'Double the heat load (bigger buyer / two buyers)', r: predictLoss({ ...i, loadKW: i.loadKW * 2 }) });
  return opts;
}
