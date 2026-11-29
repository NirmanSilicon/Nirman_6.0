// Infrastructure feasibility: candidate pipeline routes, sizing, installation cost and thermal losses.
// Route geometry uses the FICTIONAL demo region's river, highway and rail lines. All unit costs are
// editable placeholders for a preliminary estimate, not contractor quotations.
import type { HeatDemand, HeatSource } from '../types';
import type { MatchResult } from './matching';
import { ENGINE } from './matching';
import { DEFAULTS, MEDIUM_LABEL, chooseLoop, type LoopMedium } from './engineering';

type Pt = { x: number; y: number };
const fromPx = (pts: [number, number][]): Pt[] => pts.map(([x, y]) => ({ x: x / 10, y: 40 - y / 10 }));
// polylines approximating the schematic map's features (same coordinates as NetworkMap)
export const OBSTACLES: { kind: 'river' | 'highway' | 'rail'; label: string; line: Pt[] }[] = [
  { kind: 'river', label: 'Varuna river', line: fromPx([[-20, 300], [40, 292], [90, 298], [140, 310], [190, 308], [230, 300], [280, 285], [330, 262], [380, 245], [430, 240], [470, 250], [520, 265], [560, 283], [600, 284], [640, 270]]) },
  { kind: 'highway', label: 'State highway', line: fromPx([[0, 160], [200, 200], [400, 120], [600, 140]]) },
  { kind: 'rail', label: 'Freight rail line', line: fromPx([[120, 400], [260, 180], [330, 0]]) },
];

function segX(a: Pt, b: Pt, c: Pt, d: Pt) {
  const o = (p: Pt, q: Pt, r: Pt) => Math.sign((q.y - p.y) * (r.x - q.x) - (q.x - p.x) * (r.y - q.y));
  return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b);
}
export function crossings(raw: Pt[]) {
  const out = { river: 0, highway: 0, rail: 0 };
  // ignore the first/last 300 m: plants often sit right beside a road or rail siding
  const trim = (a: Pt, b: Pt) => { const L = Math.hypot(b.x - a.x, b.y - a.y) || 1, k = Math.min(0.3, L / 3) / L; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; };
  const path = raw.map((p) => ({ ...p }));
  if (path.length >= 2) { path[0] = trim(raw[0], raw[1]); path[path.length - 1] = trim(raw[raw.length - 1], raw[raw.length - 2]); }
  for (let i = 0; i < path.length - 1; i++) for (const ob of OBSTACLES) for (let j = 0; j < ob.line.length - 1; j++) if (segX(path[i], path[i + 1], ob.line[j], ob.line[j + 1])) out[ob.kind]++;
  return out;
}
const len = (p: Pt[]) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q.x - p[i].x, q.y - p[i].y), 0);

export interface CostRates { pipePerKmBase: number; pipePerKmPerDN: number; river: number; highway: number; rail: number; hxPerKW: number; pumpsControls: number; contingencyPct: number }
export const DEFAULT_RATES: CostRates = { pipePerKmBase: 6000000, pipePerKmPerDN: 90000, river: 15000000, highway: 6000000, rail: 8000000, hxPerKW: 12000, pumpsControls: 5000000, contingencyPct: 15 };

export interface RouteOption {
  id: 'direct' | 'corridor' | 'overhead';
  name: string;
  construction: string;
  path: Pt[];
  lengthKm: number;
  crossings: { river: number; highway: number; rail: number };
  dn: number; // nominal pipe diameter, mm
  flowKgS: number;
  supplyC: number; returnC: number;
  lossKW: number; lossPct: number; supplyDropK: number; lossMWhYr: number;
  lossPctMin: number; lossVerdict: 'pass' | 'flag' | 'reject'; medium: LoopMedium; mediumLabel: string;
  capex: { label: string; inr: number }[];
  capexTotal: number;
  pumpingKW: number;
  viable: boolean;
  notes: string[];
}

const DN = [50, 65, 80, 100, 125, 150, 200, 250, 300, 350, 400];

export function planRoutes(m: MatchResult, rates: CostRates = DEFAULT_RATES): RouteOption[] {
  const s: HeatSource = m.source, d: HeatDemand = m.demand;
  const A = { x: m.supplier.x, y: m.supplier.y }, B = { x: m.consumer.x, y: m.consumer.y };
  const designKW = Math.max(100, Math.min(m.deliveredPowerKW ?? s.powerKW ?? 0, d.powerKW ?? Infinity));
  const supplyC = Math.max(60, Math.min((d.tempC ?? 90) + 10, (s.tempC ?? 100) - ENGINE.approachK[s.medium]));
  const dT = d.tempC != null && d.tempC > 180 ? 60 : 40;
  const returnC = supplyC - dT;
  const cp = d.tempC != null && d.tempC > 180 ? 2.3 : 4.19; // thermal oil vs water, kJ/kg·K
  const rho = d.tempC != null && d.tempC > 180 ? 850 : 950;
  const flow = designKW / (cp * dT); // kg/s
  const area = flow / (rho * 2.0); // 2 m/s design velocity
  const dReq = Math.sqrt((4 * area) / Math.PI) * 1000;
  const dn = DN.find((x) => x >= dReq) ?? 400;
  const lAlt = [{ x: A.x, y: B.y }, { x: B.x, y: A.y }].map((c) => [A, c, B]);
  const corridor = lAlt.sort((p, q) => { const cp1 = crossings(p), cp2 = crossings(q); return cp1.river * 3 + cp1.rail + cp1.highway - (cp2.river * 3 + cp2.rail + cp2.highway); })[0];
  const specs = [
    { id: 'direct' as const, name: 'Direct buried', construction: 'Pre-insulated twin pipe, buried, new right-of-way', path: [A, B], civil: 1.0, uMul: 1.0 },
    { id: 'corridor' as const, name: 'Road-corridor buried', construction: 'Pre-insulated pipe along existing road right-of-way', path: corridor, civil: 0.8, uMul: 1.0 },
    { id: 'overhead' as const, name: 'Direct overhead rack', construction: 'Insulated pipe on overhead rack (cheaper civil, more exposure)', path: [A, B], civil: 0.7, uMul: 1.6 },
  ];
  const hours = Math.min(s.hoursPerDay ?? 0, d.hoursPerDay ?? 0) * Math.min(s.daysPerYear ?? 0, d.daysPerYear ?? 0);
  return specs.map((sp) => {
    const L = len(sp.path) * (sp.id === 'direct' || sp.id === 'overhead' ? 1.08 : 1.02); // bends & plot routing
    const cr = crossings(sp.path);
    const U = (0.12 + 0.0006 * dn) * sp.uMul; // W/m·K per pipe
    const lossW = L * 1000 * U * ((supplyC - 25) + (returnC - 25));
    const lossKW = lossW / 1000;
    const supplyLossKW = (L * 1000 * U * (supplyC - 25)) / 1000;
    const supplyDropK = supplyLossKW / (flow * cp);
    const pipe = L * (rates.pipePerKmBase + rates.pipePerKmPerDN * dn) * sp.civil;
    const crossCost = sp.id === 'overhead' ? (cr.river * rates.river * 0.6 + cr.highway * rates.highway * 0.5 + cr.rail * rates.rail * 0.7) : (cr.river * rates.river + cr.highway * rates.highway + cr.rail * rates.rail);
    const hx = designKW * rates.hxPerKW;
    const pumpingKW = (flow / rho) * (L * 1000 * 2 * 150 + 150000) / 0.7 / 1000; // ~150 Pa/m both pipes + 1.5 bar equipment
    const sub = pipe + crossCost + hx + rates.pumpsControls;
    const capex = [
      { label: `Pipeline (${L.toFixed(1)} km, DN${dn})`, inr: pipe },
      { label: `Crossings (${cr.river} river, ${cr.highway} highway, ${cr.rail} rail)`, inr: crossCost },
      { label: `Heat exchangers (${Math.round(designKW)} kW)`, inr: hx },
      { label: 'Pumps, controls & metering', inr: rates.pumpsControls },
      { label: `Contingency (${rates.contingencyPct} %)`, inr: (sub * rates.contingencyPct) / 100 },
    ];
    const notes: string[] = [];
    if (cr.river) notes.push(`${cr.river} river crossing${cr.river > 1 ? 's' : ''}: horizontal directional drilling or pipe bridge, needs water-resources clearance.`);
    if (cr.rail) notes.push('Rail crossing: casing pipe and railway authority approval.');
    if (cr.highway) notes.push('Highway crossing: trenchless bore and road-authority permit.');
    if (sp.id === 'overhead') notes.push('Overhead rack: higher heat loss in monsoon wind and rain; suited to industrial-estate routes.');
    if (sp.id === 'corridor') notes.push('Follows existing road right-of-way: longer, but faster land access.');
    const lossPct = (lossKW / designKW) * 100;
    // per-medium loss limits checked at the buyer's minimum load (replaces the flat 35 % rule)
    const medium = chooseLoop(d.tempC ?? 90, d.returnC).medium;
    const minKW = Math.max(1, d.minLoadKW ?? designKW * 0.6);
    const lossPctMin = (lossKW / Math.min(designKW, minKW)) * 100 + (medium === 'steam' ? DEFAULTS.steamExtraLossPct : 0);
    const lim = DEFAULTS.lossLimits[medium];
    const lossVerdict = lossPctMin > lim.reject ? 'reject' : lossPctMin > lim.good ? 'flag' : 'pass';
    if (lossVerdict === 'reject') notes.unshift(`Heat loss ${lossPctMin.toFixed(0)} % at the buyer’s minimum load is above the ${lim.reject} % limit for ${MEDIUM_LABEL[medium].toLowerCase()} — consider a closer buyer, a larger load or a shared trunk.`);
    else if (lossVerdict === 'flag') notes.unshift(`Heat loss ${lossPctMin.toFixed(0)} % at minimum load is above the ${lim.good} % comfort band for ${MEDIUM_LABEL[medium].toLowerCase()} — passes with a warning.`);
    return {
      id: sp.id, name: sp.name, construction: sp.construction, path: sp.path, lengthKm: L, crossings: cr, dn, flowKgS: flow, supplyC, returnC,
      lossKW, lossPct, viable: lossVerdict !== 'reject', lossPctMin, lossVerdict, medium, mediumLabel: MEDIUM_LABEL[medium], supplyDropK, lossMWhYr: (lossKW * hours) / 1000, capex, capexTotal: capex.reduce((a, c) => a + c.inr, 0), pumpingKW, notes,
    };
  });
}
