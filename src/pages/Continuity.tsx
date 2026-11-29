import { useMemo, useState } from 'react';
import { LuLifeBuoy, LuTriangleAlert, LuGauge, LuClock, LuSplit, LuCircleCheck, LuCircle, LuArrowRight } from 'react-icons/lu';
import { useApp } from '../lib/store';
import { Badge, Bar, Button, Card, DataTag, Field, Notice, PageHeader, Stat } from '../components/ui';
import { evaluatePair, type MatchResult } from '../lib/matching';
import { continuityRisk, levelLabel, levelTone, type Continuity as C } from '../lib/continuity';
import { fmt } from '../lib/util';

const HEAT = ['#14532d', '#3f6212', '#78350f', '#9a3412', '#991b1b']; // by likelihood band + impact band
const BAND = ['Low', 'Medium', 'High'];

export default function Continuity({ embedded = false, onShowShutdowns }: { embedded?: boolean; onShowShutdowns?: (sourceId: string) => void } = {}) {
  const { state, intent, go } = useApp();
  const rows = useMemo(() => state.sources.flatMap((s) => state.demands.map((d) => {
    const a = state.facilities.find((f) => f.id === s.facilityId), b = state.facilities.find((f) => f.id === d.facilityId);
    return a && b && a.id !== b.id ? evaluatePair(s, d, a, b) : null;
  })).filter((m): m is MatchResult => !!m && m.verdict !== 'rejected' && m.verdict !== 'incomplete')
    .map((m) => ({ m, c: continuityRisk(m, state) })).sort((x, y) => y.c.score - x.c.score), [state]);
  const first = intent.continuity ? `${intent.continuity.sourceId}|${intent.continuity.demandId}` : rows.find((r) => r.m.sourceId === 's-iv-reheat' && r.m.demandId === 'd-sunrise') ? 's-iv-reheat|d-sunrise' : rows[0] ? `${rows[0].m.sourceId}|${rows[0].m.demandId}` : '';
  const [key, setKey] = useState(first);
  const sel = rows.find((r) => `${r.m.sourceId}|${r.m.demandId}` === key) ?? rows[0];
  if (!sel) return <><PageHeader title="Supply Continuity Risk" /><Notice>No matched pairs yet.</Notice></>;
  const { m, c } = sel;
  const counts = (['critical', 'high', 'medium', 'low'] as const).map((l) => rows.filter((r) => r.c.level === l).length);
  const grid: { m: MatchResult; c: C }[][][] = [0, 1, 2].map(() => [0, 1, 2].map(() => []));
  rows.forEach((r) => grid[r.c.lBand][r.c.iBand].push(r));

  return (
    <>
      {(() => { const btn = <Button onClick={() => (onShowShutdowns ? onShowShutdowns(m.sourceId) : go('shutdowns', { shutdownSourceId: m.sourceId }))}><LuClock /> {m.supplier.name.split(' ')[0]} shutdown history</Button>;
        return embedded ? <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4"><p className="text-sm text-slate-400">Risk = likelihood of interruptions × how badly they hurt the buyer, for every supplier → buyer link.</p>{btn}</div>
          : <PageHeader eyebrow="Analysis" title="Supply Continuity Risk" subtitle="Will the heat keep coming? Likelihood of interruptions × how badly they hurt the buyer — with a plan to cut the risk." actions={btn} />; })()}
      <Notice tone="violet" className="mb-4">Combines unplanned shutdowns, planned maintenance, overdue tasks, whether the supplier runs during the buyer’s hours, output stability, seasonality, pollution-board compliance and supplier trust (likelihood) with how critical the heat is, how much of it this supplier provides and whether alternatives exist (impact). <b>Screening estimate on simulated demo data.</b></Notice>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Stat icon={<LuTriangleAlert />} label="Critical / high-risk links" value={counts[0] + counts[1]} hint={`${counts[0]} critical · ${counts[1]} high`} tag={<DataTag kind="estimated" />} />
        <Stat icon={<LuGauge />} accent="cool" label="Expected availability" value={c.expectedAvailPct.toFixed(1)} unit="%" hint="selected pair, of the buyer’s hours" />
        <Stat icon={<LuClock />} accent="violet" label="Buyer self-supplies" value={fmt(c.selfSupplyHours)} unit="h/yr" hint="from its own back-up heater" />
        <Stat icon={<LuSplit />} accent="green" label="Alternative suppliers" value={c.alternatives.length} hint={c.alternatives[0] ? `best: ${c.alternatives[0].supplier.name.split(' ')[0]} · ${c.alternatives[0].score}/100` : 'single source'} />
      </div>

      <div className="grid xl:grid-cols-[1fr_400px] gap-4 mb-4">
        <Card className="min-w-0" title="All matched links" subtitle="Highest continuity risk first · a high match score does not mean a safe supply">
          <div className="overflow-x-auto -mx-1"><table className="w-full text-sm min-w-[620px]">
            <thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-500"><th className="py-2 px-2">Supplier → buyer</th><th className="px-2">Match</th><th className="px-2">Availability</th><th className="px-2">Risk</th><th className="px-2">After plan</th></tr></thead>
            <tbody>{rows.map(({ m: x, c: k }) => {
              const id = `${x.sourceId}|${x.demandId}`;
              return (
                <tr key={id} onClick={() => setKey(id)} className={`border-t border-ink-700/60 cursor-pointer hover:bg-ink-800/60 ${id === `${m.sourceId}|${m.demandId}` ? 'bg-ink-800/80' : ''}`}>
                  <td className="py-2 px-2"><div className="text-white">{x.supplier.name} → {x.consumer.name}</div><div className="text-[11px] text-slate-500 truncate max-w-[300px]">{x.source.label}</div></td>
                  <td className="px-2 tabular">{x.score}</td>
                  <td className="px-2 tabular">{k.expectedAvailPct.toFixed(0)} %</td>
                  <td className="px-2"><Badge tone={levelTone[k.level]}>{levelLabel[k.level]}</Badge></td>
                  <td className="px-2"><Badge tone={levelTone[k.after.level]}>{levelLabel[k.after.level]}</Badge></td>
                </tr>);
            })}</tbody>
          </table></div>
        </Card>

        <Card title="Risk matrix" subtitle="Each dot is a supplier → buyer link · click to select">
          <div className="flex gap-2">
            <div className="flex flex-col justify-between text-[10px] text-slate-500 py-1 [writing-mode:vertical-rl] rotate-180 text-center">Likelihood →</div>
            <div className="flex-1">
              <div className="grid grid-cols-3 gap-1">{[2, 1, 0].map((l) => [0, 1, 2].map((i) => (
                <div key={`${l}${i}`} className="aspect-square rounded-md p-1.5 flex flex-wrap content-start gap-1" style={{ background: HEAT[l + i] }}>
                  {grid[l][i].map(({ m: x, c: k }) => { const id = `${x.sourceId}|${x.demandId}`; const on = id === `${m.sourceId}|${m.demandId}`;
                    return <button key={id} onClick={() => setKey(id)} title={`${x.supplier.name} → ${x.consumer.name} · ${levelLabel[k.level]}`} aria-label={`${x.supplier.name} to ${x.consumer.name}`}
                      className={`w-3.5 h-3.5 rounded-full cursor-pointer border ${on ? 'bg-white border-white scale-125' : 'bg-white/60 border-white/30 hover:bg-white'}`} />; })}
                </div>)))}</div>
              <div className="grid grid-cols-3 text-[10px] text-slate-500 text-center mt-1">{BAND.map((b) => <span key={b}>{b}</span>)}</div>
              <div className="text-[10px] text-slate-500 text-center">Impact →</div>
            </div>
          </div>
          <div className="text-xs text-slate-400 mt-3">Selected: <span className="text-white">{m.supplier.name} → {m.consumer.name}</span> · likelihood {BAND[c.lBand].toLowerCase()}, impact {BAND[c.iBand].toLowerCase()}</div>
        </Card>
      </div>

      <Card className="mb-4">
        <Field label="Supplier → buyer link">
          <select className="input" value={`${m.sourceId}|${m.demandId}`} onChange={(e) => setKey(e.target.value)}>
            {rows.map(({ m: x, c: k }) => <option key={x.sourceId + x.demandId} value={`${x.sourceId}|${x.demandId}`}>{x.supplier.name} → {x.consumer.name} · {x.source.type} · {levelLabel[k.level]} risk</option>)}
          </select>
        </Field>
        <div className="flex flex-wrap items-center gap-3 mt-4">
          <div className="flex items-center gap-2"><span className="text-xs text-slate-400">Today</span><Badge tone={levelTone[c.level]}>{levelLabel[c.level]} risk</Badge><span className="text-xs text-slate-500 tabular">{c.expectedAvailPct.toFixed(1)} % available</span></div>
          <LuArrowRight className="text-slate-500" />
          <div className="flex items-center gap-2"><span className="text-xs text-slate-400">With the plan below</span><Badge tone={levelTone[c.after.level]}>{levelLabel[c.after.level]} risk</Badge><span className="text-xs text-slate-500 tabular">{c.after.expectedAvailPct.toFixed(1)} % available</span></div>
        </div>
      </Card>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card title="What could stop the heat" subtitle={`Likelihood ${(c.likelihood * 100).toFixed(0)} / 100`} action={<DataTag kind="estimated" />}>
          <div className="space-y-2.5">{c.drivers.slice().sort((a, b) => b.risk * b.weight - a.risk * a.weight).map((d) => (
            <div key={d.key}><div className="flex justify-between text-xs"><span className="text-slate-300">{d.label}</span><span className="text-slate-500 tabular">{Math.round(d.risk * 100)}</span></div><Bar value={d.risk} max={1} tone={d.risk > 0.5 ? 'red' : d.risk > 0.25 ? 'heat' : 'cool'} /><div className="text-[10px] text-slate-500">{d.note}</div></div>))}</div>
        </Card>
        <Card title="How badly it would hurt" subtitle={`Impact ${(c.impact * 100).toFixed(0)} / 100`} action={<DataTag kind="estimated" />}>
          <div className="space-y-2.5">{c.impactParts.map((d) => (
            <div key={d.key}><div className="flex justify-between text-xs"><span className="text-slate-300">{d.label}</span><span className="text-slate-500 tabular">{Math.round(d.risk * 100)}</span></div><Bar value={d.risk} max={1} tone={d.risk > 0.6 ? 'red' : d.risk > 0.35 ? 'heat' : 'cool'} /><div className="text-[10px] text-slate-500">{d.note}</div></div>))}</div>
          <p className="text-[11px] text-slate-400 mt-3">{m.demand.currentMethod ? `Back-up exists (${m.demand.currentMethod.toLowerCase()}), so impact is reduced by a quarter.` : 'No back-up heater registered.'}</p>
          {c.alternatives.length > 0 && <div className="mt-3"><div className="text-xs text-slate-400 mb-1.5">Alternative suppliers for {m.consumer.name}</div>
            <ul className="space-y-1">{c.alternatives.slice(0, 3).map((a) => <li key={a.sourceId} className="flex justify-between text-xs"><span className="text-slate-300 truncate">{a.supplier.name} · {a.source.type}</span><span className="text-slate-500 tabular shrink-0 pl-2">{a.score}/100 · {a.distanceKm.toFixed(1)} km</span></li>)}</ul></div>}
        </Card>
        <Card title="Continuity plan" action={<LuLifeBuoy className="text-cool-300" />}>
          <ul className="space-y-3">{c.mitigations.map((x) => (
            <li key={x.key} className="flex gap-2.5">{x.applies ? <LuCircleCheck className="text-emerald-400 shrink-0 mt-0.5" /> : <LuCircle className="text-slate-600 shrink-0 mt-0.5" />}
              <div><div className={`text-sm ${x.applies ? 'text-white' : 'text-slate-500'}`}>{x.title}</div><div className="text-xs text-slate-400">{x.detail}</div></div></li>))}</ul>
          <div className="flex flex-wrap gap-2 mt-4">
            <Button size="sm" onClick={() => go('maintenance')}>Maintenance tracker</Button>
            <Button size="sm" onClick={() => go('heatloss', { heatloss: { sourceId: m.sourceId, demandId: m.demandId } })}>Heat loss</Button>
          </div>
        </Card>
      </div>
    </>
  );
}
