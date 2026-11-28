import { useEffect, useMemo, useState } from 'react';
import { LuCalculator, LuFileText, LuRotateCcw, LuTriangleAlert, LuSigma, LuListChecks } from 'react-icons/lu';
import { useApp } from '../lib/store';
import { Badge, Button, Card, DataTag, Field, Notice, PageHeader, Stat, Tabs } from '../components/ui';
import { AreaChart, BarChart, Donut } from '../components/charts';
import { ASSUMPTIONS, DEFAULT_INPUTS, REQUIRED_WORK, computeFeasibility, inputsFromMatch, type FeasibilityInputsExt } from '../lib/feasibility';
import { evaluatePair } from '../lib/matching';
import { FUELS, clamp, fmt, inr } from '../lib/util';
import type { Fuel } from '../types';

type NumKey = Exclude<keyof FeasibilityInputsExt, 'fuel' | 'routeLabel'>;
const FIELDS: { k: NumKey; label: string; unit: string; min: number; max: number; step: number; hint?: string; pct?: boolean; group: string }[] = [
  { k: 'powerKW', label: 'Available thermal power', unit: 'kW', min: 0, max: 30000, step: 100, group: 'Heat' },
  { k: 'usableFraction', label: 'Usable heat fraction', unit: '%', min: 0, max: 1, step: 0.01, pct: true, hint: 'Share of the stream that can practically be recovered', group: 'Heat' },
  { k: 'efficiency', label: 'Heat-transfer efficiency', unit: '%', min: 0.1, max: 1, step: 0.01, pct: true, hint: 'Exchanger effectiveness × pipe losses', group: 'Heat' },
  { k: 'hoursPerYear', label: 'Operating hours', unit: 'h/yr', min: 0, max: 8760, step: 50, group: 'Heat' },
  { k: 'demandCapKW', label: 'Consumer demand cap', unit: 'kW', min: 0, max: 30000, step: 100, hint: '0 = no cap', group: 'Heat' },
  { k: 'altCostPerKWh', label: 'Alternative energy cost', unit: '₹/kWh heat', min: 0, max: 20, step: 0.1, group: 'Economics' },
  { k: 'boilerEfficiency', label: 'Displaced boiler efficiency', unit: '%', min: 0.3, max: 1, step: 0.01, pct: true, group: 'Economics' },
  { k: 'infraCost', label: 'Infrastructure cost (exchangers, controls)', unit: '₹', min: 0, max: 500000000, step: 500000, group: 'Costs' },
  { k: 'pipelineKm', label: 'Pipeline length', unit: 'km', min: 0, max: 40, step: 0.1, group: 'Costs' },
  { k: 'pipelineCostPerKm', label: 'Pipeline cost per km', unit: '₹/km', min: 0, max: 100000000, step: 500000, group: 'Costs' },
  { k: 'maintenancePct', label: 'Maintenance cost', unit: '% capex/yr', min: 0, max: 15, step: 0.5, group: 'Costs' },
  { k: 'opexPerYear', label: 'Other operating expenses', unit: '₹/yr', min: 0, max: 50000000, step: 100000, hint: 'Pumping power, staff, monitoring', group: 'Costs' },
  { k: 'otherCapex', label: 'Crossings, civil & contingency', unit: '₹', min: 0, max: 300000000, step: 500000, hint: 'Filled automatically from Infrastructure Feasibility', group: 'Costs' },
  { k: 'projectLife', label: 'Project life', unit: 'years', min: 5, max: 30, step: 1, group: 'Finance' },
  { k: 'discountPct', label: 'Discount rate', unit: '%/yr', min: 0, max: 20, step: 0.5, group: 'Finance' },
  { k: 'fuelEscPct', label: 'Fuel price escalation', unit: '%/yr', min: -5, max: 15, step: 0.5, group: 'Finance' },
  { k: 'opexEscPct', label: 'Opex escalation', unit: '%/yr', min: 0, max: 15, step: 0.5, group: 'Finance' },
  { k: 'carbonPrice', label: 'Carbon price (optional)', unit: '₹/t CO₂', min: 0, max: 10000, step: 100, hint: 'Internal carbon price or credits; 0 = ignore', group: 'Finance' },
];
const SCEN = {
  conservative: { label: 'Conservative', usable: 0.85, price: 0.9, capex: 1.25 },
  base: { label: 'Base', usable: 1, price: 1, capex: 1 },
  optimistic: { label: 'Optimistic', usable: 1.05, price: 1.1, capex: 0.9 },
} as const;
type Scen = keyof typeof SCEN;

export default function Feasibility() {
  const { state, intent, go } = useApp();
  const [pair, setPair] = useState(intent.feasibility ? `${intent.feasibility.sourceId}|${intent.feasibility.demandId}` : 's-iv-reheat|d-sunrise');
  const [inp, setInp] = useState<FeasibilityInputsExt>(intent.feasibility?.inputs ?? DEFAULT_INPUTS);
  useEffect(() => { if (intent.feasibility) { setInp(intent.feasibility.inputs); setPair(`${intent.feasibility.sourceId}|${intent.feasibility.demandId}`); } }, [intent.feasibility]);

  const pairs = useMemo(() => state.sources.flatMap((s) => state.demands.map((d) => ({ s, d }))).map(({ s, d }) => {
    const a = state.facilities.find((f) => f.id === s.facilityId)!, b = state.facilities.find((f) => f.id === d.facilityId)!;
    return a && b && a.id !== b.id ? evaluatePair(s, d, a, b) : null;
  }).filter((m) => m && m.verdict !== 'rejected' && m.verdict !== 'incomplete').sort((x, y) => y!.score - x!.score), [state]);
  const current = pairs.find((m) => m && `${m.sourceId}|${m.demandId}` === pair) ?? null;
  const [scen, setScen] = useState<Scen>('base');
  const sc = SCEN[scen];
  const eff = { ...inp, usableFraction: clamp(inp.usableFraction * sc.usable, 0, 1), altCostPerKWh: inp.altCostPerKWh * sc.price, infraCost: inp.infraCost * sc.capex, pipelineCostPerKm: inp.pipelineCostPerKm * sc.capex, otherCapex: (inp.otherCapex ?? 0) * sc.capex };
  const r = computeFeasibility(eff);
  const set = (k: keyof FeasibilityInputsExt, v: number | Fuel) => setInp((o) => ({ ...o, [k]: v }));
  const sens = [-0.3, 0, 0.3].map((d) => ({ d, fuel: computeFeasibility({ ...eff, altCostPerKWh: eff.altCostPerKWh * (1 + d) }).paybackYears, pipe: computeFeasibility({ ...eff, pipelineCostPerKm: eff.pipelineCostPerKm * (1 + d) }).paybackYears }));
  const pb = (y: number) => (isFinite(y) ? `${y.toFixed(1)} yr` : 'never');

  return (
    <>
      <PageHeader eyebrow="Analysis" title="Dynamic Financial Calculator" subtitle="CAPEX, OPEX, ROI, payback and carbon savings — recalculated live as you change any assumption."
        actions={<>
          {current && <Button onClick={() => setInp(inputsFromMatch(current))}><LuRotateCcw /> Reset to match defaults</Button>}
          <Button variant="primary" disabled={!current} onClick={() => current && go('reports', { report: { sourceId: current.sourceId, demandId: current.demandId, inputs: inp } })}><LuFileText /> Generate report</Button>
        </>} />
      <Notice tone="amber" icon={<LuTriangleAlert />} className="mb-4"><b>Preliminary estimates — not engineering-certified feasibility results.</b> Actual feasibility requires engineering surveys, heat-exchanger design, material compatibility, safety checks, distance assessment and infrastructure planning.</Notice>

      <Card className="mb-4">
        <Field label="Prefill from a screened match (or edit any input manually)">
          <select className="input" value={pair} onChange={(e) => { setPair(e.target.value); const m = pairs.find((x) => x && `${x.sourceId}|${x.demandId}` === e.target.value); if (m) setInp(inputsFromMatch(m)); }}>
            {!current && <option value={pair}>Custom inputs</option>}
            {pairs.map((m) => m && <option key={m.sourceId + m.demandId} value={`${m.sourceId}|${m.demandId}`}>{m.supplier.name} → {m.consumer.name} · {m.source.type} · {m.score}/100 (sim.)</option>)}
          </select>
        </Field>
      </Card>

      <div className="grid xl:grid-cols-[420px_1fr] gap-4 items-start">
        <Card title="Inputs" subtitle="All values editable" action={<LuCalculator className="text-heat-400" />}>
          {['Heat', 'Economics', 'Costs', 'Finance'].map((g) => (
            <div key={g} className="mb-5 last:mb-0">
              <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold mb-3">{g}</div>
              <div className="space-y-4">
                {g === 'Economics' && (
                  <Field label="Displaced fuel" hint={`CO₂ factor ${FUELS[inp.fuel].kgPerKWh} kg/kWh fuel (typical default)`}>
                    <select className="input" value={inp.fuel} onChange={(e) => { const f = e.target.value as Fuel; set('fuel', f); set('altCostPerKWh', FUELS[f].costPerKWhTh); }}>{Object.entries(FUELS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
                  </Field>
                )}
                {FIELDS.filter((f) => f.group === g).map((f) => {
                  const v = inp[f.k];
                  return (
                    <div key={f.k}>
                      <div className="flex items-center justify-between gap-3 mb-1.5">
                        <label htmlFor={`fi-${f.k}`} className="text-xs text-slate-300">{f.label}</label>
                        <div className="flex items-center gap-1.5">
                          <input id={`fi-${f.k}`} className="input !w-28 !h-7 !py-0 !text-xs text-right tabular" inputMode="decimal" value={f.pct ? Math.round((v ?? 0) * 100) : (v ?? 0)}
                            onChange={(e) => { const n = Number(e.target.value.replace(/,/g, '')); if (!isNaN(n)) set(f.k, f.min < 0 ? n : Math.max(0, f.pct ? n / 100 : n)); }} />
                          <span className="text-[10px] text-slate-500 w-16">{f.unit}</span>
                        </div>
                      </div>
                      <input type="range" min={f.min} max={f.max} step={f.step} value={Math.min(f.max, v ?? 0)} onChange={(e) => set(f.k, Number(e.target.value))} className="w-full accent-amber-500 h-1" aria-label={f.label} />
                      {f.hint && <div className="text-[10px] text-slate-500 mt-0.5">{f.hint}</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </Card>

        <div className="space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            <Tabs value={scen} onChange={setScen} tabs={(Object.keys(SCEN) as Scen[]).map((k) => ({ id: k, label: SCEN[k].label }))} />
            <Badge tone={r.viable === 'promising' ? 'cool' : r.viable === 'marginal' ? 'amber' : 'red'} className="!text-xs !py-1">{r.viable === 'promising' ? 'Promising — worth a detailed study' : r.viable === 'marginal' ? 'Marginal — sensitive to assumptions' : 'Not viable on these assumptions'}</Badge><DataTag kind="estimated" />
            {inp.routeLabel && <Badge tone="violet">Route: {inp.routeLabel}</Badge>}
          </div>
          {scen !== 'base' && <p className="text-[11px] text-slate-400 -mt-2">{sc.label} scenario: usable heat ×{sc.usable}, energy price ×{sc.price}, capital cost ×{sc.capex}.</p>}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Stat label="CAPEX" value={inr(r.capexINR)} hint="exchangers + pipeline + civil" />
            <Stat label="OPEX (year 1)" value={inr(r.annualCostINR)} unit="/yr" hint={`maintenance ${inp.maintenancePct}% + operating`} />
            <Stat label="Net annual savings" value={inr(r.netINR)} unit="/yr" accent={r.netINR > 0 ? 'green' : 'heat'} hint={`${inr(r.savingsINR)} energy${r.carbonValueINR ? ` + ${inr(r.carbonValueINR)} carbon` : ''}`} />
            <Stat label="ROI" value={r.roiPct.toFixed(1)} unit="% / yr" accent="cool" hint="year-1 net ÷ CAPEX" />
            <Stat label="Simple payback" value={isFinite(r.paybackYears) ? r.paybackYears.toFixed(1) : '—'} unit={isFinite(r.paybackYears) ? 'years' : 'never'} hint={`Discounted: ${pb(r.discountedPayback)}`} />
            <Stat label={`NPV (${inp.projectLife} yr @ ${inp.discountPct}%)`} value={inr(r.npv10)} accent={r.npv10 > 0 ? 'green' : 'heat'} hint={`IRR ${r.irrPct != null ? r.irrPct.toFixed(1) + ' %' : '—'}`} />
            <Stat label="Cost of recovered heat" value={isFinite(r.lcoh) ? `₹${r.lcoh.toFixed(2)}` : '—'} unit="/kWh" accent="violet" hint={`vs ₹${eff.altCostPerKWh.toFixed(2)}/kWh today`} />
            <Stat label="Carbon savings" value={fmt(r.co2t)} unit="t CO₂/yr" accent="green" hint={`${fmt(r.usefulMWh)} MWh/yr useful heat`} />
          </div>
          <div className="grid lg:grid-cols-2 gap-4">
            <Card title="Cumulative cash position" subtitle="Nominal vs discounted, with escalation" action={<DataTag kind="estimated" />}>
              <AreaChart data={r.cashflows.map((c) => ({ y: `Y${c.year}`, v: c.cumulative / 1e7, d: c.discountedCum / 1e7, zero: 0 }))} xKey="y" series={[{ key: 'v', label: 'Cumulative (₹ Cr)', color: r.netINR > 0 ? '#22d3ee' : '#f97316' }, { key: 'd', label: 'Discounted (₹ Cr)', color: '#a78bfa' }, { key: 'zero', label: 'Break-even', color: '#475569', dashed: true }]} height={200} format={(v) => v.toFixed(1)} />
            </Card>
            <Card title="Annual cash flows" subtitle="Savings vs operating cost (₹ Cr)" action={<DataTag kind="estimated" />}>
              <BarChart data={r.cashflows.slice(1).filter((_, i, a) => a.length <= 15 || i % 2 === 0).map((c) => ({ y: `Y${c.year}`, s: (c.savings + c.carbon) / 1e7, c: c.cost / 1e7 }))} xKey="y" series={[{ key: 's', label: 'Savings', color: '#34d399' }, { key: 'c', label: 'OPEX', color: '#f97316' }]} height={200} format={(v) => v.toFixed(1)} />
            </Card>
          </div>
          <Card title="CAPEX breakdown" action={<DataTag kind="estimated" />}>
            <Donut data={r.capexBreakdown.filter((c) => c.inr > 0).map((c, i) => ({ label: c.label, value: Math.round(c.inr / 1e5) / 10, color: ['#f59e0b', '#22d3ee', '#a78bfa'][i] }))} center={{ value: inr(r.capexINR).replace('₹', '₹ '), label: 'total CAPEX' }} />
            <p className="text-[11px] text-slate-500 mt-2">Values in ₹ lakh. Use Infrastructure Feasibility to replace pipeline placeholders with a routed estimate.</p>
          </Card>
          <div className="grid md:grid-cols-2 gap-4">
            <Card title="Formulas" action={<LuSigma className="text-slate-400" />}>
              <ul className="space-y-2 text-xs font-mono text-slate-300 leading-relaxed">
                <li>Q<sub>useful</sub> = min(P × f<sub>usable</sub> × η, P<sub>cap</sub>) × h<br /><span className="text-slate-500">= min({fmt(inp.powerKW)} × {inp.usableFraction} × {inp.efficiency}, {fmt(inp.demandCapKW || Infinity)}) × {fmt(inp.hoursPerYear)} = {fmt(r.usefulMWh)} MWh</span></li>
                <li>Savings = Q<sub>useful</sub> × c<sub>alt</sub> = {inr(r.savingsINR)}</li>
                <li>Capex = C<sub>infra</sub> + L × c<sub>pipe</sub> = {inr(r.capexINR)}</li>
                <li>Opex = Capex × m% + C<sub>op</sub> = {inr(r.annualCostINR)}</li>
                <li>Payback = Capex ÷ (Savings + Carbon − Opex) = {pb(r.paybackYears)}</li>
                <li>ROI = Net₁ ÷ Capex = {r.roiPct.toFixed(1)} %</li>
                <li>NPV = Σ Net<sub>y</sub>(1+g)<sup>y−1</sup> ÷ (1+r)<sup>y</sup> − Capex = {inr(r.npv10)}</li>
                <li>CO₂ = Q<sub>useful</sub> ÷ η<sub>boiler</sub> × EF<sub>fuel</sub> = {fmt(r.co2t)} t</li>
              </ul>
            </Card>
            <Card title="Sensitivity — payback">
              <table className="w-full text-xs"><thead><tr className="text-slate-500 text-left"><th className="py-1.5 font-medium">Change</th><th className="font-medium">Energy price</th><th className="font-medium">Pipeline cost</th></tr></thead>
                <tbody>{sens.map((s) => <tr key={s.d} className="border-t border-ink-700/60"><td className="py-2 text-slate-300">{s.d === 0 ? 'Base' : `${s.d > 0 ? '+' : ''}${s.d * 100}%`}</td><td className="text-white tabular">{pb(s.fuel)}</td><td className="text-white tabular">{pb(s.pipe)}</td></tr>)}</tbody></table>
            </Card>
          </div>
          <Card title="Assumptions & what a real study needs" action={<LuListChecks className="text-slate-400" />}>
            <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">{ASSUMPTIONS.map((a) => <li key={a}>{a}</li>)}</ul>
            <div className="flex flex-wrap gap-1.5 mt-4">{REQUIRED_WORK.map((w) => <Badge key={w} tone="slate">{w}</Badge>)}</div>
          </Card>
        </div>
      </div>
    </>
  );
}
