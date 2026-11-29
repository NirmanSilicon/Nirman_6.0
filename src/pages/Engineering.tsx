import { useMemo, useState } from 'react';
import { LuCircleCheck, LuCircleX, LuTriangleAlert, LuMinus, LuInfo, LuSettings2, LuChevronDown, LuRotateCcw, LuGauge, LuZap, LuClock, LuLeaf, LuTruck, LuNetwork, LuFlaskConical } from 'react-icons/lu';
import { useApp } from '../lib/store';
import { Badge, Button, Card, DataTag, Field, Notice, PageHeader, Stat } from '../components/ui';
import { evaluatePair, type MatchResult } from '../lib/matching';
import { DEFAULTS, MEDIUM_LABEL, REFERENCE_LINK, evaluateLink, sensitivity, withOverrides, type GateStatus, type LinkResult, type Ownership } from '../lib/engineering';
import { linkFromMatch } from '../lib/engLink';
import { fmt, inr } from '../lib/util';

const REF = '__reference__';
const icon = (s: GateStatus) => (s === 'pass' ? <LuCircleCheck className="text-emerald-400" /> : s === 'flag' ? <LuTriangleAlert className="text-amber-300" /> : s === 'reject' ? <LuCircleX className="text-red-400" /> : s === 'info' ? <LuInfo className="text-cool-300" /> : <LuMinus className="text-slate-600" />);
const PART_COLORS: Record<string, string> = { economics: '#f59e0b', technical: '#22d3ee', reliability: '#a78bfa', route: '#34d399', environment: '#4ade80', data: '#94a3b8' };
const pct = (v: number, d = 1) => `${v.toFixed(d)} %`;
const yrs = (v: number) => (isFinite(v) ? `${v.toFixed(1)} yr` : '—');

/** Six-part score bar (Implementation Guide §9). */
export function ScoreBar({ r, compact }: { r: LinkResult; compact?: boolean }) {
  if (!r.score) return null;
  return (
    <div>
      <div className="flex h-3 rounded-full overflow-hidden bg-ink-700">{r.score.parts.map((p) => <div key={p.key} title={`${p.label}: ${p.pts.toFixed(1)} / ${p.weight}`} style={{ width: `${p.pts}%`, background: PART_COLORS[p.key] }} />)}</div>
      {!compact && <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-1 mt-2">{r.score.parts.map((p) => (
        <div key={p.key} className="text-[11px] flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm shrink-0" style={{ background: PART_COLORS[p.key] }} /><span className="text-slate-300">{p.label}</span><span className="text-slate-500 tabular ml-auto">{p.pts.toFixed(1)}/{p.weight}</span></div>))}</div>}
    </div>
  );
}

export default function Engineering() {
  const { state, intent, update, toast, go } = useApp();
  const d = useMemo(() => withOverrides(state.engOverrides), [state.engOverrides]);
  const pairs = useMemo(() => state.sources.flatMap((s) => state.demands.map((dm) => {
    const a = state.facilities.find((f) => f.id === s.facilityId), b = state.facilities.find((f) => f.id === dm.facilityId);
    return a && b && a.id !== b.id ? evaluatePair(s, dm, a, b) : null;
  })).filter((m): m is MatchResult => !!m && m.verdict !== 'incomplete' && m.distanceKm <= 30), [state]);
  const rows = useMemo(() => pairs.map((m) => { const i = linkFromMatch(m, state, d); return { m, i, r: evaluateLink(i, d) }; })
    .sort((a, b) => (a.r.verdict === b.r.verdict ? (b.r.score?.total ?? 0) - (a.r.score?.total ?? 0) : a.r.verdict === 'pass' ? -1 : 1)), [pairs, state, d]);
  const init = intent.eng && 'sourceId' in intent.eng ? `${intent.eng.sourceId}|${intent.eng.demandId}` : REF;
  const [key, setKey] = useState(init);
  const sel = rows.find((x) => `${x.m.sourceId}|${x.m.demandId}` === key);
  const input = key === REF || !sel ? REFERENCE_LINK : sel.i;
  const [pricePct, setPricePct] = useState(d.heatPricePct);
  const [capexMult, setCapexMult] = useState(1);
  const [hours, setHours] = useState<number | null>(null);
  const [ownership, setOwnership] = useState<Ownership>('supplier');
  const [carbon, setCarbon] = useState(false);
  const h = hours ?? input.hours;
  const r = useMemo(() => evaluateLink(input, d, { pricePct, capexMult, hours: h, ownership, carbon }), [input, d, pricePct, capexMult, h, ownership, carbon]);
  const sens = useMemo(() => sensitivity(input, d, [2, 4, 8, 12], { pricePct, capexMult, hours: h, ownership, carbon }), [input, d, pricePct, capexMult, h, ownership, carbon]);
  const pick = (k: string) => { setKey(k); setHours(null); };
  const passCount = rows.filter((x) => x.r.verdict === 'pass').length;

  return (
    <>
      <PageHeader eyebrow="Analysis" title="Engineering Feasibility" subtitle="Ordered safety → supply → distance → loss → temperature → power → economics gates, efficiency KPIs, heat price, margins and HEATBRIDGE’s revenue for any link."
        actions={<Button onClick={() => go('network')}><LuNetwork /> Shared network mode</Button>} />
      <Notice tone="amber" className="mb-4">Implements the team’s <i>Prototype Implementation Guide</i> and <i>Engineering &amp; Safety Matching Criteria</i>. Limits are rule-of-thumb screening values; capex unit costs and platform fees are <b>placeholders</b> to replace with supplier quotes and pilot pricing. All companies are fictional.</Notice>

      <Card className="mb-4">
        <div className="grid lg:grid-cols-[1fr_auto] gap-3 items-end">
          <Field label="Link to evaluate">
            <select className="input" value={key} onChange={(e) => pick(e.target.value)}>
              <option value={REF}>★ Reference case — guide worked example (5 MW, 4 km, coal buyer)</option>
              {rows.map(({ m, r: x }) => <option key={m.sourceId + m.demandId} value={`${m.sourceId}|${m.demandId}`}>{x.verdict === 'pass' ? '✓' : x.verdict === 'incomplete' ? '…' : '✗'} {m.supplier.name} → {m.consumer.name} · {m.source.type} · {m.distanceKm.toFixed(1)} km{x.score ? ` · ${x.score.total}/100` : ''}</option>)}
            </select>
          </Field>
          <div className="text-xs text-slate-400 lg:pb-2.5">{passCount} of {rows.length} point-to-point links pass every gate · <button className="text-cool-300 hover:underline cursor-pointer" onClick={() => go('network')}>see what a shared trunk changes</button></div>
        </div>
      </Card>

      <div className="grid xl:grid-cols-[1fr_380px] gap-4 mb-4">
        <Card>
          <div className="flex flex-col sm:flex-row gap-5">
            <div className="shrink-0 text-center sm:w-40">
              {r.score ? <>
                <div className={`font-display text-5xl font-semibold ${r.score.band === 'Strong' ? 'text-emerald-300' : r.score.band === 'Possible' ? 'text-amber-300' : 'text-red-300'}`}>{r.score.total}</div>
                <div className="text-xs text-slate-400">/ 100 · {r.score.band}</div>
                <div className="mt-2"><Badge tone={r.econ.verdict === 'Feasible' ? 'green' : r.econ.verdict === 'Marginal' ? 'amber' : 'red'}>{r.econ.verdict}</Badge></div>
              </> : <><div className="font-display text-2xl font-semibold text-red-300">{r.verdict === 'incomplete' ? 'Incomplete data' : 'Rejected'}</div><div className="text-xs text-slate-400 mt-1">{r.rejectReason}</div></>}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-white font-medium">{input.name}</div>
              <div className="text-xs text-slate-400 mt-0.5">{input.source.label} → {input.demand.label} · {MEDIUM_LABEL[input.loop.medium]} {input.loop.supplyC}/{input.loop.returnC} °C · {input.route.km.toFixed(1)} km{input.route.overhead ? ' overhead' : ' buried'}</div>
              {r.score && <div className="mt-3"><ScoreBar r={r} /></div>}
              {r.flags.length > 0 && <div className="flex flex-wrap gap-1.5 mt-3">{r.flags.map((f) => <Badge key={f} tone="amber"><LuTriangleAlert /> {f}</Badge>)}</div>}
              {r.alternatives.length > 0 && <div className="mt-3 rounded-lg border border-cool-400/30 bg-cool-400/[.06] p-3 text-xs text-cyan-50"><div className="font-medium mb-1">Best alternatives</div><ul className="space-y-0.5">{r.alternatives.map((a) => <li key={a}>• {a}</li>)}</ul></div>}
            </div>
          </div>
        </Card>
        <Card title="What-if sliders" subtitle="These three drive most of the uncertainty">
          <div className="space-y-4">
            <label className="block"><div className="flex justify-between text-xs"><span className="text-slate-300">Heat price (% of buyer’s avoided cost)</span><span className="text-white tabular">{pricePct} %</span></div>
              <input type="range" min={40} max={100} value={pricePct} onChange={(e) => setPricePct(Number(e.target.value))} className="w-full accent-amber-500" aria-label="Heat price percent" /></label>
            <label className="block"><div className="flex justify-between text-xs"><span className="text-slate-300">Capex multiplier</span><span className="text-white tabular">×{capexMult.toFixed(2)}</span></div>
              <input type="range" min={0.7} max={1.5} step={0.05} value={capexMult} onChange={(e) => setCapexMult(Number(e.target.value))} className="w-full accent-amber-500" aria-label="Capex multiplier" /></label>
            <label className="block"><div className="flex justify-between text-xs"><span className="text-slate-300">Shared operating hours</span><span className="text-white tabular">{h.toLocaleString('en-IN')} h/yr</span></div>
              <input type="range" min={1000} max={8760} step={100} value={h} onChange={(e) => setHours(Number(e.target.value))} className="w-full accent-amber-500" aria-label="Shared hours" /></label>
            <Field label="Ownership model"><select className="input" value={ownership} onChange={(e) => setOwnership(e.target.value as Ownership)}><option value="supplier">Supplier-owned</option><option value="buyer">Buyer-owned</option><option value="third_party">Third-party (heat-as-a-service)</option></select></Field>
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer"><input type="checkbox" className="accent-amber-500" checked={carbon} onChange={(e) => setCarbon(e.target.checked)} /> Include carbon value (≈ ₹{d.carbonPricePerT}/t — optional, CCTS prices not yet real)</label>
            <div className="rounded-lg bg-ink-900 p-3 text-sm flex justify-between"><span className="text-slate-400">Payback</span><span className="text-white font-medium tabular">{yrs(r.econ.payback)}</span></div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-4">
        <Stat icon={<LuGauge />} label="Recovery efficiency" value={pct(r.kpi.recoveryPct, 0)} hint="heat sent ÷ heat in stream" />
        <Stat icon={<LuTruck />} accent="cool" label="Transport efficiency" value={pct(r.kpi.transportPct)} hint={`${fmt(r.energy.deliveredMWh)} of ${fmt(r.energy.sentMWh)} MWh`} />
        <Stat icon={<LuZap />} accent="violet" label="Electricity leverage" value={fmt(r.kpi.leverage)} hint="kWh heat per kWh electricity" />
        <Stat icon={<LuClock />} accent="cool" label="Utilisation" value={pct(r.kpi.utilisationPct, 0)} hint={`${h.toLocaleString('en-IN')} h ÷ 8,760`} />
        <Stat icon={<LuLeaf />} accent="green" label="CO₂ avoided" value={fmt(r.kpi.co2t)} unit="t/yr" hint="boiler fuel saved − pump power" />
      </div>

      <div className="grid xl:grid-cols-2 gap-4 mb-4">
        <Card title="Screening gates, in order" subtitle="Stops at the first rejection; flags travel with the match">
          <ol className="space-y-1.5">{r.gates.map((g) => (
            <li key={g.n + g.rule} className={`flex gap-2.5 rounded-lg px-2.5 py-2 ${g.status === 'reject' ? 'bg-red-500/[.08]' : g.status === 'flag' ? 'bg-amber-500/[.06]' : ''}`}>
              <span className="mt-0.5 shrink-0">{icon(g.status)}</span>
              <div className="min-w-0"><div className="text-sm text-white"><span className="text-slate-500 text-xs mr-1.5">{g.gate}</span>{g.rule}</div><div className="text-xs text-slate-400">{g.detail}</div></div>
            </li>))}</ol>
        </Card>
        <div className="space-y-4">
          <Card title="Money" action={<DataTag kind="estimated" />}>
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              {[['Capex', inr(r.econ.capex)], ['Payback', yrs(r.econ.payback)], ['IRR', r.econ.irr != null ? `${r.econ.irr.toFixed(0)} %` : '—'], ['NPV', inr(r.econ.npv)],
                ['LCOH', `₹${fmt(r.econ.lcoh)}/MWh`], ['Avoided cost', `₹${fmt(r.econ.avoided)}/MWh`], ['Heat price', `₹${fmt(r.econ.price)}/MWh`], ['Opex', `${inr(r.econ.opex)}/yr`]].map(([k, v]) => (
                <div key={k}><dt className="text-xs text-slate-500">{k}</dt><dd className="text-white tabular">{v}</dd></div>))}
            </dl>
            {r.econ.carbonValue > 0 && <p className="text-xs text-emerald-300 mt-2">Includes optional carbon value {inr(r.econ.carbonValue)}/yr.</p>}
            <details className="mt-3 text-xs"><summary className="cursor-pointer text-slate-400">Capex breakdown</summary><ul className="mt-2 space-y-1">{r.econ.capexItems.map((c) => <li key={c.label} className="flex justify-between gap-3"><span className="text-slate-300">{c.label}</span><span className="text-white tabular">{inr(c.inr)}</span></li>)}</ul></details>
          </Card>
          <Card title="Who earns what" subtitle="Layer 1 — the link’s margin, split by the heat price">
            <table className="w-full text-sm"><tbody>
              {[['Buyer’s avoided cost', r.econ.avoided, null], ['Heat price', r.econ.price, r.econ.revenue], ['Levelised cost of heat', r.econ.lcoh, null],
                ['Supplier / investor margin', r.econ.price - r.econ.lcoh, r.econ.supplierMargin], ['Buyer saving', r.econ.avoided - r.econ.price, r.econ.buyerSaving], ['Total value created', r.econ.avoided - r.econ.lcoh, r.econ.valueCreated]].map(([k, a, b], idx) => (
                <tr key={k as string} className={`border-t border-ink-700/60 ${idx === 5 ? 'font-medium' : ''}`}><td className="py-1.5 text-slate-300">{k}</td><td className="text-right tabular text-white">₹{fmt(a as number)}/MWh</td><td className="text-right tabular text-slate-400 pl-3">{b != null ? `${inr(b as number)}/yr` : ''}</td></tr>))}
            </tbody></table>
            <div className="mt-3 rounded-lg border border-ink-600/70 p-3 text-xs space-y-1">{r.econ.owner.map((o) => <div key={o.label} className="flex justify-between gap-3"><span className="text-slate-400">{o.label}</span><span className="text-white text-right">{o.detail}</span></div>)}</div>
          </Card>
        </div>
      </div>

      <div className="grid xl:grid-cols-2 gap-4 mb-4">
        <Card title="HEATBRIDGE revenue from this link" subtitle="Layer 2 — placeholder prices to test with pilots" action={<DataTag kind="estimated" />}>
          <table className="w-full text-sm"><tbody>
            {[['Success fee', `${d.platform.successPct} % of capex at financial close`, `${inr(r.platform.successFee)} once`], ['Transaction fee', `₹${d.platform.txPerMWh} per MWh billed`, `${inr(r.platform.txFee)}/yr`], ['Monitoring & billing SaaS', `₹${d.platform.saasPerMonth.toLocaleString('en-IN')} per link per month`, `${inr(r.platform.saas)}/yr`]].map(([a, b, c]) => (
              <tr key={a} className="border-t border-ink-700/60"><td className="py-1.5 text-white">{a}</td><td className="text-xs text-slate-400">{b}</td><td className="text-right tabular text-white">{c}</td></tr>))}
          </tbody></table>
          <div className="grid grid-cols-3 gap-3 mt-3 text-sm">
            <div><div className="text-xs text-slate-500">Gross margin, year 1</div><div className="text-white tabular">{pct(r.platform.gmYear1 * 100, 0)}</div></div>
            <div><div className="text-xs text-slate-500">Gross margin, later</div><div className="text-white tabular">{pct(r.platform.gmLater * 100, 0)}</div></div>
            <div><div className="text-xs text-slate-500">Recurring take of value</div><div className={`tabular ${r.platform.takeOk ? 'text-emerald-300' : 'text-red-300'}`}>{isFinite(r.platform.takePct) ? pct(r.platform.takePct) : '—'}</div></div>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">Test: HEATBRIDGE’s recurring take must stay below {d.platform.maxTakePct} % of the value each link creates, so the platform stays worth paying for. Cost to serve: ₹{d.platform.onboardLakh} lakh onboarding + ₹{d.platform.supportLakhPerYr} lakh/yr support.</p>
        </Card>
        <Card title="Engineering numbers" action={<LuFlaskConical className="text-slate-500" />}>
          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
            {[['Recoverable heat (M1)', `${fmt(r.tech.recoverableKW)} kW${r.tech.floorC != null ? ` (floor ${r.tech.floorC} °C)` : ''}`], ['Heat sent', `${fmt(r.tech.sentKW)} kW`], ['D_max (M2)', `${r.tech.dMax.toFixed(1)} km`],
              ['Loop flow (M3)', `${r.tech.flow.toFixed(1)} kg/s`], ['Pipe', `DN${r.tech.dn} · ${r.tech.v.toFixed(2)} m/s`], ['U (M4)', `${r.tech.U.toFixed(3)} W/m·K`],
              ['Heat loss', `${fmt(r.tech.lossKW)} kW`], ['Loss design / min load', `${r.tech.lossPctDesign.toFixed(1)} / ${r.tech.lossPctMin.toFixed(1)} %`], ['Delivered (M5)', `${r.tech.deliveredDesignC.toFixed(1)} / ${r.tech.deliveredMinC.toFixed(1)} °C`],
              ['Re · f (M6)', `${fmt(r.tech.re)} · ${r.tech.f.toFixed(4)}`], ['Δp per pipe', `${r.tech.dpBar.toFixed(1)} bar`], ['Pumping', `${fmt(r.tech.pumpKW)} kW (${r.tech.pumpPct.toFixed(1)} %)`],
              ...(r.tech.heatPump ? [['Heat pump (M7)', `lift ${Math.round(r.tech.heatPump.lift)} K · COP ${r.tech.heatPump.cop.toFixed(1)} · ${fmt(r.tech.heatPump.elKW)} kWe`]] : []),
              ...(r.tech.condensateKgH != null ? [['Condensate (M8)', `${fmt(r.tech.condensateKgH)} kg/h`]] : [])].map(([k, v]) => (
              <div key={k}><dt className="text-xs text-slate-500">{k}</dt><dd className="text-white tabular text-[13px]">{v}</dd></div>))}
          </dl>
          <p className="text-[11px] text-slate-500 mt-3">Need at the buyer: {r.tech.needC} °C (process + approach). Losses checked at minimum load ({fmt(input.demand.minLoadKW)} kW), where they are largest as a share of heat sent.</p>
        </Card>
      </div>

      <Card title="Distance sensitivity" subtitle="Same pair, different route lengths — capex grows with every kilometre while delivered heat barely changes" className="mb-4">
        <div className="overflow-x-auto -mx-1"><table className="w-full text-sm min-w-[560px]">
          <thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-500"><th className="py-2 px-2">Route</th><th className="px-2">Loss at min. load</th><th className="px-2">Pumping</th><th className="px-2">Capex</th><th className="px-2">Payback</th><th className="px-2">Verdict</th></tr></thead>
          <tbody>{sens.map((x) => (
            <tr key={x.km} className="border-t border-ink-700/60"><td className="py-2 px-2 text-white">{x.km} km</td>
              <td className={`px-2 tabular ${x.lossFlag === 'reject' ? 'text-red-300' : x.lossFlag === 'flag' ? 'text-amber-200' : ''}`}>{x.lossMin.toFixed(1)} %</td><td className="px-2 tabular">{fmt(x.pumpKW)} kW</td><td className="px-2 tabular">{inr(x.capex)}</td><td className="px-2 tabular">{yrs(x.payback)}</td>
              <td className="px-2"><Badge tone={x.verdict === 'Feasible' ? 'green' : x.verdict === 'Marginal' ? 'amber' : 'red'}>{x.verdict}</Badge>{x.lossFlag !== 'pass' && <span className="text-[11px] text-amber-200 ml-1.5">loss {x.lossFlag}</span>}{x.beyondDMax && <span className="text-[11px] text-slate-500 ml-1.5">beyond D_max screen</span>}</td></tr>))}</tbody>
        </table></div>
      </Card>

      <DefaultsEditor overrides={state.engOverrides ?? {}} onSave={(o) => { update((s) => ({ ...s, engOverrides: o })); toast('Engineering defaults saved — every result recalculated'); }} />
    </>
  );
}

const EDITABLE: { key: string; label: string; unit: string; group: string }[] = [
  { key: 'lossLimits.phw.good', label: 'PHW loss — pass up to', unit: '%', group: 'Loss limits' }, { key: 'lossLimits.phw.reject', label: 'PHW loss — reject above', unit: '%', group: 'Loss limits' },
  { key: 'lossLimits.hot_water.good', label: 'Hot / low-temp water — pass up to', unit: '%', group: 'Loss limits' }, { key: 'lossLimits.hot_water.reject', label: 'Hot / low-temp water — reject above', unit: '%', group: 'Loss limits' },
  { key: 'lossLimits.steam.good', label: 'Steam & oil — pass up to', unit: '%', group: 'Loss limits' }, { key: 'lossLimits.steam.reject', label: 'Steam & oil — reject above', unit: '%', group: 'Loss limits' },
  { key: 'minRecoverableKW', label: 'Minimum recoverable heat', unit: 'kW', group: 'Gates' }, { key: 'minSharedHours', label: 'Minimum shared hours', unit: 'h/yr', group: 'Gates' },
  { key: 'detourFactor', label: 'Detour factor', unit: '×', group: 'Gates' }, { key: 'dMaxConst', label: 'D_max constant', unit: '', group: 'Gates' }, { key: 'maxLiftK', label: 'Max heat-pump lift', unit: 'K', group: 'Gates' }, { key: 'pumpMaxPct', label: 'Max pumping', unit: '% of heat', group: 'Gates' },
  { key: 'capex.baseLakhPerKm', label: 'Pipe base cost', unit: '₹ lakh/km', group: 'Capex (placeholders)' }, { key: 'capex.dnLakhPerMmKm', label: 'Pipe cost per mm DN', unit: '₹ lakh/km', group: 'Capex (placeholders)' }, { key: 'capex.hxPerKW', label: 'Heat exchangers', unit: '₹/kW', group: 'Capex (placeholders)' }, { key: 'capex.crossingLakh.highway', label: 'Highway crossing', unit: '₹ lakh', group: 'Capex (placeholders)' }, { key: 'capex.contingencyPct', label: 'Contingency', unit: '%', group: 'Capex (placeholders)' },
  { key: 'omPct', label: 'O&M', unit: '% capex/yr', group: 'Economics' }, { key: 'tariff', label: 'Electricity tariff', unit: '₹/kWh', group: 'Economics' }, { key: 'discountPct', label: 'Discount rate', unit: '%', group: 'Economics' }, { key: 'lifeYears', label: 'Project life', unit: 'yr', group: 'Economics' }, { key: 'boilerOMAdder', label: 'Boiler O&M adder', unit: '₹/MWh', group: 'Economics' }, { key: 'heatPricePct', label: 'Default heat price', unit: '% of avoided', group: 'Economics' },
  { key: 'efGrid', label: 'Grid emission factor', unit: 'tCO₂/MWh', group: 'Emissions' }, { key: 'fuels.coal.ef', label: 'Coal emission factor', unit: 'tCO₂/MWh fuel', group: 'Emissions' },
  { key: 'weights.economics', label: 'Score weight — economics', unit: 'pts', group: 'Score weights' }, { key: 'weights.technical', label: 'Score weight — technical', unit: 'pts', group: 'Score weights' }, { key: 'weights.reliability', label: 'Score weight — reliability', unit: 'pts', group: 'Score weights' },
  { key: 'skidLossPct', label: 'Exchanger skid loss', unit: '% per skid', group: 'Shared loop' }, { key: 'loopCeilingC', label: 'Loop temperature ceiling', unit: '°C', group: 'Shared loop' }, { key: 'trunkVelocity', label: 'Trunk design velocity', unit: 'm/s', group: 'Shared loop' }, { key: 'heatDensityMin', label: 'Minimum heat density', unit: 'MW/km', group: 'Shared loop' }, { key: 'returnIncentivePctPerK', label: 'Cold-return bonus / warm-return charge', unit: '% per K', group: 'Shared loop' }, { key: 'dumpCoolerPerKW', label: 'Dump cooler', unit: '₹/kW', group: 'Shared loop' },
  { key: 'platform.successPct', label: 'Success fee', unit: '% capex', group: 'Platform fees (placeholders)' }, { key: 'platform.txPerMWh', label: 'Transaction fee', unit: '₹/MWh', group: 'Platform fees (placeholders)' }, { key: 'platform.saasPerMonth', label: 'SaaS per link', unit: '₹/month', group: 'Platform fees (placeholders)' }, { key: 'platform.maxTakePct', label: 'Max recurring take', unit: '% of value', group: 'Platform fees (placeholders)' },
];
const get = (path: string) => path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], DEFAULTS) as number;

/** Every editable default as a setting (guide §2, build checklist item 2). */
export function DefaultsEditor({ overrides, onSave }: { overrides: Record<string, number>; onSave: (o: Record<string, number>) => void }) {
  const [open, setOpen] = useState(false);
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(EDITABLE.map((e) => [e.key, String(overrides[e.key] ?? get(e.key))])));
  const groups = [...new Set(EDITABLE.map((e) => e.group))];
  const bad = EDITABLE.filter((e) => { const v = Number(vals[e.key]); return vals[e.key].trim() === '' || !isFinite(v) || v < 0; }).map((e) => e.key);
  const save = () => { if (bad.length) return; const o: Record<string, number> = {}; for (const e of EDITABLE) { const v = Number(vals[e.key]); if (v !== get(e.key)) o[e.key] = v; } onSave(o); };
  return (
    <Card>
      <button className="w-full flex items-center justify-between cursor-pointer" onClick={() => setOpen(!open)}><span className="flex items-center gap-2 text-white font-medium"><LuSettings2 className="text-slate-400" /> Editable defaults ({Object.keys(overrides).length} changed)</span><LuChevronDown className={`text-slate-400 transition ${open ? 'rotate-180' : ''}`} /></button>
      {open && <div className="mt-4 space-y-4">
        {groups.map((g) => <div key={g}><div className="text-[11px] uppercase tracking-wide text-slate-500 mb-2">{g}</div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">{EDITABLE.filter((e) => e.group === g).map((e) => (
            <Field key={e.key} label={`${e.label}${e.unit ? ` (${e.unit})` : ''}`} error={bad.includes(e.key) ? 'Enter a number ≥ 0' : undefined}><input className="input" inputMode="decimal" value={vals[e.key]} onChange={(ev) => setVals({ ...vals, [e.key]: ev.target.value })} /></Field>))}</div></div>)}
        <div className="flex gap-2"><Button variant="primary" onClick={save} disabled={bad.length > 0}>Save defaults</Button><Button onClick={() => { setVals(Object.fromEntries(EDITABLE.map((e) => [e.key, String(get(e.key))]))); onSave({}); }}><LuRotateCcw /> Reset to guide values</Button></div>
      </div>}
    </Card>
  );
}
