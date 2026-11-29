// Build an engineering LinkInput from the app's stored records (supplier stream + buyer demand + route).
import type { AppState } from '../types';
import type { MatchResult } from './matching';
import { planRoutes } from './infrastructure';
import { MEDIUM_LABEL, chooseLoop, evaluateLink, withOverrides, type Defaults, type FuelKey, type LinkInput, type SourceKind } from './engineering';
export { chooseLoop };

export function linkFromMatch(m: MatchResult, s: AppState, d: Defaults = withOverrides(s.engOverrides)): LinkInput {
  const src = m.source, dem = m.demand;
  const kind: SourceKind = src.medium === 'gas' ? 'flue_gas' : src.medium === 'steam' ? 'steam' : /cooling/i.test(src.type) ? 'cooling_water' : 'hot_water';
  const avail = { no: 1, partial: 0.5, full: 0 }[src.reuse];
  const eta = src.medium === 'gas' ? d.etaHX.gas : d.etaHX.liquid;
  const loop = chooseLoop(dem.tempC ?? 90, dem.returnC, d);
  const routes = planRoutes(m);
  const r = routes[0];
  const fuel = dem.fuel as FuelKey;
  const F = d.fuels[fuel];
  const hours = Math.min(src.hoursPerDay ?? 0, dem.hoursPerDay ?? 0) * Math.min(src.daysPerYear ?? 0, dem.daysPerYear ?? 0);
  const hazardous = src.contaminant === 'toxic' || src.contaminant === 'corrosive';
  const complete = src.tempC != null && src.powerKW != null && src.returnMaxC != null && dem.tempC != null && dem.powerKW != null && dem.minLoadKW != null && dem.boilerEff != null && dem.fuelPricePerUnit != null;
  return {
    name: `${m.supplier.name} → ${m.consumer.name}`,
    source: {
      kind, label: src.label, tempC: src.tempC ?? 0, powerKW: (src.powerKW ?? 0) * avail * eta, streamKW: (src.powerKW ?? 0) * avail, phase: src.medium,
      sulphurBearing: !!src.sulphurBearing, acidDewPointC: src.acidDewPointC ?? (src.sulphurBearing ? 140 : null), fuelGas: !!src.fuelGas || src.type === 'Blast furnace exhaust gas',
      hazardous, sourceSideExchanger: !!src.sourceSideExchanger, pressureBarG: loop.medium === 'steam' ? Math.max(src.pressureBarG ?? 0, satBarG(loop.supplyC)) : src.pressureBarG ?? null,
      availabilityPct: src.availabilityPct ?? 90, returnMaxC: src.returnMaxC ?? null, disposalCostPerMWh: src.currentDisposalCostPerMWh ?? 0,
    },
    loop,
    demand: { label: dem.process, tempC: dem.tempC ?? 0, designKW: dem.powerKW ?? 0, minLoadKW: dem.minLoadKW ?? (dem.powerKW ?? 0) * 0.6, fuel, fuelPrice: dem.fuelPricePerUnit ?? F.price, boilerEff: dem.boilerEff ?? F.boilerEff, requiredBarG: null },
    route: { km: r ? r.lengthKm : m.distanceKm * d.detourFactor, straightKm: m.distanceKm, overhead: false, crossings: r ? r.crossings : { river: 0, highway: 0, rail: 0 }, residentialNearHazard: hazardous && ['Residential', 'Hospital', 'Hotel', 'Institutional'].includes(m.consumer.industry) },
    hours, avgLoad: 0.8, verified: m.supplier.verification === 'verified', complete,
  };
}

/** Saturation pressure (bar g) for a steam temperature — simple Antoine fit, adequate for 100–250 °C. */
export function satBarG(tC: number) { const mmHg = Math.pow(10, 8.14019 - 1810.94 / (244.485 + tC)); return Math.max(0, mmHg / 750.06 - 1.013); }

export const evaluateMatch = (m: MatchResult, s: AppState) => { const d = withOverrides(s.engOverrides); const i = linkFromMatch(m, s, d); return { input: i, result: evaluateLink(i, d), d }; };
export { MEDIUM_LABEL };
