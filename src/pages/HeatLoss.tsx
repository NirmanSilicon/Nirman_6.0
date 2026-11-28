import { useMemo, useState } from 'react';
import { LuThermometerSnowflake, LuThermometer, LuZap, LuIndianRupee, LuRuler, LuRoute, LuCloudRain, LuLightbulb, LuTriangleAlert, LuCircleCheck, LuCircleX } from 'react-icons/lu';
import { useApp } from '../lib/store';
import { Badge, Button, Card, DataTag, Field, Notice, PageHeader, Stat, Tabs } from '../components/ui';
import { AreaChart } from '../components/charts';
import { evaluatePair, ENGINE, type MatchResult } from '../lib/matching';
import { CARRIERS, INSULATION, SYSTEMS, lossCurve, predictLoss, whatIfs, type Carrier, type Insulation, type LossInputs, type PipeSystem } from '../lib/heatloss';
import { FUELS, fmt, inr } from '../lib/util';

const DNS = [50, 65, 80, 100, 125, 150, 200, 250, 300, 350, 400, 500];

function fromMatch(m: MatchResult, system: PipeSystem = 'buried'): LossInputs {
  const s = m.source, d = m.demand;
  const supplyC = Math.max(60, Math.min((d.tempC ?? 90) + 10, (s.tempC ?? 100) - ENGINE.approachK[s.medium]));
  const returnC = supplyC - (d.tempC != null && d.tempC > 180 ? 60 : 40);
  const carrier: Carrier = supplyC > 180 ? 'thermal-oil' : supplyC > 100 ? 'pressurised-water' : 'hot-water';
  const hours = Math.min(s.hoursPerDay ?? 0, d.hoursPerDay ?? 0) * Math.min(s.daysPerYear ?? 0, d.daysPerYear ?? 0);
  return {
    loadKW: Math.round(Math.max(100, Math.min(m.deliveredPowerKW ?? s.powerKW ?? 0, d.powerKW ?? Infinity))), supplyC: Math.round(supplyC), returnC: Math.round(returnC),
    distanceKm: +(m.distanceKm * 1.08).toFixed(1), carrier, system, insulation: 'series1', ambientC: SYSTEMS[system].ambient, monsoon: false, dn: 'auto',
    hoursPerYear: Math.round(hours) || 6000, heatValuePerKWh: FUELS[d.fuel].costPerKWhTh, requiredC: d.tempC,
  };
}

export default function HeatLoss() {
  const { state, intent, go } = useApp();
  const pairs = useMemo(() => state.sources.flatMap((s) => state.demands.map((d) => {
    const a = state.facilities.find((f) => f.id === s.facilityId), b = state.facilities.find((f) => f.id === d.facilityId);
    return a && b && a.id !== b.id ? evaluatePair(s, d, a, b) : null;
  })).filter((m): m is MatchResult => !!m && m.verdict !== 'rejected' && m.verdict !== 'incomplete').sort((x, y) => y.score - x.score), [state]);
  const demoPair = pairs.find((p) => p.sourceId === 's-iv-reheat' && p.demandId === 'd-sunrise') ?? pairs[0];
  const initKey = intent.heatloss ? `${intent.heatloss.sourceId}|${intent.heatloss.demandId}` : demoPair ? `${demoPair.sourceId}|${demoPair.demandId}` : 'custom';
  const [key, setKey] = useState(initKey);
  const initPair = pairs.find((p) => `${p.sourceId}|${p.demandId}` === initKey);
  const [inp, setInp] = useState<LossInputs>(() => initPair ? fromMatch(initPair, intent.heatloss?.system === 'overhead' ? 'overhead' : 'buried')
    : { loadKW: 2000, supplyC: 95, returnC: 55, distanceKm: 5, carrier: 'hot-water', system: 'buried', insulation: 'series1', ambientC: 27, monsoon: false, dn: 'auto', hoursPerYear: 6000, heatValuePerKWh: 4.6, requiredC: null });
  const [raw, setRaw] = useState<Record<string, string>>({});
  const r = useMemo(() => predictLoss(inp), [inp]);
  const curve = useMemo(() => lossCurve(inp, Math.max(25, Math.ceil(inp.distanceKm / 5) * 5)), [inp]);
  const opts = useMemo(() => whatIfs(inp, r), [inp, r]);
  const pair = pairs.find((p) => `${p.sourceId}|${p.demandId}` === key);

  const set = <K extends keyof LossInputs>(k: K, v: LossInputs[K]) => setInp((p) => ({ ...p, [k]: v }));
  const num = (k: 'loadKW' | 'supplyC' | 'returnC' | 'distanceKm' | 'ambientC' | 'hoursPerYear' | 'heatValuePerKWh', label: string, unit: string, min: number, max: number, hint?: string) => {
    const shown = raw[k] ?? String(inp[k]);
    const v = Number(shown); const bad = shown.trim() === '' || isNaN(v) || v < min || v > max;
    return (
      <Field label={`${label} (${unit})`} hint={hint} error={bad ? `Enter ${min}–${fmt(max)}` : undefined}>
        <input className="input" inputMode="decimal" value={shown} onChange={(e) => { setRaw({ ...raw, [k]: e.target.value }); const n = Number(e.target.value); if (e.target.value.trim() !== '' && !isNaN(n) && n >= min && n <= max) set(k, n); }} />
      </Field>
    );
  };
  const pickPair = (k: string) => {
    setKey(k); setRaw({});
    const p = pairs.find((x) => `${x.sourceId}|${x.demandId}` === k);
    if (p) setInp(fromMatch(p, inp.system));
  };
  const setSystem = (sys: PipeSystem) => { setInp((p) => ({ ...p, system: sys, ambientC: SYSTEMS[sys].ambient })); setRaw((x) => { const { ambientC: _a, ...rest } = x; return rest; }); };

  return (
    <>
      <PageHeader eyebrow="Analysis" title="Heat Loss Predictor" subtitle="Predict how much heat is lost on the way from supplier to buyer — by distance, pipe, insulation, temperature and weather."
        actions={pair ? <Button onClick={() => go('infrastructure', { infra: { sourceId: pair.sourceId, demandId: pair.demandId } })}><LuRoute /> Plan the route for this pair</Button> : undefined} />
      <Notice tone="amber" className="mb-4">Screening model: steady-state heat loss from a supply and a return pipe, using typical heat-loss coefficients for pre-insulated pipe. Real losses depend on the pipe maker’s datasheet, soil moisture and installation quality — confirm with a design engineer.</Notice>

      <div className="grid xl:grid-cols-[360px_1fr] gap-4">
        <Card title="Inputs" subtitle="Load a matched pair or enter your own numbers">
          <div className="space-y-3">
            <Field label="Matched pair">
              <select className="input" value={key} onChange={(e) => pickPair(e.target.value)}>
                {pairs.map((p) => <option key={p.sourceId + p.demandId} value={`${p.sourceId}|${p.demandId}`}>{p.supplier.name} → {p.consumer.name} · {p.distanceKm.toFixed(1)} km</option>)}
                <option value="custom">Custom (my own numbers)</option>
              </select>
            </Field>
            {num('distanceKm', 'Pipe route length', 'km', 0.1, 60, 'One way, following the actual route')}
            <input type="range" min={0.5} max={30} step={0.5} value={Math.min(30, inp.distanceKm)} aria-label="Route length slider" className="w-full accent-amber-500"
              onChange={(e) => { set('distanceKm', Number(e.target.value)); setRaw((x) => ({ ...x, distanceKm: e.target.value })); }} />
            {num('loadKW', 'Heat sent into the pipe', 'kW', 50, 100000)}
            <div className="grid grid-cols-2 gap-3">{num('supplyC', 'Supply temp', '°C', 30, 320)}{num('returnC', 'Return temp', '°C', 20, 300)}</div>
            <Field label="Heat carrier"><select className="input" value={inp.carrier} onChange={(e) => set('carrier', e.target.value as Carrier)}>{Object.entries(CARRIERS).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}</select></Field>
            <div><div className="text-xs font-medium text-slate-300 mb-1.5">How the pipe is laid</div>
              <Tabs value={inp.system} onChange={setSystem} tabs={(Object.keys(SYSTEMS) as PipeSystem[]).map((k) => ({ id: k, label: k === 'buried' ? 'Buried' : k === 'overhead' ? 'Overhead' : 'Old pipe' }))} />
              <p className="text-[11px] text-slate-500 mt-1.5">{SYSTEMS[inp.system].note}</p></div>
            <Field label="Insulation"><select className="input" value={inp.insulation} onChange={(e) => set('insulation', e.target.value as Insulation)}>{(Object.keys(INSULATION) as Insulation[]).map((k) => <option key={k} value={k}>{INSULATION[k].label}</option>)}</select></Field>
            <div className="grid grid-cols-2 gap-3">
              {num('ambientC', inp.system === 'buried' ? 'Ground temp' : 'Air temp', '°C', -10, 50)}
              <Field label="Pipe size"><select className="input" value={String(inp.dn)} onChange={(e) => set('dn', e.target.value === 'auto' ? 'auto' : Number(e.target.value))}><option value="auto">Auto (DN{r.dn})</option>{DNS.map((d) => <option key={d} value={d}>DN{d}</option>)}</select></Field>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer"><input type="checkbox" className="accent-amber-500" checked={inp.monsoon} onChange={(e) => set('monsoon', e.target.checked)} /><LuCloudRain className="text-cool-300" /> Monsoon conditions (wet soil / rain)</label>
            <div className="grid grid-cols-2 gap-3">{num('hoursPerYear', 'Operating hours', 'h/yr', 100, 8760)}{num('heatValuePerKWh', 'Heat value', '₹/kWh', 0, 50, 'Buyer’s fuel cost')}</div>
            <Field label="Buyer needs (°C, optional)">
              <input className="input" inputMode="decimal" value={raw.requiredC ?? (inp.requiredC ?? '')} placeholder="e.g. 95" onChange={(e) => { setRaw({ ...raw, requiredC: e.target.value }); const n = Number(e.target.value); set('requiredC', e.target.value.trim() === '' || isNaN(n) ? null : n); }} />
            </Field>
          </div>
        </Card>

        <div className="space-y-4 min-w-0">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Stat icon={<LuThermometerSnowflake />} label="Heat lost" value={fmt(r.totalLossKW)} unit="kW" hint={`${r.lossPct.toFixed(1)} % of the heat sent`} tag={<DataTag kind="estimated" />} />
            <Stat icon={<LuZap />} accent="green" label="Heat delivered" value={fmt(r.deliveredKW)} unit="kW" hint={`of ${fmt(inp.loadKW)} kW sent`} />
            <Stat icon={<LuThermometer />} accent="cool" label="Arrives at" value={r.arrivalC.toFixed(0)} unit="°C" hint={`drops ${r.dropK.toFixed(1)} K from ${inp.supplyC} °C`} />
            <Stat icon={<LuIndianRupee />} accent="violet" label="Heat lost per year" value={fmt(r.lossMWhYr)} unit="MWh" hint={`≈ ${inr(r.lossValueINR)} of fuel`} />
          </div>

          <Card>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={r.tier.tone}>{r.tier.label}</Badge>
              {r.meetsRequirement != null && (r.meetsRequirement
                ? <Badge tone="green"><LuCircleCheck /> Arrives hot enough ({r.arrivalC.toFixed(0)} °C ≥ {inp.requiredC} °C)</Badge>
                : <Badge tone="red"><LuCircleX /> Too cold for the buyer ({r.arrivalC.toFixed(0)} °C &lt; {inp.requiredC} °C)</Badge>)}
              <span className="text-sm text-slate-300 flex items-center gap-1.5"><LuRuler className="text-slate-500" />{r.maxKmFor10 == null ? 'Losses exceed 10 % even over a short distance' : r.maxKmFor10 >= 200 ? 'Stays under 10 % loss at any practical distance' : <>Stays under 10 % loss up to <b className="text-white">{r.maxKmFor10.toFixed(1)} km</b></>}</span>
            </div>
            {r.warnings.length > 0 && <ul className="mt-3 space-y-1 text-xs text-amber-200">{r.warnings.map((w) => <li key={w} className="flex gap-1.5"><LuTriangleAlert className="mt-0.5 shrink-0" />{w}</li>)}</ul>}
          </Card>

          <Card title="Heat loss vs distance" subtitle="Same load and temperatures, different pipe choices" action={<DataTag kind="estimated" />}>
            <AreaChart data={curve} xKey="km" height={230} unit=" %" format={(v) => v.toFixed(0)} series={[
              { key: 'loss', label: `Your choice (${SYSTEMS[inp.system].label.toLowerCase()}, ${INSULATION[inp.insulation].label.split(' (')[0].toLowerCase()})`, color: '#f59e0b' },
              { key: 's3', label: 'With extra-thick insulation', color: '#34d399', dashed: true },
              { key: 'alt', label: inp.system === 'buried' ? 'If laid overhead instead' : 'If buried instead', color: '#a78bfa', dashed: true },
            ]} />
            <div className="flex flex-wrap gap-4 text-xs text-slate-400 mt-1">
              <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-amber-500" /> Your choice</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-emerald-400" /> Extra-thick insulation</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-violet-400" /> {inp.system === 'buried' ? 'Overhead' : 'Buried'}</span>
              <span className="ml-auto">Your route: <b className="text-white">{inp.distanceKm} km</b> → {r.lossPct.toFixed(1)} %</span>
            </div>
          </Card>

          <div className="grid lg:grid-cols-2 gap-4">
            <Card title="Where the heat goes" action={<DataTag kind="estimated" />}>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-xs text-slate-500">Supply pipe loss</dt><dd className="text-white tabular">{fmt(r.supplyLossKW)} kW</dd></div>
                <div><dt className="text-xs text-slate-500">Return pipe loss</dt><dd className="text-white tabular">{fmt(r.returnLossKW)} kW</dd></div>
                <div><dt className="text-xs text-slate-500">Pipe size · flow</dt><dd className="text-white tabular">DN{r.dn} · {r.flowKgS.toFixed(1)} kg/s</dd></div>
                <div><dt className="text-xs text-slate-500">Velocity</dt><dd className="text-white tabular">{r.velocity.toFixed(2)} m/s</dd></div>
                <div><dt className="text-xs text-slate-500">Loss coefficient</dt><dd className="text-white tabular">{r.uWmK.toFixed(3)} W/m·K</dd></div>
                <div><dt className="text-xs text-slate-500">Pumping power</dt><dd className="text-white tabular">{fmt(r.pumpingKW)} kW</dd></div>
              </dl>
              <p className="text-[11px] text-slate-500 mt-3">Water cools exponentially along the pipe: T(x) = T<sub>amb</sub> + (T<sub>in</sub> − T<sub>amb</sub>)·e<sup>−U·x/(ṁ·c<sub>p</sub>)</sup>. Bigger flows lose a smaller share, so large loads can travel further.</p>
            </Card>
            <Card title="How to cut the loss" action={<LuLightbulb className="text-amber-300" />}>
              <ul className="divide-y divide-ink-700/60">{opts.map((o) => {
                const saved = r.lossPct - o.r.lossPct;
                return (
                  <li key={o.label} className="py-2 flex items-center justify-between gap-3 text-sm">
                    <span className="text-slate-300">{o.label}</span>
                    <span className="text-right shrink-0"><span className="text-white tabular">{o.r.lossPct.toFixed(1)} %</span><span className={`block text-[11px] tabular ${saved > 0 ? 'text-emerald-300' : 'text-slate-500'}`}>{saved > 0 ? `−${saved.toFixed(1)} pts${o.r.lossValueINR < r.lossValueINR ? ` · saves ${inr(r.lossValueINR - o.r.lossValueINR)}/yr` : ''}` : 'no gain'}</span></span>
                  </li>);
              })}</ul>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
