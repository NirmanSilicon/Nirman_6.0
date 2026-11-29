// HEATBRIDGE engineering & profit model (Prototype Implementation Guide + Engineering & Safety
// Matching Criteria). Every number marked "editable default" lives in DEFAULTS and can be changed
// in the app. Modules M1–M8 and E1–E6 are pure functions. Screening, not engineering design.

export type LoopMedium = 'low_temp' | 'hot_water' | 'phw' | 'steam' | 'thermal_oil';
export type SourceKind = 'flue_gas' | 'steam' | 'hot_water' | 'thermal_oil' | 'cooling_water';
export type FuelKey = 'coal' | 'natural_gas' | 'fuel_oil' | 'lpg' | 'biomass' | 'electricity';

export const MEDIUM_LABEL: Record<LoopMedium, string> = {
  low_temp: 'Low-temperature water (< 70 °C)', hot_water: 'Hot water (70–95 °C)', phw: 'Pressurised hot water (110–180 °C)', steam: 'Saturated steam', thermal_oil: 'Thermal oil',
};

export const DEFAULTS = {
  tempWindows: {
    low_temp: { supply: [50, 70], minDT: 20, approach: 5 },
    hot_water: { supply: [70, 95], minDT: 25, approach: 10 },
    phw: { supply: [110, 180], minDT: 40, approach: 10 },
    steam: { supply: [120, 200], minDT: 0, approach: 10 },
    thermal_oil: { supply: [150, 285], minDT: 20, approach: 18 },
  } as Record<LoopMedium, { supply: [number, number]; minDT: number; approach: number }>,
  lossLimits: { steam: { good: 5, reject: 10 }, thermal_oil: { good: 5, reject: 10 }, phw: { good: 10, reject: 20 }, hot_water: { good: 15, reject: 25 }, low_temp: { good: 15, reject: 25 } } as Record<LoopMedium, { good: number; reject: number }>,
  etaHX: { liquid: 0.85, gas: 0.7 },
  gasApproachK: 25,
  minRecoverableKW: 100, minSharedHours: 2000, preferredHours: 4000, minAvailabilityPct: 90,
  detourFactor: 1.3, dMaxConst: 3, hardCapKm: 30, steamMaxKm: 5, thermalOilMaxKm: 1,
  maxLiftK: 100, copFactor: 0.5, pumpMaxPct: 3,
  velocity: 2, rho: 950, cp: 4.2, mu: 0.00021, roughnessM: 0.045e-3, pumpEff: 0.75, soilC: 27, airC: 30, overheadMult: 1.6,
  steamExtraLossPct: 4, hfg: 2100,
  // E1 capex — placeholders to replace with quotes
  capex: { baseLakhPerKm: 80, dnLakhPerMmKm: 0.4, hxPerKW: 3000, pumpsLakh: 50, crossingLakh: { highway: 40, river: 80, rail: 60 }, contingencyPct: 15, heatPumpPerKWe: 45000, steamCondLakhPerKm: 20 },
  omPct: 2, tariff: 8, discountPct: 12, lifeYears: 20, boilerOMAdder: 250, heatPricePct: 75,
  feasiblePayback: 4, marginalPayback: 7,
  efGrid: 0.716, // tCO₂/MWh, CEA database v19.0 (FY 2022-23)
  fuels: {
    coal: { label: 'Coal', unit: 'kg', price: 5.6, gcvKWh: 5.58, ef: 0.341, boilerEff: 0.75 },
    natural_gas: { label: 'Natural gas', unit: 'SCM', price: 45, gcvKWh: 10.5, ef: 0.202, boilerEff: 0.85 },
    fuel_oil: { label: 'Furnace oil', unit: 'kg', price: 55, gcvKWh: 11.2, ef: 0.279, boilerEff: 0.85 },
    lpg: { label: 'LPG', unit: 'kg', price: 70, gcvKWh: 13.6, ef: 0.227, boilerEff: 0.88 },
    biomass: { label: 'Biomass', unit: 'kg', price: 4, gcvKWh: 3.5, ef: 0, boilerEff: 0.7 },
    electricity: { label: 'Electric heater', unit: 'kWh', price: 8, gcvKWh: 1, ef: 0.716, boilerEff: 0.98 },
  } as Record<FuelKey, { label: string; unit: string; price: number; gcvKWh: number; ef: number; boilerEff: number }>,
  weights: { economics: 35, technical: 25, reliability: 15, route: 10, environment: 10, data: 5 },
  bands: { strong: 70, possible: 50 },
  platform: { successPct: 2, txPerMWh: 25, saasPerMonth: 25000, onboardLakh: 4, supportLakhPerYr: 1.5, maxTakePct: 10 },
  carbonPricePerT: 850, // ≈ $10/t at an assumed ₹85/$ — optional line only
  orcEff: 0.12,
  // shared loop (Medium Handling & Shared Pipeline Network doc) — editable defaults
  skidLossPct: 1.5, trunkVelocity: 1.5, rhoHot: 890, muHot: 0.00016, loopCeilingC: 180, loopPressureMarginBar: 2,
  approachK: { flue_gas: 25, steam: 10, thermal_oil: 15, hot_water: 7, cooling_water: 0 } as Record<string, number>,
  heatDensityMin: 3, // MW per km of trunk
  returnIncentivePctPerK: 1, // heat-price bonus / penalty per K the return is colder / warmer than target
  dumpCoolerPerKW: 1500, // ₹/kW of supplier heat when a dump cooler is needed
  boosterMVRPerKW: 12000, mvrElecShare: 0.08, steamLinePerKmLakh: 160, condensatePerKmLakh: 20, steamLineLossPct: 7, unfiredSGPerKW: 4000,
  beforeLoss: { hot_water: 3, steam: 8 } as Record<string, number>,
};
export type Defaults = typeof DEFAULTS;

/** Merge saved overrides (from settings) onto the defaults. */
export function withOverrides(o?: Partial<Record<string, number>>): Defaults {
  const d: Defaults = JSON.parse(JSON.stringify(DEFAULTS));
  if (!o) return d;
  const set = (path: string, v: number) => { const ks = path.split('.'); let cur: Record<string, unknown> = d as unknown as Record<string, unknown>; for (const k of ks.slice(0, -1)) cur = cur[k] as Record<string, unknown>; cur[ks[ks.length - 1]] = v; };
  const mirror: Record<string, string> = { 'lossLimits.hot_water.good': 'lossLimits.low_temp.good', 'lossLimits.hot_water.reject': 'lossLimits.low_temp.reject', 'lossLimits.steam.good': 'lossLimits.thermal_oil.good', 'lossLimits.steam.reject': 'lossLimits.thermal_oil.reject' };
  for (const [k, v] of Object.entries(o)) if (typeof v === 'number' && isFinite(v)) { try { set(k, v); if (mirror[k]) set(mirror[k], v); } catch { /* ignore unknown keys */ } }
  return d;
}

// ---------- inputs ----------
export interface LinkInput {
  name: string;
  source: { kind: SourceKind; label: string; tempC: number; powerKW: number; streamKW?: number; phase: 'gas' | 'liquid' | 'steam'; sulphurBearing: boolean; acidDewPointC: number | null; fuelGas: boolean; hazardous: boolean; sourceSideExchanger: boolean; pressureBarG: number | null; availabilityPct: number; returnMaxC: number | null; disposalCostPerMWh: number };
  loop: { medium: LoopMedium; supplyC: number; returnC: number };
  demand: { label: string; tempC: number; designKW: number; minLoadKW: number; fuel: FuelKey; fuelPrice: number; boilerEff: number; requiredBarG: number | null };
  route: { km: number; straightKm: number; overhead: boolean; crossings: { river: number; highway: number; rail: number }; residentialNearHazard: boolean };
  hours: number; // shared operating hours per year
  avgLoad: number; // average load as a share of design
  verified: boolean;
  complete: boolean; // all required fields present
}

// ---------- M-modules ----------
const DN = [50, 65, 80, 100, 125, 150, 200, 250, 300, 350, 400, 500];
const ID_MM: Record<number, number> = { 50: 54.5, 65: 70.3, 80: 82.5, 100: 107.1, 125: 132.5, 150: 160.3, 200: 210.1, 250: 263, 300: 312.7, 350: 344.4, 400: 393.8, 500: 495 };

/** M1 — recoverable heat (kW) down to a safe floor. */
export function m1Recoverable(i: LinkInput, d: Defaults) {
  const floor = i.source.sulphurBearing && i.source.acidDewPointC != null ? i.source.acidDewPointC + 20 : null;
  const share = floor != null ? Math.max(0, Math.min(1, (i.source.tempC - floor) / Math.max(1, i.source.tempC - 60))) : 1; // declared power assumes cooling to ~60 °C
  return { kw: i.source.powerKW * share, floorC: floor };
}
/** M2 — distance pre-check limit (km). */
export const m2DMax = (pMW: number, hours: number, d: Defaults) => Math.min(d.hardCapKm, d.dMaxConst * Math.sqrt((pMW * hours) / 8000));
/** M3 — loop flow and pipe size. */
export function m3Pipe(qKW: number, ts: number, tr: number, d: Defaults, cp = d.cp, rho = d.rho) {
  const flow = qKW / (cp * Math.max(1, ts - tr));
  const dReq = Math.sqrt((4 * flow) / (Math.PI * rho * d.velocity)) * 1000;
  const dn = DN.find((x) => ID_MM[x] >= dReq) ?? 500;
  const id = ID_MM[dn] / 1000;
  const v = flow / rho / ((Math.PI * id * id) / 4);
  return { flow, dReqMM: dReq, dn, idM: id, v };
}
/** M4 — heat loss of supply + return pipes. */
export function m4Loss(dn: number, km: number, ts: number, tr: number, ta: number, overhead: boolean, d: Defaults) {
  const U = (0.12 + 0.0006 * dn) * (overhead ? d.overheadMult : 1);
  const kw = (U * km * 1000 * ((ts - ta) + (tr - ta))) / 1000;
  return { U, kw, perMetreW: U * ((ts - ta) + (tr - ta)) };
}
/** M5 — delivered supply temperature (exponential decay). */
export const m5Delivered = (ts: number, ta: number, U: number, km: number, flow: number, cp: number) => ta + (ts - ta) * Math.exp((-U * km * 1000) / (flow * cp * 1000));
/** M6 — pressure drop (Swamee–Jain + Darcy–Weisbach) and pumping power (both pipes). */
export function m6Pump(flow: number, idM: number, km: number, d: Defaults, rho = d.rho, mu = d.mu) {
  const v = flow / rho / ((Math.PI * idM * idM) / 4);
  const re = (rho * v * idM) / mu;
  const f = 0.25 / Math.log10(d.roughnessM / (3.7 * idM) + 5.74 / Math.pow(re, 0.9)) ** 2;
  const dp = f * ((km * 1000) / idM) * ((rho * v * v) / 2); // Pa, one pipe
  const kw = (2 * flow * dp) / (rho * d.pumpEff) / 1000;
  return { re, f, dpBar: dp / 1e5, kw };
}
/** M7 — heat pump when delivered heat is too cold. */
export function m7HeatPump(sourceC: number, sinkC: number, qKW: number, d: Defaults) {
  const lift = sinkC - sourceC;
  const cop = d.copFactor * (sinkC + 273.15) / Math.max(1, lift);
  return { lift, cop, elKW: qKW / cop, ok: lift <= d.maxLiftK };
}
/** M8 — steam extras: condensate formed and trap/leak allowance. */
export const m8Steam = (lossKW: number, d: Defaults) => ({ condensateKgH: (lossKW / d.hfg) * 3600, extraPct: d.steamExtraLossPct });

// ---------- E-modules ----------
export const crf = (r: number, n: number) => (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
/** E3 — buyer's avoided cost of useful heat (₹/MWh). */
export function e3Avoided(fuel: FuelKey, price: number, eff: number, d: Defaults) {
  const f = d.fuels[fuel];
  return (price / (f.gcvKWh * eff)) * 1000 + (fuel === 'electricity' ? 0 : d.boilerOMAdder);
}

export type GateStatus = 'pass' | 'flag' | 'reject' | 'skip' | 'info';
export interface Gate { n: number; gate: string; rule: string; status: GateStatus; detail: string }
export type Ownership = 'supplier' | 'buyer' | 'third_party';
export interface Sliders { pricePct: number; capexMult: number; hours: number; ownership: Ownership; carbon: boolean }

export interface LinkResult {
  verdict: 'pass' | 'reject' | 'incomplete';
  rejectReason: string | null;
  gates: Gate[];
  flags: string[];
  alternatives: string[];
  tech: {
    recoverableKW: number; floorC: number | null; sentKW: number; dMax: number; flow: number; dn: number; v: number; U: number; lossKW: number;
    lossPctDesign: number; lossPctMin: number; lossVerdict: 'pass' | 'flag' | 'reject'; deliveredDesignC: number; deliveredMinC: number; needC: number;
    re: number; f: number; dpBar: number; pumpKW: number; pumpPct: number; heatPump: ReturnType<typeof m7HeatPump> | null; condensateKgH: number | null;
  };
  energy: { sentMWh: number; lossMWh: number; deliveredMWh: number; pumpMWh: number; hpMWh: number };
  kpi: { recoveryPct: number; transportPct: number; leverage: number; utilisationPct: number; co2t: number };
  econ: {
    capex: number; capexItems: { label: string; inr: number }[]; opex: number; avoided: number; price: number; revenue: number; lcoh: number; cf: number;
    payback: number; npv: number; irr: number | null; buyerSaving: number; supplierMargin: number; valueCreated: number; verdict: 'Feasible' | 'Marginal' | 'Not feasible'; carbonValue: number;
    owner: { label: string; detail: string }[];
  };
  platform: { successFee: number; txFee: number; saas: number; recurring: number; year1: number; gmYear1: number; gmLater: number; takePct: number; takeOk: boolean };
  score: { total: number; band: 'Strong' | 'Possible' | 'Weak'; parts: { key: string; label: string; weight: number; sub: number; pts: number; note: string }[] } | null;
}

const LAKH = 1e5, CR = 1e7;
const fmtL = (v: number) => `₹${(v / LAKH).toFixed(1)} lakh`;

export function evaluateLink(i: LinkInput, d: Defaults, s?: Partial<Sliders>): LinkResult {
  const sl: Sliders = { pricePct: d.heatPricePct, capexMult: 1, hours: i.hours, ownership: 'supplier', carbon: false, ...s };
  const hours = sl.hours;
  const gates: Gate[] = []; const flags: string[] = []; const alternatives: string[] = [];
  const g = (n: number, gate: string, rule: string, status: GateStatus, detail: string) => gates.push({ n, gate, rule, status, detail });
  const W = d.tempWindows[i.loop.medium];
  const ta = i.route.overhead ? d.airC : d.soilC;
  const rec = m1Recoverable(i, d);
  const sentKW = Math.min(rec.kw * (i.source.phase === 'gas' ? 1 : 1), i.demand.designKW);
  // D_max uses the heat the stream can move (floor-limited, before exchanger effectiveness), as in the criteria doc's screen()
  const streamShare = rec.kw / Math.max(1, i.source.powerKW);
  const pMW = ((i.source.streamKW ?? i.source.powerKW) * streamShare) / 1000;
  const dMax = m2DMax(pMW, hours, d);
  const pipe = m3Pipe(sentKW, i.loop.supplyC, i.loop.returnC, d, i.loop.medium === 'thermal_oil' ? 2.3 : d.cp, i.loop.medium === 'thermal_oil' ? 850 : d.rho);
  const cpL = i.loop.medium === 'thermal_oil' ? 2.3 : d.cp;
  const loss = m4Loss(pipe.dn, i.route.km, i.loop.supplyC, i.loop.returnC, ta, i.route.overhead, d);
  const minShare = Math.max(0.05, i.demand.minLoadKW / Math.max(1, i.demand.designKW));
  const steamExtra = i.loop.medium === 'steam' ? d.steamExtraLossPct : 0;
  const lossPctDesign = (loss.kw / Math.max(1, sentKW)) * 100 + steamExtra;
  const lossPctMin = (loss.kw / Math.max(1, sentKW * minShare)) * 100 + steamExtra;
  const deliveredDesign = m5Delivered(i.loop.supplyC, ta, loss.U, i.route.km, pipe.flow, cpL);
  const deliveredMin = m5Delivered(i.loop.supplyC, ta, loss.U, i.route.km, pipe.flow * minShare, cpL);
  const pump = m6Pump(pipe.flow, pipe.idM, i.route.km, d, i.loop.medium === 'thermal_oil' ? 850 : d.rho, i.loop.medium === 'thermal_oil' ? 0.002 : d.mu);
  const need = i.demand.tempC + W.approach;
  const lim = d.lossLimits[i.loop.medium];
  const lossVerdict = lossPctMin > lim.reject ? 'reject' : lossPctMin > lim.good ? 'flag' : 'pass';
  let hp: ReturnType<typeof m7HeatPump> | null = null;
  let dumpCooler = false;
  let reject = null as string | null;
  const stop = (why: string) => { if (!reject) reject = why; };

  if (!i.complete) {
    g(0, 'Data', 'All required fields present', 'reject', 'Missing required fields — the pair shows as Incomplete data instead of a wrong answer.');
    return blank('incomplete', 'Incomplete data');
  }
  // 1–3 safety
  if (i.source.fuelGas) { g(1, 'Safety', 'Not a toxic / flammable fuel gas', 'reject', 'Fuel gas (e.g. blast-furnace or coke-oven gas) is a fuel, not waste heat — list it as a fuel-gas exchange.'); stop('Fuel gas: list as fuel-gas exchange, not waste heat'); }
  else g(1, 'Safety', 'Not a toxic / flammable fuel gas', 'pass', i.source.phase === 'gas' ? 'Combustion flue gas — heat only, the gas never leaves the fence.' : 'Clean medium.');
  if (!reject) {
    if (i.source.hazardous && !i.source.sourceSideExchanger) { g(2, 'Safety', 'Hazardous gas has a source-side exchanger', 'reject', 'Hazardous / corrosive stream without a declared source-side exchanger.'); stop('Undeclared hazard handling'); }
    else g(2, 'Safety', 'Hazardous gas has a source-side exchanger', i.source.hazardous ? 'pass' : 'skip', i.source.hazardous ? 'Exchanger at source into a clean loop; loop kept at higher pressure, leak detection fitted.' : 'Not a hazardous stream.');
  }
  if (!reject) {
    if (i.loop.medium === 'thermal_oil' && i.route.km > d.thermalOilMaxKm) { g(3, 'Safety', `Thermal oil only within ${d.thermalOilMaxKm} km`, 'reject', `Thermal oil over ${i.route.km.toFixed(1)} km — fire risk and pumping cost.`); stop('Thermal oil off-site'); alternatives.push('Use a pressurised hot-water loop (≤ 180 °C) instead of thermal oil, or a buyer on an adjacent plot.'); }
    else g(3, 'Safety', `Thermal oil only within ${d.thermalOilMaxKm} km`, i.loop.medium === 'thermal_oil' ? 'pass' : 'skip', i.loop.medium === 'thermal_oil' ? 'Adjacent plot.' : 'Not a thermal-oil loop.');
  }
  // 4–5 supply
  if (!reject) {
    if (rec.kw < d.minRecoverableKW) { g(4, 'Supply', `Recoverable heat ≥ ${d.minRecoverableKW} kW`, 'reject', `Only ${Math.round(rec.kw)} kW recoverable${rec.floorC != null ? ` above the ${rec.floorC} °C acid-dew-point floor` : ''}.`); stop(`Below ${d.minRecoverableKW} kW recoverable`); alternatives.push('Reuse the heat on site (pre-heating, space heat) instead of piping it.'); }
    else g(4, 'Supply', `Recoverable heat ≥ ${d.minRecoverableKW} kW`, 'pass', `${Math.round(rec.kw).toLocaleString('en-IN')} kW recoverable${rec.floorC != null ? ` (sulphur-bearing gas counted only down to ${rec.floorC} °C)` : ''}; ${Math.round(sentKW).toLocaleString('en-IN')} kW sent to this buyer.`);
  }
  if (!reject) {
    if (hours < d.minSharedHours) { g(5, 'Supply', `Shared hours ≥ ${d.minSharedHours.toLocaleString('en-IN')} h/yr`, 'reject', `${Math.round(hours)} h/yr overlap.`); stop('Too few shared operating hours'); alternatives.push('Add thermal storage to bridge shift gaps, or find a buyer on the same shift pattern.'); }
    else g(5, 'Supply', `Shared hours ≥ ${d.minSharedHours.toLocaleString('en-IN')} h/yr`, hours < d.preferredHours ? 'flag' : 'pass', `${Math.round(hours).toLocaleString('en-IN')} h/yr overlap${hours < d.preferredHours ? ` — below the preferred ${d.preferredHours.toLocaleString('en-IN')} h` : ''}.`);
    if (!reject && hours < d.preferredHours) flags.push('Low utilisation');
  }
  // 6–7 distance
  if (!reject) {
    const preKm = i.route.straightKm * d.detourFactor;
    if (i.loop.medium === 'steam' && i.route.km > d.steamMaxKm) { g(6, 'Distance', `Steam ≤ ${d.steamMaxKm} km; any medium ≤ ${d.hardCapKm} km`, 'reject', `Steam over ${i.route.km.toFixed(1)} km.`); stop('Steam beyond 5 km'); alternatives.push('Convert the steam to pressurised hot water at the supplier.'); }
    else if (i.route.km > d.hardCapKm) { g(6, 'Distance', `Any medium ≤ ${d.hardCapKm} km`, 'reject', `${i.route.km.toFixed(1)} km route.`); stop(`Route beyond ${d.hardCapKm} km`); }
    else g(6, 'Distance', `Steam ≤ ${d.steamMaxKm} km; any medium ≤ ${d.hardCapKm} km`, 'pass', `${i.route.km.toFixed(1)} km route (pre-check ${preKm.toFixed(1)} km = straight line × ${d.detourFactor}).`);
  }
  if (!reject) {
    const pre = i.route.straightKm * d.detourFactor;
    if (pre > dMax) { g(7, 'Distance', `Pre-check: straight line × ${d.detourFactor} ≤ D_max = 3·√(P·h/8000)`, 'reject', `${pre.toFixed(1)} km > D_max ${dMax.toFixed(1)} km for ${pMW.toFixed(1)} MW × ${Math.round(hours).toLocaleString('en-IN')} h — too far for this much heat.`); stop(`Pre-check ${pre.toFixed(1)} km > D_max ${dMax.toFixed(1)} km`); alternatives.push('Join a shared cluster trunk (Shared Network): pooled heat raises D_max and cuts the cost per MW·km.'); }
    else g(7, 'Distance', `Pre-check: straight line × ${d.detourFactor} ≤ D_max = 3·√(P·h/8000)`, 'pass', `${pre.toFixed(1)} km ≤ D_max ${dMax.toFixed(1)} km (screening limit; the route model below decides).`);
  }
  // loss gate (per medium, at minimum load)
  if (!reject) {
    const det = `${lossPctMin.toFixed(1)} % at minimum load (${lossPctDesign.toFixed(1)} % at design) · ${MEDIUM_LABEL[i.loop.medium]} band: pass ≤ ${lim.good} %, reject > ${lim.reject} %${steamExtra ? ` · incl. ${steamExtra} % traps & leaks` : ''}.`;
    g(7.5, 'Loss', 'Loss % at minimum load within the medium’s band', lossVerdict, det);
    if (lossVerdict === 'reject') stop(`Heat loss ${lossPctMin.toFixed(1)} % at minimum load > ${lim.reject} %`);
    if (lossVerdict === 'flag') flags.push('High heat loss');
  }
  // 8 temperature
  if (!reject) {
    const sup = i.loop.supplyC, srcMax = i.source.tempC - (i.source.phase === 'gas' ? d.gasApproachK : 10);
    if (sup < W.supply[0] || sup > W.supply[1]) { g(8, 'Temperature', 'Supply inside the medium’s window', 'reject', `${sup} °C is outside ${W.supply[0]}–${W.supply[1]} °C for ${MEDIUM_LABEL[i.loop.medium]}.`); stop('Wrong medium for this temperature'); }
    else if (i.source.kind !== 'cooling_water' && sup > srcMax) { g(8, 'Temperature', 'Source hot enough for the loop', 'reject', `Loop supply ${sup} °C needs a source ≥ ${sup + (i.source.phase === 'gas' ? d.gasApproachK : 10)} °C; source is ${i.source.tempC} °C.`); stop('Source too cold for this loop'); }
    else {
      const dtOk = sup - i.loop.returnC >= W.minDT;
      if (!dtOk) flags.push('Small ΔT, large pipe');
      const retOk = i.source.returnMaxC == null || i.loop.returnC <= i.source.returnMaxC;
      if (!retOk) { flags.push('Dump cooler needed (return too warm for the supplier)'); dumpCooler = true; }
      if (deliveredMin >= need && i.source.kind !== 'cooling_water') g(8, 'Temperature', `Delivered ≥ need + ${W.approach} K approach`, 'pass', `Delivered ${deliveredMin.toFixed(1)} °C at minimum load (${deliveredDesign.toFixed(1)} °C design) ≥ ${need} °C.${dtOk ? '' : ' Small ΔT flagged.'}${retOk ? '' : ' Return too warm for the supplier.'}`);
      else {
        hp = m7HeatPump(i.source.kind === 'cooling_water' ? i.source.tempC - 5 : deliveredMin, need, sentKW, d);
        g(8, 'Temperature', `Delivered ≥ need + ${W.approach} K approach`, 'flag', `Delivered ${deliveredMin.toFixed(1)} °C < ${need} °C → heat-pump check.`);
      }
    }
  }
  // 9–10 power
  if (!reject) {
    if (hp) {
      if (!hp.ok) { g(9, 'Power', `Heat-pump lift ≤ ${d.maxLiftK} K`, 'reject', `Lift ${Math.round(hp.lift)} K — COP would fall below economic levels.`); stop(`Heat-pump lift > ${d.maxLiftK} K`); }
      else { g(9, 'Power', `Heat-pump lift ≤ ${d.maxLiftK} K`, 'flag', `Lift ${Math.round(hp.lift)} K, COP ≈ ${hp.cop.toFixed(1)}, ≈ ${Math.round(hp.elKW).toLocaleString('en-IN')} kW electric.`); flags.push(`Heat pump needed (COP ≈ ${hp.cop.toFixed(1)})`); }
    } else g(9, 'Power', `Heat-pump lift ≤ ${d.maxLiftK} K`, 'skip', 'No heat pump needed.');
  }
  const pumpPct = (pump.kw / Math.max(1, sentKW)) * 100;
  if (!reject) {
    const hi = pumpPct > d.pumpMaxPct;
    g(10, 'Power', `Pumping ≤ ${d.pumpMaxPct} % of heat`, hi ? 'flag' : 'pass', `${Math.round(pump.kw)} kW (${pumpPct.toFixed(1)} %) · Δp ${pump.dpBar.toFixed(1)} bar per pipe · DN${pipe.dn}, ${pipe.v.toFixed(2)} m/s.`);
    if (hi) flags.push('High pumping power — resize pipe');
  }
  // 11–13 legal & reliability (flags)
  if (!reject) {
    const bar = i.source.pressureBarG ?? 0;
    const boilers = i.loop.medium === 'steam' && (bar > 3.43 || (pipe.dn > 254 && bar > 0.98));
    g(11, 'Legal', 'Boilers Act steam-pipe thresholds', boilers ? 'flag' : i.loop.medium === 'steam' ? 'pass' : 'skip', boilers ? 'Regulated steam-pipe: inspectorate design approval, registration and inspection.' : i.loop.medium === 'steam' ? 'Below the Act thresholds.' : 'Not a steam link.');
    if (boilers) flags.push('Boilers Act: inspectorate approval');
    g(12, 'Legal', 'No route through residential zone near a hazardous source', i.source.hazardous && i.route.residentialNearHazard ? 'flag' : 'pass', i.source.hazardous && i.route.residentialNearHazard ? 'Route crosses a residential / public zone — off-site emergency-plan review.' : 'No emergency-plan trigger.');
    if (i.source.hazardous && i.route.residentialNearHazard) flags.push('Emergency-plan review');
    const intr = i.source.availabilityPct < d.minAvailabilityPct;
    g(13, 'Reliability', `Availability ≥ ${d.minAvailabilityPct} %`, intr ? 'flag' : 'pass', `${i.source.availabilityPct.toFixed(0)} % 7-day availability${intr ? ' — supply marked interruptible; buyer keeps a 100 % back-up boiler.' : ' — firm supply.'}`);
    if (intr) flags.push('Interruptible supply');
  }
  if (reject && !alternatives.length) {
    const orcKW = rec.kw * d.orcEff;
    if (rec.kw >= 1000) alternatives.push(`On-site heat-to-power (ORC) at the supplier: ≈ ${Math.round(orcKW).toLocaleString('en-IN')} kW electric at ${Math.round(d.orcEff * 100)} % efficiency.`);
    alternatives.push('A heat pump at the buyer using a closer low-grade source, or a nearer buyer.');
  } else if (reject && rec.kw >= 1000 && !alternatives.some((a) => a.includes('ORC'))) alternatives.push(`On-site heat-to-power (ORC) at the supplier: ≈ ${Math.round(rec.kw * d.orcEff).toLocaleString('en-IN')} kW electric.`);

  // ---------- energy & KPIs ----------
  const sentMWh = (sentKW * i.avgLoad * hours) / 1000;
  const lossMWh = (loss.kw * hours) / 1000 + (sentMWh * steamExtra) / 100;
  const hpMWh = hp ? (hp.elKW * i.avgLoad * hours) / 1000 : 0;
  const deliveredMWh = Math.max(0, sentMWh - lossMWh) + hpMWh;
  const pumpMWh = (pump.kw * Math.pow(i.avgLoad, 3) * hours) / 1000;
  const F = d.fuels[i.demand.fuel];
  const co2t = (deliveredMWh / i.demand.boilerEff) * F.ef - (pumpMWh + hpMWh) * d.efGrid;
  const kpi = {
    recoveryPct: (sentKW / Math.max(1, i.source.powerKW)) * 100,
    transportPct: sentMWh ? ((sentMWh - lossMWh) / sentMWh) * 100 : 0,
    leverage: deliveredMWh / Math.max(0.001, pumpMWh + hpMWh),
    utilisationPct: (hours / 8760) * 100,
    co2t,
  };
  // ---------- economics ----------
  const C = d.capex;
  const pipeCost = i.route.km * (C.baseLakhPerKm + C.dnLakhPerMmKm * pipe.dn) * LAKH;
  const cross = (i.route.crossings.highway * C.crossingLakh.highway + i.route.crossings.river * C.crossingLakh.river + i.route.crossings.rail * C.crossingLakh.rail) * LAKH;
  const hx = C.hxPerKW * sentKW;
  const pumps = C.pumpsLakh * LAKH;
  const hpCost = hp ? hp.elKW * C.heatPumpPerKWe : 0;
  const cond = i.loop.medium === 'steam' ? i.route.km * C.steamCondLakhPerKm * LAKH : 0;
  const dump = dumpCooler ? sentKW * d.dumpCoolerPerKW : 0;
  const sub = pipeCost + cross + hx + pumps + hpCost + cond + dump;
  const capex = sub * (1 + C.contingencyPct / 100) * sl.capexMult;
  const capexItems = [
    { label: `Pipeline ${i.route.km.toFixed(1)} km, DN${pipe.dn}${i.route.overhead ? ' (overhead)' : ''}`, inr: pipeCost },
    { label: `Crossings (${i.route.crossings.highway} highway, ${i.route.crossings.river} river, ${i.route.crossings.rail} rail)`, inr: cross },
    { label: `Heat exchangers (${Math.round(sentKW).toLocaleString('en-IN')} kW)`, inr: hx },
    { label: 'Pumps & controls', inr: pumps },
    ...(hpCost ? [{ label: `Heat pump (${Math.round(hp!.elKW)} kWe)`, inr: hpCost }] : []),
    ...(cond ? [{ label: 'Condensate return line', inr: cond }] : []),
    ...(dump ? [{ label: 'Dump cooler at the supplier (return too warm)', inr: dump }] : []),
    { label: `Contingency ${C.contingencyPct} %${sl.capexMult !== 1 ? ` · ×${sl.capexMult.toFixed(2)} capex slider` : ''}`, inr: capex - sub },
  ];
  const opex = capex * (d.omPct / 100) + (pumpMWh + hpMWh) * 1000 * d.tariff;
  const avoided = e3Avoided(i.demand.fuel, i.demand.fuelPrice, i.demand.boilerEff, d);
  const price = avoided * (sl.pricePct / 100);
  const revenue = deliveredMWh * price;
  const r = d.discountPct / 100, n = d.lifeYears;
  const lcoh = deliveredMWh > 0 ? (crf(r, n) * capex + opex) / deliveredMWh : Infinity;
  const carbonValue = sl.carbon ? Math.max(0, co2t) * d.carbonPricePerT : 0;
  const cf = revenue - opex + carbonValue;
  const payback = cf > 0 ? capex / cf : Infinity;
  const ann = (1 - Math.pow(1 + r, -n)) / r;
  const npv = -capex + cf * ann;
  let irr: number | null = null;
  if (cf > 0) { const npvAt = (x: number) => -capex + cf * ((1 - Math.pow(1 + x, -n)) / x); let lo = 0.0001, hi = 5; if (npvAt(lo) > 0) { for (let k = 0; k < 80; k++) { const mid = (lo + hi) / 2; if (npvAt(mid) > 0) lo = mid; else hi = mid; } irr = ((lo + hi) / 2) * 100; } }
  const buyerSaving = (avoided - price) * deliveredMWh;
  const supplierMargin = (price - lcoh) * deliveredMWh;
  const valueCreated = (avoided - lcoh) * deliveredMWh;
  const econVerdict: LinkResult['econ']['verdict'] = payback <= d.feasiblePayback && npv > 0 ? 'Feasible' : payback <= d.marginalPayback && npv > 0 ? 'Marginal' : 'Not feasible';
  const disposal = (i.source.disposalCostPerMWh * sentMWh);
  const owner = {
    supplier: [{ label: 'Who pays capex', detail: 'Supplier builds the link and sells heat.' }, { label: 'Supplier earns', detail: `${fmtL(supplierMargin)}/yr margin${disposal ? ` + ${fmtL(disposal)}/yr cooling-tower cost avoided` : ''}` }, { label: 'Buyer saves', detail: `${fmtL(buyerSaving)}/yr` }],
    buyer: [{ label: 'Who pays capex', detail: 'Buyer builds the link and pays the supplier a small heat fee (10 % of the price).' }, { label: 'Buyer keeps', detail: `${fmtL(valueCreated - price * 0.1 * deliveredMWh)}/yr` }, { label: 'Supplier earns', detail: `${fmtL(price * 0.1 * deliveredMWh)}/yr heat fee${disposal ? ` + ${fmtL(disposal)}/yr cooling cost avoided` : ''}` }],
    third_party: [{ label: 'Who pays capex', detail: 'An ESCO / investor funds the link and sells heat at a discount (heat-as-a-service).' }, { label: 'Investor earns', detail: `${fmtL(supplierMargin - price * 0.1 * deliveredMWh)}/yr after paying the supplier a 10 % heat fee` }, { label: 'Buyer saves · supplier earns', detail: `${fmtL(buyerSaving)}/yr · ${fmtL(price * 0.1 * deliveredMWh)}/yr` }],
  }[sl.ownership];
  if (!reject) {
    if (econVerdict === 'Not feasible') { g(14, 'Economics', `Payback ≤ ${d.marginalPayback} yr and NPV > 0`, 'reject', `Payback ${isFinite(payback) ? payback.toFixed(1) : '∞'} yr, NPV ₹${(npv / CR).toFixed(2)} Cr at ${d.discountPct} % — no heat price leaves both parties better off.`); reject = `Not economic: payback ${isFinite(payback) ? payback.toFixed(1) : '∞'} yr`; }
    else g(14, 'Economics', `Payback ≤ ${d.feasiblePayback} yr (feasible) / ≤ ${d.marginalPayback} yr (marginal), NPV > 0`, econVerdict === 'Feasible' ? 'pass' : 'flag', `Payback ${payback.toFixed(1)} yr, NPV ₹${(npv / CR).toFixed(2)} Cr, IRR ${irr != null ? irr.toFixed(0) : '—'} %, LCOH ₹${Math.round(lcoh).toLocaleString('en-IN')}/MWh vs avoided ₹${Math.round(avoided).toLocaleString('en-IN')}/MWh.`);
    if (econVerdict === 'Marginal') flags.push('Marginal economics');
  }
  // ---------- platform ----------
  const P = d.platform;
  const successFee = capex * (P.successPct / 100), txFee = deliveredMWh * P.txPerMWh, saas = P.saasPerMonth * 12;
  const recurring = txFee + saas, year1 = successFee + recurring;
  const gmYear1 = year1 > 0 ? (year1 - (P.onboardLakh + P.supportLakhPerYr) * LAKH) / year1 : 0;
  const gmLater = recurring > 0 ? (recurring - P.supportLakhPerYr * LAKH) / recurring : 0;
  const takePct = valueCreated > 0 ? (recurring / valueCreated) * 100 : Infinity;
  // ---------- score ----------
  let score: LinkResult['score'] = null;
  if (!reject) {
    const cl = (v: number) => Math.max(0, Math.min(1, v));
    const Wt = d.weights;
    const headroom = Math.max(0, deliveredMin - need);
    const econ = cl((7 - payback) / (7 - 2));
    const tech = cl(0.6 * (1 - lossPctMin / lim.reject) + 0.4 * (hp ? 0 : Math.min(1, headroom / 20)));
    const rel = cl(((i.source.availabilityPct - 80) / 18) * (i.source.availabilityPct < d.minAvailabilityPct ? 0.8 : 1));
    const crossN = i.route.crossings.highway + i.route.crossings.river + i.route.crossings.rail;
    const route = cl(0.8 * ((dMax - i.route.km) / dMax) + 0.2 * (1 - crossN / 5));
    const env = cl((co2t / Math.max(0.01, capex / CR)) / 2000);
    const data = i.verified && i.complete ? 1 : 0.4;
    const parts = [
      { key: 'economics', label: 'Economics', weight: Wt.economics, sub: econ, pts: econ * Wt.economics, note: `payback ${isFinite(payback) ? payback.toFixed(1) : '∞'} yr` },
      { key: 'technical', label: 'Technical', weight: Wt.technical, sub: tech, pts: tech * Wt.technical, note: `loss ${lossPctMin.toFixed(1)} %, headroom ${hp ? 'heat pump' : `${headroom.toFixed(1)} K`}` },
      { key: 'reliability', label: 'Reliability', weight: Wt.reliability, sub: rel, pts: rel * Wt.reliability, note: `${i.source.availabilityPct.toFixed(0)} % available` },
      { key: 'route', label: 'Route', weight: Wt.route, sub: route, pts: route * Wt.route, note: `${i.route.km.toFixed(1)} of ${dMax.toFixed(1)} km, ${crossN} crossing${crossN === 1 ? '' : 's'}` },
      { key: 'environment', label: 'Environment', weight: Wt.environment, sub: env, pts: env * Wt.environment, note: `${Math.round(co2t / Math.max(0.01, capex / CR)).toLocaleString('en-IN')} tCO₂/yr per ₹ Cr` },
      { key: 'data', label: 'Data quality', weight: Wt.data, sub: data, pts: data * Wt.data, note: i.verified ? 'verified organisation' : 'not yet verified' },
    ];
    const total = Math.round(parts.reduce((a, p) => a + p.pts, 0));
    score = { total, band: total >= d.bands.strong ? 'Strong' : total >= d.bands.possible ? 'Possible' : 'Weak', parts };
  }
  return {
    verdict: reject ? 'reject' : 'pass', rejectReason: reject, gates, flags, alternatives,
    tech: { recoverableKW: rec.kw, floorC: rec.floorC, sentKW, dMax, flow: pipe.flow, dn: pipe.dn, v: pipe.v, U: loss.U, lossKW: loss.kw, lossPctDesign, lossPctMin, lossVerdict, deliveredDesignC: deliveredDesign, deliveredMinC: deliveredMin, needC: need, re: pump.re, f: pump.f, dpBar: pump.dpBar, pumpKW: pump.kw, pumpPct, heatPump: hp, condensateKgH: i.loop.medium === 'steam' ? m8Steam(loss.kw, d).condensateKgH : null },
    energy: { sentMWh, lossMWh, deliveredMWh, pumpMWh, hpMWh },
    kpi,
    econ: { capex, capexItems, opex, avoided, price, revenue, lcoh, cf, payback, npv, irr, buyerSaving, supplierMargin, valueCreated, verdict: econVerdict, carbonValue, owner },
    platform: { successFee, txFee, saas, recurring, year1, gmYear1, gmLater, takePct, takeOk: takePct <= P.maxTakePct },
    score,
  };

  function blank(v: 'incomplete', why: string): LinkResult {
    const z = 0;
    return { verdict: v, rejectReason: why, gates, flags, alternatives, tech: { recoverableKW: rec.kw, floorC: rec.floorC, sentKW, dMax, flow: pipe.flow, dn: pipe.dn, v: pipe.v, U: loss.U, lossKW: loss.kw, lossPctDesign, lossPctMin, lossVerdict, deliveredDesignC: deliveredDesign, deliveredMinC: deliveredMin, needC: need, re: z, f: z, dpBar: z, pumpKW: z, pumpPct: z, heatPump: null, condensateKgH: null },
      energy: { sentMWh: z, lossMWh: z, deliveredMWh: z, pumpMWh: z, hpMWh: z }, kpi: { recoveryPct: z, transportPct: z, leverage: z, utilisationPct: z, co2t: z },
      econ: { capex: z, capexItems: [], opex: z, avoided: z, price: z, revenue: z, lcoh: z, cf: z, payback: Infinity, npv: z, irr: null, buyerSaving: z, supplierMargin: z, valueCreated: z, verdict: 'Not feasible', carbonValue: z, owner: [] },
      platform: { successFee: z, txFee: z, saas: z, recurring: z, year1: z, gmYear1: z, gmLater: z, takePct: z, takeOk: true }, score: null };
  }
}

/** Distance sensitivity: same pair at several route lengths. */
export function sensitivity(i: LinkInput, d: Defaults, kms = [2, 4, 8, 12], s?: Partial<Sliders>) {
  // Economics are computed for every length (the D_max pre-check is a screening limit; the route model decides).
  return kms.map((km) => {
    const r = evaluateLink({ ...i, route: { ...i.route, km, straightKm: km / d.detourFactor } }, d, s);
    const hardReject = r.verdict === 'reject' && !/D_max|Not economic/.test(r.rejectReason ?? '');
    return { km, lossMin: r.tech.lossPctMin, pumpKW: r.tech.pumpKW, capex: r.econ.capex, payback: r.econ.payback, beyondDMax: km > r.tech.dMax,
      verdict: hardReject ? `Rejected — ${r.rejectReason}` : r.econ.verdict, lossFlag: r.tech.lossVerdict };
  });
}

/** The guide's worked example — the prototype's test case. */
export const REFERENCE_LINK: LinkInput = {
  name: 'Reference case (guide worked example, fictional)',
  source: { kind: 'flue_gas', label: 'Reheating-furnace flue gas → PHW loop', tempC: 420, powerKW: 5000, phase: 'gas', sulphurBearing: false, acidDewPointC: null, fuelGas: false, hazardous: false, sourceSideExchanger: true, pressureBarG: null, availabilityPct: 95, returnMaxC: 80, disposalCostPerMWh: 0 },
  loop: { medium: 'phw', supplyC: 130, returnC: 70 },
  demand: { label: 'Process water, 110 °C', tempC: 110, designKW: 5000, minLoadKW: 3000, fuel: 'coal', fuelPrice: 5.6, boilerEff: 0.75, requiredBarG: null },
  route: { km: 4, straightKm: 4 / 1.3, overhead: false, crossings: { river: 0, highway: 1, rail: 0 }, residentialNearHazard: false },
  hours: 7000, avgLoad: 0.8, verified: true, complete: true,
};

// ---------- shared network (cluster mode) ----------
export const CONVERTERS: { from: string; where: 'Supplier fence' | 'Buyer'; skid: string; out: string; eff: number; costPerKW: number }[] = [
  { from: 'Flue / exhaust gas (incl. hazardous)', where: 'Supplier fence', skid: 'Gas-to-water exchanger', out: 'Hot water into the loop', eff: 0.7, costPerKW: 3500 },
  { from: 'Surplus steam, blow-down', where: 'Supplier fence', skid: 'Steam-to-water exchanger', out: 'Hot water into the loop', eff: 0.92, costPerKW: 1800 },
  { from: 'Thermal oil', where: 'Supplier fence', skid: 'Oil-to-water exchanger', out: 'Hot water into the loop', eff: 0.9, costPerKW: 2200 },
  { from: 'Warm cooling water (25–45 °C)', where: 'Supplier fence', skid: 'Heat pump (or low-temperature return line)', out: 'Hot water into the loop', eff: 3.5, costPerKW: 25000 },
  { from: 'Loop water', where: 'Buyer', skid: 'Water-to-water exchanger', out: 'Process hot water, preheat', eff: 0.95, costPerKW: 1500 },
  { from: 'Loop water at ~180 °C', where: 'Buyer', skid: 'Unfired steam generator', out: 'Low-pressure steam', eff: 0.9, costPerKW: 4000 },
  { from: 'Loop water', where: 'Buyer', skid: 'Absorption chiller', out: 'Chilled water (cooling)', eff: 0.7, costPerKW: 9000 },
  { from: 'Loop water', where: 'Buyer', skid: 'Booster heat pump', out: 'Higher temperature for one user', eff: 4, costPerKW: 20000 },
];
/** Pipe capacity (MW) at a ΔT, at a practical 1.5 m/s once the pipe is rounded up to a standard size. */
export const pipeCapacityMW = (dn: number, dT: number, d: Defaults, v = 1.5) => (d.rho * v * (Math.PI / 4) * (ID_MM[dn] / 1000) ** 2 * d.cp * dT) / 1000;
export const pipeCostPerKm = (dn: number, d: Defaults) => (d.capex.baseLakhPerKm + d.capex.dnLakhPerMmKm * dn) * LAKH;
export const trunkDN = (mw: number, dT: number, d: Defaults) => DN.find((x) => pipeCapacityMW(x, dT, d) >= mw) ?? 500;
/** Tank volume (m³) to store E MWh at ΔT. */
export const tankM3 = (mwh: number, dT: number, d: Defaults) => (mwh * 3.6e6) / (d.rho * d.cp * dT);
export const STD_DN = DN;

// ---------- loop selection ----------
const ORDER: LoopMedium[] = ['low_temp', 'hot_water', 'phw', 'steam', 'thermal_oil'];
const LOOP_DT: Record<LoopMedium, number> = { low_temp: 25, hot_water: 30, phw: 60, steam: 0, thermal_oil: 40 };

/** Lowest workable loop medium and temperatures for a buyer's need (guide §10.4). */
export function chooseLoop(needC: number, returnC: number | null | undefined, d: Defaults = DEFAULTS) {
  for (const m of ORDER) {
    const w = d.tempWindows[m];
    if (needC + w.approach + 3 > w.supply[1]) continue;
    const supply = Math.min(w.supply[1], Math.max(w.supply[0], Math.round(needC + w.approach + 8)));
    const ret = m === 'steam' ? Math.min(95, needC - 20) : returnC != null && supply - returnC >= w.minDT ? returnC : supply - LOOP_DT[m];
    return { medium: m, supplyC: supply, returnC: Math.round(ret) };
  }
  return { medium: 'thermal_oil' as LoopMedium, supplyC: Math.round(needC + 26), returnC: Math.round(needC - 20) };
}



// ---------- shared hot-water loop: cluster model (Medium Handling & Shared Pipeline Network) ----------
export type ClusterMedium = 'flue_gas' | 'steam' | 'thermal_oil' | 'cooling_water' | 'hot_water';
export interface ClusterSupplier { id: string; name: string; medium: ClusterMedium; tempC: number; mw: number; pressureBarG?: number | null; kmToBuyer?: number }
export interface ClusterLevel { inC: number; outC: number; buyer: string; use: string }
export interface ClusterInput { name: string; suppliers: ClusterSupplier[]; levels: ClusterLevel[]; trunkKm: number; storageMWh: number; hours: number }

/** Saturation temperature (°C) for a steam pressure (bar g) and saturation pressure (bar a) for a temperature — Antoine fit, 100–250 °C. */
export const satTempC = (barG: number) => 1810.94 / (8.14019 - Math.log10((barG + 1.013) * 750.06)) - 244.485;
export const satBarA = (tC: number) => Math.pow(10, 8.14019 - 1810.94 / (244.485 + tC)) / 750.06;
const IDMM = (dn: number) => ({ 50: 54.5, 65: 70.3, 80: 82.5, 100: 107.1, 125: 132.5, 150: 160.3, 200: 210.1, 250: 263, 300: 312.7, 350: 344.4, 400: 393.8, 500: 495 } as Record<number, number>)[dn] / 1000;

export function clusterModel(c: ClusterInput, d: Defaults) {
  const top = c.levels[0].inC, bottom = c.levels[c.levels.length - 1].outC, dT = top - bottom;
  const skid = d.skidLossPct / 100;
  const sup = c.suppliers.map((s) => {
    const approach = d.approachK[s.medium] ?? 10;
    const source = s.medium === 'steam' && s.pressureBarG != null ? satTempC(s.pressureBarG) : s.tempC;
    const reach = s.medium === 'cooling_water' ? 55 : Math.min(d.loopCeilingC, source - approach);
    const cw = s.medium === 'cooling_water';
    const cop = cw ? d.copFactor * (55 + 273.15) / Math.max(1, 55 - s.tempC) : null;
    const joins = cw ? 'lowest level' : reach >= top - 2 ? 'trunk (top level)' : reach > bottom + 10 ? 'mid level' : 'cannot reach the loop';
    const conv = s.medium === 'flue_gas' ? 'Gas-to-water economiser' : s.medium === 'steam' ? 'Steam-to-water condenser' : s.medium === 'thermal_oil' ? 'Oil-to-water exchanger' : cw ? 'Heat pump to 55 °C' : 'Water-to-water exchanger';
    const keptInPlant = s.medium === 'thermal_oil' && source - approach > d.loopCeilingC ? `${Math.round(d.loopCeilingC)}–${Math.round(source)} °C grade stays in the supplier’s own plant` : null;
    return { ...s, approach, source, reach, cw, cop, elecMW: cw && cop ? s.mw / cop : 0, joins, conv, keptInPlant, intoLoopMW: cw ? s.mw : s.mw * (1 - skid) };
  });
  const hot = sup.filter((s) => !s.cw && s.joins !== 'cannot reach the loop');
  const hotIn = hot.reduce((a, s) => a + s.intoLoopMW, 0);
  const cwIn = sup.filter((s) => s.cw).reduce((a, s) => a + s.mw, 0);
  const flow = (hotIn * 1000) / (d.cp * dT);
  const dReq = Math.sqrt((4 * flow) / (Math.PI * d.rhoHot * d.trunkVelocity));
  const dn = [50, 65, 80, 100, 125, 150, 200, 250, 300, 350, 400, 500].find((x) => IDMM(x) >= dReq) ?? 500;
  const v = flow / d.rhoHot / ((Math.PI * IDMM(dn) ** 2) / 4);
  const loss = m4Loss(dn, c.trunkKm, top, bottom, d.soilC, false, d);
  const pump = m6Pump(flow, IDMM(dn), c.trunkKm, d, d.rhoHot, d.muHot);
  const levels = c.levels.map((l, k) => ({ ...l, mw: (flow * d.cp * (l.inC - l.outC)) / 1000 + (k === c.levels.length - 1 ? cwIn : 0), cwMW: k === c.levels.length - 1 ? cwIn : 0 }));
  const captured = sup.reduce((a, s) => a + s.mw, 0);
  const supSkidLoss = hot.reduce((a, s) => a + s.mw * skid, 0);
  const trunkLoss = loss.kw / 1000;
  const afterTrunk = hotIn - trunkLoss + cwIn;
  const buyerSkidLoss = afterTrunk * skid;
  const delivered = afterTrunk - buyerSkidLoss;
  const elec = sup.reduce((a, s) => a + s.elecMW, 0) + pump.kw / 1000;
  // "before": each medium in its own pipeline
  const before = sup.map((s) => {
    if (s.medium === 'flue_gas' || s.medium === 'hot_water') return { s, mw: s.mw * (1 - d.beforeLoss.hot_water / 100), why: `own hot-water pair line (${d.beforeLoss.hot_water} % loss)` };
    if (s.medium === 'steam') return (s.kmToBuyer ?? 2.5) <= d.steamMaxKm ? { s, mw: s.mw * (1 - d.beforeLoss.steam / 100), why: `own steam line (${d.beforeLoss.steam} % incl. traps)` } : { s, mw: 0, why: 'steam beyond 5 km' };
    if (s.medium === 'thermal_oil') return (s.kmToBuyer ?? 2) <= d.thermalOilMaxKm ? { s, mw: s.mw * 0.95, why: 'own oil line' } : { s, mw: 0, why: `oil cannot travel past ${d.thermalOilMaxKm} km` };
    return { s, mw: 0, why: 'too cool to pipe on its own' };
  });
  const beforeMW = before.reduce((a, b) => a + b.mw, 0);
  return {
    top, bottom, dT, sup, hotIn, cwIn, flow, dn, v, idMM: IDMM(dn) * 1000, loss, trunkLoss, pump, levels,
    ledger: { captured, supSkidLoss, trunkLoss, buyerSkidLoss, delivered, pct: (delivered / captured) * 100 },
    elec, leverage: delivered / Math.max(1e-6, elec),
    before, beforeMW, beforePct: (beforeMW / captured) * 100, beforeSuppliers: before.filter((b) => b.mw > 0).length,
    heatDensity: hotIn / Math.max(0.1, c.trunkKm), densityOk: hotIn / Math.max(0.1, c.trunkKm) >= d.heatDensityMin,
    pressureBarA: satBarA(Math.max(top, d.loopCeilingC)) + d.loopPressureMarginBar, pressureAtTop: satBarA(top) + d.loopPressureMarginBar,
    tankM3: tankM3(c.storageMWh, 60, d), tankM3AtDT: (c.storageMWh * 3.6e6) / (d.rhoHot * d.cp * dT),
  };
}

/** Exception rule: price the shared loop (A) against a dedicated steam line (B) for a high-need buyer. */
export function optionAvsB(o: { buyerMW: number; needBarG: number; supplierBarG: number | null; km: number; trunkShareINR: number; hours: number; avoidedPerMWh: number }, d: Defaults) {
  const r = d.discountPct / 100, f = crf(r, d.lifeYears);
  const needC = satTempC(o.needBarG);
  const loopCan = needC + 10 <= d.loopCeilingC && o.needBarG <= 6;
  const steps: { step: string; ok: boolean; detail: string }[] = [];
  steps.push({ step: '1 · Use top-grade heat in the supplier’s own plant first', ok: true, detail: 'Export only what is left after in-plant uses (air / feed-water preheat).' });
  // Option A: loop → unfired steam generator (3–4 bar g) → MVR booster to the needed pressure
  const kw = o.buyerMW * 1000;
  const capA = kw * d.unfiredSGPerKW + (loopCan ? 0 : kw * d.boosterMVRPerKW) + o.trunkShareINR;
  const elecA = loopCan ? 0 : kw * d.mvrElecShare;
  const eA = kw * o.hours * (1 - 2 * d.skidLossPct / 100) / 1000;
  const opexA = capA * d.omPct / 100 + elecA * o.hours * d.tariff;
  const lcohA = (f * capA + opexA) / eA;
  steps.push({ step: '2 · Shared loop + booster at the buyer', ok: true, detail: loopCan ? `Loop steam generator alone reaches ${o.needBarG} bar g.` : `Loop makes ~3.5 bar g steam; MVR lifts it to ${o.needBarG} bar g (≈ ${Math.round(d.mvrElecShare * 100)} % electricity).` });
  // Option B: dedicated steam line
  const bOk = o.supplierBarG != null && o.supplierBarG >= o.needBarG + 0.5 && o.km <= d.steamMaxKm && d.steamLineLossPct <= d.lossLimits.steam.reject;
  const capB = o.km * (d.steamLinePerKmLakh + d.condensatePerKmLakh) * 1e5 * (1 + d.capex.contingencyPct / 100);
  const eB = kw * o.hours * (1 - d.steamLineLossPct / 100) / 1000;
  const opexB = capB * d.omPct / 100 + capB * 0.01;
  const lcohB = (f * capB + opexB) / eB;
  steps.push({ step: '3 · Dedicated steam line (last resort)', ok: bOk, detail: bOk ? `${o.km} km, ${d.steamLineLossPct} % loss incl. traps (flag band), Boilers Act approval needed.` : o.supplierBarG == null || o.supplierBarG < o.needBarG + 0.5 ? 'No supplier steam at high enough pressure.' : `Beyond the ${d.steamMaxKm} km steam cap.` });
  const pick = bOk && lcohB < lcohA ? 'B' : 'A';
  return { needC, loopCan, steps, A: { capex: capA, lcoh: lcohA, energy: eA }, B: { capex: capB, lcoh: lcohB, energy: eB, ok: bOk }, pick,
    reason: pick === 'B' ? `Dedicated line is cheaper per MWh (₹${Math.round(lcohB)} vs ₹${Math.round(lcohA)}) and passes every steam gate.` : bOk ? `Shared loop is cheaper per MWh (₹${Math.round(lcohA)} vs ₹${Math.round(lcohB)}).` : 'A dedicated line fails its gates, so the shared loop with a booster is used.' };
}

/** The doc's fictional four-supplier, four-level cluster. */
export const REFERENCE_CLUSTER: ClusterInput = {
  name: 'Reference cluster (Medium Handling doc, fictional)',
  suppliers: [
    { id: 'A', name: 'A — steel reheating furnace', medium: 'flue_gas', tempC: 400, mw: 8 },
    { id: 'B', name: 'B — chemical plant', medium: 'steam', tempC: 184, mw: 3, pressureBarG: 10, kmToBuyer: 2.5 },
    { id: 'C', name: 'C — tyre plant', medium: 'thermal_oil', tempC: 260, mw: 2, kmToBuyer: 2 },
    { id: 'D', name: 'D — data centre / compressor house', medium: 'cooling_water', tempC: 35, mw: 1.5 },
  ],
  levels: [
    { inC: 175, outC: 145, buyer: 'Pharmaceutical plant', use: 'Unfired steam generator, 3–4 bar g steam for sterilisers' },
    { inC: 145, outC: 110, buyer: 'Textile processing unit', use: 'Hot-water coils on dryers' },
    { inC: 110, outC: 70, buyer: 'Food park', use: 'Cleaning-in-place and a single-effect absorption chiller for cold storage' },
    { inC: 70, outC: 40, buyer: 'Hospital, hostel campus, greenhouse', use: 'Hot water and space heat; greenhouse heating' },
  ],
  trunkKm: 3, storageMWh: 10, hours: 7000,
};
