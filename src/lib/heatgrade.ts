// Heat-grade compatibility: can the available heat satisfy the buyer's process requirement?
// Grades follow the common waste-heat classification (U.S. DOE, 2008): low < 230 °C, medium 230–650 °C, high > 650 °C.
import type { HeatDemand, HeatSource } from '../types';
import { ENGINE, heatPumpCOP } from './matching';

export type Grade = 'low' | 'medium' | 'high';
export const gradeOf = (t: number): Grade => (t > 650 ? 'high' : t >= 230 ? 'medium' : 'low');
export const gradeLabel: Record<Grade, string> = { low: 'Low grade (< 230 °C)', medium: 'Medium grade (230–650 °C)', high: 'High grade (> 650 °C)' };

export interface GradeResult {
  ok: boolean;
  verdict: 'satisfies' | 'heat-pump' | 'cannot';
  headline: string;
  sourceGrade: Grade | null;
  demandGrade: Grade | null;
  ladder: { label: string; tempC: number; kind: 'source' | 'loss' | 'delivered' | 'required' }[];
  marginK: number | null;
  carrier: string;
  usableWindowK: number | null; // how far the source stream can be cooled while still serving the buyer
  notes: string[];
}

export function heatGrade(s: HeatSource, d: HeatDemand, distanceKm: number): GradeResult {
  if (s.tempC == null || d.tempC == null) return { ok: false, verdict: 'cannot', headline: 'Temperature data missing', sourceGrade: null, demandGrade: null, ladder: [], marginK: null, carrier: '—', usableWindowK: null, notes: ['Both source and required temperatures are needed.'] };
  const approach = ENGINE.approachK[s.medium];
  const drop = ENGINE.transportDropKPerKm * distanceKm;
  const afterHx = s.tempC - approach;
  const delivered = afterHx - drop;
  const margin = delivered - d.tempC;
  const carrier = d.tempC > 180 ? 'Thermal-oil loop' : d.tempC > 100 ? 'Pressurised hot-water / steam loop' : 'Hot-water loop';
  // gas streams cannot be cooled below the buyer's return + approach, nor (if corrosive) below ~140 °C acid dew point
  const floor = Math.max(d.tempC - 40 + approach, s.contaminant === 'corrosive' ? 140 : 0);
  const usable = s.tempC - floor;
  const notes: string[] = [];
  if (s.medium === 'gas') notes.push(`Gas-side exchanger needs ≈ ${approach} K approach; an intermediate ${carrier.toLowerCase()} keeps flue gas away from the buyer's process.`);
  if (s.contaminant === 'corrosive') notes.push('Corrosive gas: outlet held above ≈ 140 °C acid dew point, which narrows the usable temperature window.');
  if (usable < 40 && margin >= 0) notes.push('Narrow usable window — only a small share of the stream’s heat can be extracted at this grade.');
  const base = { sourceGrade: gradeOf(s.tempC), demandGrade: gradeOf(d.tempC), marginK: margin, carrier, usableWindowK: usable > 0 ? usable : 0 };
  const ladder: GradeResult['ladder'] = [
    { label: 'Source stream', tempC: s.tempC, kind: 'source' },
    { label: `After exchanger (−${approach} K)`, tempC: afterHx, kind: 'loss' },
    { label: `After ${distanceKm.toFixed(1)} km transport (−${drop.toFixed(0)} K)`, tempC: delivered, kind: 'delivered' },
    { label: 'Buyer requires', tempC: d.tempC, kind: 'required' },
  ];
  if (margin >= 0) return { ...base, ok: true, verdict: 'satisfies', headline: `Satisfies the process: ≈ ${Math.round(delivered)} °C delivered vs ${d.tempC} °C needed (+${Math.round(margin)} K)`, ladder, notes };
  if (-margin <= ENGINE.heatPumpMaxLiftK && s.tempC >= 35 && s.tempC < d.tempC) { const cop = heatPumpCOP(s.tempC, d.tempC); return { ...base, ok: false, verdict: 'heat-pump', headline: `Short by ${Math.round(-margin)} K — feasible with an industrial heat pump (est. COP ≈ ${cop.toFixed(1)})`, ladder, carrier: 'Industrial heat pump + ' + carrier.toLowerCase(), notes: [...notes, `With COP ≈ ${cop.toFixed(1)}, each kWh of electricity upgrades ${(cop - 1).toFixed(1)} kWh of waste heat into ${cop.toFixed(1)} kWh of useful heat. Electricity cost must be included before pursuing.`] }; }
  return { ...base, ok: false, verdict: 'cannot', headline: `Grade mismatch — ≈ ${Math.round(delivered)} °C deliverable cannot meet ${d.tempC} °C`, ladder, notes };
}
