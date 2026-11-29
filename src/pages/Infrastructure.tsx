import { useMemo, useState } from 'react';
import { LuRoute, LuCalculator, LuWaves, LuTrainFront, LuCar, LuFlame, LuSettings2, LuChevronDown, LuCircleCheck, LuTriangleAlert } from 'react-icons/lu';
import { useApp } from '../lib/store';
import { Badge, Button, Card, DataTag, Field, Notice, PageHeader } from '../components/ui';
import { NetworkMap } from '../components/NetworkMap';
import { BarChart } from '../components/charts';
import { HeatGradeCard } from '../components/FeatureCards';
import { evaluatePair, ENGINE } from '../lib/matching';
import { DEFAULT_RATES, planRoutes, type CostRates, type RouteOption } from '../lib/infrastructure';
import { inputsFromMatch } from '../lib/feasibility';
import { fmt, inr } from '../lib/util';

const ROUTE_COLORS: Record<RouteOption['id'], string> = { direct: '#fbbf24', corridor: '#22d3ee', overhead: '#a78bfa' };
const ELEC_INR_PER_KWH = 8;

export default function Infrastructure() {
  const { state, intent, go, toast } = useApp();
  const pairs = useMemo(() => state.sources.flatMap((s) => state.demands.map((d) => {
    const a = state.facilities.find((f) => f.id === s.facilityId), b = state.facilities.find((f) => f.id === d.facilityId);
    return a && b && a.id !== b.id ? evaluatePair(s, d, a, b) : null;
  })).filter((m): m is NonNullable<typeof m> => !!m && m.verdict !== 'rejected' && m.verdict !== 'incomplete').sort((x, y) => y.score - x.score), [state]);
  const [key, setKey] = useState(intent.infra ? `${intent.infra.sourceId}|${intent.infra.demandId}` : 's-iv-reheat|d-sunrise');
  const [rates, setRates] = useState<CostRates>(DEFAULT_RATES);
  const [sel, setSel] = useState<RouteOption['id']>('direct');
  const [ratesOpen, setRatesOpen] = useState(false);
  const m = pairs.find((p) => `${p.sourceId}|${p.demandId}` === key) ?? pairs[0];
  const routes = useMemo(() => (m ? planRoutes(m, rates) : []), [m, rates]);
  const r = routes.find((x) => x.id === sel) ?? routes[0];
  if (!m || !r) return <><PageHeader title="Infrastructure Feasibility" /><Notice>No viable pairs to plan yet. Run Smart Matching first.</Notice></>;
  const hours = Math.min(m.source.hoursPerDay ?? 0, m.demand.hoursPerDay ?? 0) * Math.min(m.source.daysPerYear ?? 0, m.demand.daysPerYear ?? 0);

  const toCalculator = () => {
    const base = inputsFromMatch(m);
    const pipe = r.capex[0].inr, hx = r.capex[2].inr + r.capex[3].inr, other = r.capex[1].inr + r.capex[4].inr;
    const inputs = { ...base, pipelineKm: +r.lengthKm.toFixed(1), pipelineCostPerKm: Math.round(pipe / r.lengthKm), infraCost: Math.round(hx), otherCapex: Math.round(other),
      efficiency: +(ENGINE.exchangerEff[m.source.medium] * Math.max(0, 1 - r.lossPct / 100)).toFixed(2), opexPerYear: Math.round(base.opexPerYear + r.pumpingKW * hours * ELEC_INR_PER_KWH), routeLabel: r.name };
    toast(`Route “${r.name}” applied to the financial calculator`);
    go('feasibility', { feasibility: { inputs, sourceId: m.sourceId, demandId: m.demandId } });
  };
  const rate = (k: keyof CostRates, label: string, unit: string) => (
    <Field key={k} label={`${label} (${unit})`}><input className="input" inputMode="decimal" value={rates[k]} onChange={(e) => { const v = Number(e.target.value.replace(/,/g, '')); if (!isNaN(v) && v >= 0) setRates({ ...rates, [k]: v }); }} /></Field>
  );

  return (
    <>
      <PageHeader eyebrow="Analysis" title="Infrastructure Feasibility" subtitle="Estimate the pipeline route, installation cost and thermal losses for a matched pair."
        actions={<div className="flex flex-wrap gap-2"><Button onClick={() => go('heatloss', { heatloss: { sourceId: m.sourceId, demandId: m.demandId, system: r.id === 'overhead' ? 'overhead' : 'buried' } })}><LuFlame /> Predict heat loss</Button><Button onClick={() => go('engineering', { eng: { sourceId: m.sourceId, demandId: m.demandId } })}>Engineering screen &amp; profit</Button><Button variant="primary" onClick={toCalculator}><LuCalculator /> Use route in financial calculator</Button></div>} />
      <Notice tone="amber" className="mb-4">Preliminary route screening on a <b>fictional schematic region</b>. Unit costs are editable placeholders, not quotations; a real route needs a land survey, utility search and permits.</Notice>
      <Card className="mb-4">
        <Field label="Matched pair">
          <select className="input" value={`${m.sourceId}|${m.demandId}`} onChange={(e) => setKey(e.target.value)}>
            {pairs.map((p) => <option key={p.sourceId + p.demandId} value={`${p.sourceId}|${p.demandId}`}>{p.supplier.name} → {p.consumer.name} · {p.source.type} · {p.distanceKm.toFixed(1)} km · {p.score}/100 (sim.)</option>)}
          </select>
        </Field>
      </Card>
      <div className="grid xl:grid-cols-[1fr_400px] gap-4">
        <Card title="Candidate routes" subtitle="Solid = selected route · crossings detected against river, highway and rail" action={<DataTag kind="estimated" />}>
          <NetworkMap key={key} height={430} facilities={state.facilities.filter((f) => f.id === m.supplier.id || f.id === m.consumer.id)} sources={state.sources} demands={state.demands} hotspots={[]} clusters={[]} matches={[]}
            focus={{ x: (m.supplier.x + m.consumer.x) / 2, y: (m.supplier.y + m.consumer.y) / 2 }} focusSpanKm={Math.max(16, Math.max(Math.abs(m.supplier.x - m.consumer.x) * 1.6, Math.abs(m.supplier.y - m.consumer.y) * 2.4) + 6)}
            routes={routes.map((x) => ({ id: x.id, points: x.path, color: ROUTE_COLORS[x.id], selected: x.id === r.id, label: x.id === r.id ? x.name : undefined }))}
            layers={{ suppliers: true, consumers: true, matches: false, clusters: false, hotspots: false, unverified: true }} />
        </Card>
        <div className="space-y-3">
          {routes.map((x) => (
            <button key={x.id} onClick={() => setSel(x.id)} className={`w-full text-left panel p-4 cursor-pointer transition ${x.id === r.id ? '!border-heat-500/60' : 'hover:!border-ink-500'}`}>
              <div className="flex items-center justify-between gap-2"><span className="flex items-center gap-2 text-white font-medium"><i className="w-3 h-3 rounded-full" style={{ background: ROUTE_COLORS[x.id] }} />{x.name}</span>{x.lossVerdict === 'pass' ? <Badge tone="green"><LuCircleCheck /> Loss OK</Badge> : x.lossVerdict === 'flag' ? <Badge tone="amber"><LuTriangleAlert /> Loss flagged</Badge> : <Badge tone="red"><LuTriangleAlert /> Loss too high</Badge>}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">{x.construction}</div>
              <div className="grid grid-cols-4 gap-2 mt-3 text-xs">
                <div><div className="text-slate-500">Length</div><div className="text-white tabular">{x.lengthKm.toFixed(1)} km</div></div>
                <div><div className="text-slate-500">Capex</div><div className="text-white tabular">{inr(x.capexTotal)}</div></div>
                <div><div className="text-slate-500">Heat loss (min load)</div><div className={`tabular ${x.lossVerdict === 'reject' ? 'text-red-300' : x.lossVerdict === 'flag' ? 'text-amber-200' : 'text-white'}`}>{x.lossPct.toFixed(0)} % ({x.lossPctMin.toFixed(0)} %)</div></div>
                <div><div className="text-slate-500">Crossings</div><div className="text-white tabular">{x.crossings.river + x.crossings.highway + x.crossings.rail}</div></div>
              </div>
            </button>
          ))}
        </div>
      </div>
      <div className="grid lg:grid-cols-3 gap-4 mt-4">
        <Card title={`Installation cost — ${r.name}`} subtitle={`Total ${inr(r.capexTotal)}`} action={<DataTag kind="estimated" />}>
          <BarChart horizontal data={r.capex.map((c) => ({ k: c.label.split(' (')[0], v: c.inr / 1e7 }))} xKey="k" series={[{ key: 'v', label: '₹ Cr', color: '#f59e0b' }]} format={(v) => `₹${v.toFixed(2)} Cr`} />
          <ul className="mt-3 space-y-1 text-[11px] text-slate-400">{r.capex.map((c) => <li key={c.label} className="flex justify-between gap-3"><span>{c.label}</span><span className="text-slate-300 tabular">{inr(c.inr)}</span></li>)}</ul>
        </Card>
        <Card title="Thermal losses" action={<DataTag kind="estimated" />}>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-xs text-slate-500">Pipe size</dt><dd className="text-white">DN{r.dn} · {r.flowKgS.toFixed(1)} kg/s</dd></div>
            <div><dt className="text-xs text-slate-500">Loop temperatures</dt><dd className="text-white">{Math.round(r.supplyC)} / {Math.round(r.returnC)} °C</dd></div>
            <div><dt className="text-xs text-slate-500">Heat lost in transit</dt><dd className={r.lossVerdict === 'reject' ? 'text-red-300' : r.lossVerdict === 'flag' ? 'text-amber-200' : 'text-white'}>{fmt(r.lossKW)} kW ({r.lossPct.toFixed(1)} % design · {r.lossPctMin.toFixed(1)} % at min load, {r.mediumLabel.toLowerCase()} band)</dd></div>
            <div><dt className="text-xs text-slate-500">Supply temp. drop</dt><dd className="text-white">{r.supplyDropK.toFixed(1)} K</dd></div>
            <div><dt className="text-xs text-slate-500">Annual energy lost</dt><dd className="text-white">{fmt(r.lossMWhYr)} MWh/yr</dd></div>
            <div><dt className="text-xs text-slate-500">Pumping power</dt><dd className="text-white">{fmt(r.pumpingKW)} kW</dd></div>
          </dl>
          <div className="flex flex-wrap gap-1.5 mt-4">
            <Badge tone="cool"><LuWaves /> {r.crossings.river} river</Badge><Badge tone="amber"><LuCar /> {r.crossings.highway} highway</Badge><Badge tone="violet"><LuTrainFront /> {r.crossings.rail} rail</Badge>
          </div>
          {r.notes.length > 0 && <ul className="mt-3 space-y-1 text-[11px] text-slate-300">{r.notes.map((n) => <li key={n}>• {n}</li>)}</ul>}
          <p className="text-[10px] text-slate-500 mt-3">Loss model: pre-insulated pipe, U ≈ {(0.12 + 0.0006 * r.dn).toFixed(2)} W/m·K per pipe{r.id === 'overhead' ? ' × 1.6 for exposure' : ''}, 25 °C ambient, 2 m/s design velocity.</p>
        </Card>
        <HeatGradeCard source={m.source} demand={m.demand} distanceKm={r.lengthKm} />
      </div>
      <div className="panel mt-4">
        <button onClick={() => setRatesOpen(!ratesOpen)} className="w-full flex items-center justify-between p-4 text-sm text-white cursor-pointer"><span className="flex items-center gap-2"><LuSettings2 /> Edit unit cost assumptions</span><LuChevronDown className={ratesOpen ? 'rotate-180' : ''} /></button>
        {ratesOpen && <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 px-4 pb-4">
          {rate('pipePerKmBase', 'Pipe base cost', '₹/km')}{rate('pipePerKmPerDN', 'Pipe cost per mm DN', '₹/km')}{rate('river', 'River crossing', '₹ each')}{rate('highway', 'Highway crossing', '₹ each')}
          {rate('rail', 'Rail crossing', '₹ each')}{rate('hxPerKW', 'Heat exchangers', '₹/kW')}{rate('pumpsControls', 'Pumps & controls', '₹')}{rate('contingencyPct', 'Contingency', '%')}
          <div className="sm:col-span-2 lg:col-span-4 flex justify-end"><Button size="sm" onClick={() => setRates(DEFAULT_RATES)}><LuFlame /> Reset defaults</Button></div>
        </div>}
      </div>
      <div className="flex justify-end mt-4"><Button variant="primary" onClick={toCalculator}><LuRoute /> Apply “{r.name}” to the financial calculator</Button></div>
    </>
  );
}
