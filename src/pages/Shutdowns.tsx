import { useMemo, useState } from 'react';
import { LuPowerOff, LuSiren, LuCalendarClock, LuTrendingUp, LuTrendingDown, LuMinus, LuShieldAlert, LuBellRing, LuCylinder, LuClock, LuHistory, LuMegaphone } from 'react-icons/lu';
import { useApp } from '../lib/store';
import { Badge, Bar, Button, Card, DataTag, Field, Modal, Notice, PageHeader, Stat, Tabs } from '../components/ui';
import { BarChart } from '../components/charts';
import { availabilityFactor, outageImpact, riskLabel, riskTone, shutdownStats, type ShutdownStats } from '../lib/shutdowns';
import { evaluatePair } from '../lib/matching';
import { computeFeasibility, inputsFromMatch } from '../lib/feasibility';
import { connectedBuyers, reportOutage } from '../lib/actions';
import { fmt, fmtDate, inr } from '../lib/util';
import type { OutageCause } from '../types';

const CAUSES: OutageCause[] = ['Equipment failure', 'Power trip', 'Process upset', 'Raw-material shortage', 'Safety inspection', 'Scheduled maintenance', 'Other'];
const trendIcon = (t: ShutdownStats['trend']) => (t === 'worsening' ? <LuTrendingUp className="text-red-400" /> : t === 'improving' ? <LuTrendingDown className="text-emerald-400" /> : <LuMinus className="text-slate-400" />);
const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

export default function Shutdowns({ embedded = false, initialSourceId }: { embedded?: boolean; initialSourceId?: string } = {}) {
  const { state, user, facility, intent, update, toast } = useApp();
  const now = Date.now();
  const rows = useMemo(() => state.sources.map((s) => ({ s, f: state.facilities.find((x) => x.id === s.facilityId), st: shutdownStats(state.outages, s.id, now) }))
    .sort((a, b) => b.st.perYear - a.st.perYear), [state.sources, state.facilities, state.outages]); // eslint-disable-line react-hooks/exhaustive-deps
  const [sid, setSid] = useState(initialSourceId ?? intent.shutdownSourceId ?? rows[0]?.s.id ?? '');
  const sel = rows.find((r) => r.s.id === sid) ?? rows[0];
  const buyers = useMemo(() => {
    if (!sel) return [];
    return state.demands.map((d) => {
      const b = state.facilities.find((f) => f.id === d.facilityId);
      return sel.f && b && b.id !== sel.f.id ? evaluatePair(sel.s, d, sel.f, b) : null;
    }).filter((m): m is NonNullable<typeof m> => !!m && m.verdict !== 'rejected' && m.verdict !== 'incomplete').sort((a, b) => b.score - a.score);
  }, [sel, state.demands, state.facilities]);
  const [did, setDid] = useState('');
  const m = buyers.find((x) => x.demandId === did) ?? buyers[0];

  // report modal
  const mySources = state.sources.filter((s) => s.facilityId === facility?.id);
  const canReport = mySources.length > 0 && user?.orgRole !== 'viewer';
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ sourceId: '', planned: 'unplanned' as 'unplanned' | 'planned', start: localInput(new Date()), hours: '6', cause: 'Equipment failure' as OutageCause, notes: '' });
  const [err, setErr] = useState<Record<string, string>>({});
  const openReport = () => { setForm({ sourceId: mySources.some((s) => s.id === sel?.s.id) ? sel!.s.id : mySources[0]?.id ?? '', planned: 'unplanned', start: localInput(new Date()), hours: '6', cause: 'Equipment failure', notes: '' }); setErr({}); setOpen(true); };
  const submit = () => {
    const e: Record<string, string> = {};
    const h = Number(form.hours); const t = new Date(form.start);
    if (!form.sourceId) e.sourceId = 'Choose a heat stream';
    if (!form.start || isNaN(t.getTime())) e.start = 'Enter a valid date and time';
    else if (form.planned === 'unplanned' && t.getTime() > Date.now() + 5 * 60000) e.start = 'An unplanned shutdown cannot be in the future — use “Planned” to announce one';
    if (!(h > 0 && h <= 2000)) e.hours = 'Enter a duration between 0 and 2,000 hours';
    setErr(e); if (Object.keys(e).length) return;
    const n = connectedBuyers(state, form.sourceId).size;
    reportOutage(update, { sourceId: form.sourceId, start: t.toISOString(), hours: h, planned: form.planned === 'planned', cause: form.planned === 'planned' && form.cause === 'Equipment failure' ? 'Scheduled maintenance' : form.cause, notes: form.notes.trim(), reportedBy: user?.id ?? null });
    setOpen(false); setSid(form.sourceId);
    toast(n ? `${form.planned === 'planned' ? 'Planned shutdown announced' : 'Shutdown logged'} — ${n} connected buyer${n === 1 ? '' : 's'} alerted` : 'Shutdown logged — no connected buyers to alert yet');
  };

  if (!sel) return <><PageHeader title="Shutdown Tracker" /><Notice>No heat sources registered yet.</Notice></>;
  const st = sel.st;
  const withLog = rows.filter((r) => r.st.hasLog);
  const totalU = withLog.reduce((a, r) => a + r.st.unplanned12, 0);
  const avgDur = withLog.length ? withLog.reduce((a, r) => a + r.st.unplannedHours12, 0) / Math.max(1, totalU) : 0;
  const upcoming = rows.flatMap((r) => r.st.upcoming.map((o) => ({ o, r }))).sort((a, b) => a.o.start.localeCompare(b.o.start));
  const fz = m ? computeFeasibility(inputsFromMatch(m)) : null;
  const imp = m && fz ? outageImpact(st, sel.s, m.demand, fz.usefulKW) : null;
  const adj = m && fz ? (() => { const i = inputsFromMatch(m); const k = availabilityFactor(st, i.hoursPerYear); return computeFeasibility({ ...i, hoursPerYear: Math.round(i.hoursPerYear * k) }); })() : null;
  const yrs = (v: number) => (isFinite(v) ? `${v.toFixed(1)} yrs` : 'never');

  return (
    <>
      {(() => { const btn = <Button variant="primary" onClick={canReport ? openReport : () => toast('Only a supplier’s own team can report its shutdowns. Sign in as a supplier (e.g. Ironvale Steel) to try it.', 'warn')}><LuSiren /> Report a shutdown</Button>;
        return embedded ? <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4"><p className="text-sm text-slate-400">How often each supplier stops without warning, what it costs the buyer — and instant alerts when it happens.</p>{btn}</div>
          : <PageHeader eyebrow="Supply risk" title="Shutdown Tracker" subtitle="How often each supplier stops without warning, what it costs the buyer, and how to stay protected." actions={btn} />; })()}
      <Notice tone="violet" className="mb-4"><b>Simulated history.</b> Shutdown logs for the demo plants are invented. In a live system they come from the supplier’s own reports and plant-meter telemetry. Forecasts use a simple frequency model (Poisson) on the last 12 months — a screening indicator, not a guarantee of supply.</Notice>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Stat icon={<LuPowerOff />} label="Unplanned stops · 12 mo" value={totalU} hint={`across ${withLog.length} logged streams`} tag={<DataTag kind="simulated" />} />
        <Stat icon={<LuClock />} accent="cool" label="Average outage" value={fmt(avgDur)} unit="h" hint="per unplanned shutdown" />
        <Stat icon={<LuShieldAlert />} accent="violet" label="Highest-risk stream" value={<span className="text-lg">{rows[0]?.f?.name.split(' ')[0]} · {rows[0]?.st.perYear}/yr</span>} hint={rows[0]?.s.label} />
        <Stat icon={<LuCalendarClock />} accent="green" label="Announced planned stops" value={upcoming.length} hint={upcoming[0] ? `next: ${fmtDate(upcoming[0].o.start)}` : 'none scheduled'} />
      </div>

      <Card title="Shutdown frequency by heat stream" subtitle="Click a row to see its history, forecast and buyer impact" className="mb-4">
        <div className="overflow-x-auto -mx-1"><table className="w-full text-sm min-w-[720px]">
          <thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-500"><th className="py-2 px-2">Supplier · stream</th><th className="px-2">Unplanned / yr</th><th className="px-2">Avg outage</th><th className="px-2">Time between</th><th className="px-2">Trend</th><th className="px-2">Next 30 days</th><th className="px-2">Risk</th></tr></thead>
          <tbody>{rows.map(({ s, f, st: x }) => (
            <tr key={s.id} onClick={() => { setSid(s.id); setDid(''); }} className={`border-t border-ink-700/60 cursor-pointer hover:bg-ink-800/60 ${s.id === sel.s.id ? 'bg-ink-800/80' : ''}`}>
              <td className="py-2.5 px-2"><div className="text-white">{f?.name}</div><div className="text-xs text-slate-500 truncate max-w-[260px]">{s.label}</div></td>
              <td className="px-2 tabular text-white">{x.hasLog ? x.perYear : '—'}</td>
              <td className="px-2 tabular">{x.avgHours != null ? `${Math.round(x.avgHours)} h` : '—'}</td>
              <td className="px-2 tabular">{x.mtbfDays != null ? `${Math.round(x.mtbfDays)} days` : '—'}</td>
              <td className="px-2"><span className="inline-flex items-center gap-1 text-xs capitalize">{x.hasLog ? <>{trendIcon(x.trend)} {x.trend}</> : '—'}</span></td>
              <td className="px-2 tabular">{x.hasLog ? `${Math.round(x.pNext30 * 100)} %` : '—'}</td>
              <td className="px-2"><Badge tone={riskTone[x.risk]}>{riskLabel[x.risk]}</Badge></td>
            </tr>))}</tbody>
        </table></div>
      </Card>

      <div className="grid xl:grid-cols-[1fr_380px] gap-4">
        <div className="space-y-4 min-w-0">
          <Card title={`${sel.f?.name} — ${sel.s.label}`} subtitle="Shutdowns per month, last 12 months" action={<DataTag kind="simulated" />}>
            {st.hasLog ? <>
              <BarChart data={st.monthly} xKey="label" height={200} format={(v) => (Number.isInteger(v) ? String(v) : '')} series={[{ key: 'unplanned', label: 'Unplanned', color: '#f87171' }, { key: 'planned', label: 'Planned', color: '#22d3ee' }]} />
              <div className="flex gap-4 text-xs text-slate-400 mt-1"><span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-red-400" /> Unplanned</span><span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-cyan-400" /> Planned</span></div>
              {st.byCause.length > 0 && <div className="mt-4"><div className="text-xs text-slate-400 mb-2">What causes the unplanned stops</div><div className="space-y-2">{st.byCause.map((c) => (
                <div key={c.cause}><div className="flex justify-between text-xs"><span className="text-slate-300">{c.cause}</span><span className="text-slate-500 tabular">{c.n}× · {c.hours} h</span></div><Bar value={c.n} max={st.unplanned12} tone="red" /></div>))}</div></div>}
            </> : <Notice>No shutdown records for this stream yet. Ask the supplier for 12 months of outage history before relying on it.</Notice>}
          </Card>

          <Card title="Shutdown log" subtitle="Most recent first · planned stops can be announced in advance" action={<LuHistory className="text-slate-500" />}>
            {[...st.upcoming, ...st.recent].length === 0 ? <p className="text-sm text-slate-400">Nothing logged.</p> : (
              <ul className="divide-y divide-ink-700/60 max-h-[320px] overflow-y-auto pr-1">{[...st.upcoming.slice().reverse(), ...st.recent].slice(0, 14).map((o) => {
                const future = +new Date(o.start) > now;
                return (
                  <li key={o.id} className="py-2.5 flex items-start gap-3">
                    <span className={`mt-1 w-2 h-2 rounded-full shrink-0 ${o.planned ? 'bg-cyan-400' : 'bg-red-400'}`} />
                    <div className="min-w-0 flex-1"><div className="text-sm text-white">{o.cause} · {o.hours} h</div><div className="text-xs text-slate-500">{o.notes || '—'}</div></div>
                    <div className="text-right shrink-0"><div className="text-xs text-slate-300">{fmtDate(o.start)}</div><div className="mt-1">{future ? <Badge tone="cool">Upcoming</Badge> : o.planned ? <Badge tone="slate">Planned</Badge> : <Badge tone="red">Unplanned</Badge>}</div></div>
                  </li>);
              })}</ul>)}
          </Card>
        </div>

        <div className="space-y-4 min-w-0">
          <Card title="Risk forecast" action={<Badge tone={riskTone[st.risk]}>{riskLabel[st.risk]}</Badge>}>
            {st.hasLog ? <>
              <div className="flex items-center gap-4">
                <svg width="84" height="84" viewBox="0 0 84 84" role="img" aria-label={`${Math.round(st.pNext30 * 100)} percent chance in 30 days`}>
                  <circle cx="42" cy="42" r="35" stroke="#1c2740" strokeWidth="7" fill="none" />
                  <circle cx="42" cy="42" r="35" stroke={st.pNext30 > 0.4 ? '#f87171' : st.pNext30 > 0.2 ? '#fbbf24' : '#34d399'} strokeWidth="7" fill="none" strokeLinecap="round" strokeDasharray={`${st.pNext30 * 219.9} 219.9`} transform="rotate(-90 42 42)" />
                  <text x="42" y="47" textAnchor="middle" fill="#fff" fontSize="18" fontWeight="600" fontFamily="Space Grotesk">{Math.round(st.pNext30 * 100)}%</text>
                </svg>
                <div className="text-sm text-slate-300">Chance of at least one <b className="text-white">unplanned</b> shutdown in the next 30 days</div>
              </div>
              <dl className="grid grid-cols-2 gap-3 mt-4 text-sm">
                <div><dt className="text-xs text-slate-500">Expected next 12 months</dt><dd className="text-white tabular">≈ {st.expectedNext12} stops</dd></div>
                <div><dt className="text-xs text-slate-500">Mean time between</dt><dd className="text-white tabular">{st.mtbfDays != null ? `${Math.round(st.mtbfDays)} days` : '—'}</dd></div>
                <div><dt className="text-xs text-slate-500">Longest outage</dt><dd className="text-white tabular">{st.longestHours} h</dd></div>
                <div><dt className="text-xs text-slate-500">Since last stop</dt><dd className="text-white tabular">{st.daysSinceLast != null ? `${st.daysSinceLast} days` : '—'}</dd></div>
                <div className="col-span-2"><dt className="text-xs text-slate-500">Trend</dt><dd className="text-white flex items-center gap-1.5 capitalize">{trendIcon(st.trend)} {st.trend} <span className="text-slate-500 normal-case text-xs">({st.last6} in last 6 months vs {st.prev6} before)</span></dd></div>
              </dl>
            </> : <p className="text-sm text-slate-400">Not enough history to forecast.</p>}
            {st.upcoming.length > 0 && <div className="mt-4 rounded-lg border border-cool-400/30 bg-cool-400/[.06] p-3 text-xs text-cyan-50"><div className="flex items-center gap-1.5 font-medium mb-1"><LuMegaphone /> Advance notice to buyers</div>{st.upcoming.map((o) => <div key={o.id}>{fmtDate(o.start)} · {o.hours} h — {o.notes || o.cause}</div>)}</div>}
          </Card>

          <Card title="What it means for the buyer" subtitle="Unplanned stops are covered by the buyer’s own back-up heater" action={<DataTag kind="estimated" />}>
            {!m || !imp || !fz || !adj ? <p className="text-sm text-slate-400">No compatible buyers for this stream.</p> : <>
              <Field label="Buyer">
                <select className="input" value={m.demandId} onChange={(e) => setDid(e.target.value)}>
                  {buyers.map((b) => <option key={b.demandId} value={b.demandId}>{b.consumer.name} · {b.distanceKm.toFixed(1)} km</option>)}
                </select>
              </Field>
              <dl className="grid grid-cols-2 gap-3 mt-3 text-sm">
                <div><dt className="text-xs text-slate-500">Heat to back up / yr</dt><dd className="text-white tabular">{fmt(imp.heatLostMWh)} MWh</dd></div>
                <div><dt className="text-xs text-slate-500">Back-up fuel cost / yr</dt><dd className="text-white tabular">{inr(imp.backupCostINR)}</dd></div>
                <div><dt className="text-xs text-slate-500">Downtime share</dt><dd className="text-white tabular">{imp.shareOfHoursPct.toFixed(1)} % of hours</dd></div>
                <div><dt className="text-xs text-slate-500">Fair compensation</dt><dd className="text-white tabular">{inr(imp.penaltyPerHourINR)}/h</dd></div>
              </dl>
              <div className="mt-3 rounded-lg border border-ink-600/70 p-3 text-xs">
                <div className="text-slate-400 mb-1">Payback after unplanned shutdowns</div>
                <div className="text-white text-sm"><span className="tabular">{yrs(fz.paybackYears)}</span> <span className="text-slate-500">→</span> <span className="tabular font-medium">{yrs(adj.paybackYears)}</span></div>
                <div className="text-slate-500 mt-1">Savings drop by {inr(fz.savingsINR - adj.savingsINR)} a year because the buyer burns its own fuel during outages.</div>
              </div>
              <div className="mt-3 flex items-start gap-2 text-xs text-slate-300"><LuCylinder className="text-cool-300 mt-0.5 shrink-0" /><span>Hot-water buffer: <b className="text-white">{fmt(imp.tankM3)} m³</b> bridges {imp.storageForHours} h{imp.tankForAvgM3 != null && <> · bridging the average outage would need {fmt(imp.tankForAvgM3)} m³</>}.</span></div>
              <div className="mt-3 text-xs text-slate-400 flex items-center gap-1.5"><LuBellRing /> How to stay protected</div>
              <ul className="mt-1.5 space-y-1.5 text-xs text-slate-300">{imp.advice.map((a) => <li key={a}>• {a}</li>)}</ul>
            </>}
          </Card>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Report a shutdown" footer={<><Button onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" onClick={submit}><LuBellRing /> Log and alert buyers</Button></>}>
        <div className="space-y-3">
          <Tabs value={form.planned} onChange={(v) => setForm({ ...form, planned: v, cause: v === 'planned' ? 'Scheduled maintenance' : 'Equipment failure', start: localInput(v === 'planned' ? new Date(Date.now() + 14 * 86400000) : new Date()) })} tabs={[{ id: 'unplanned', label: 'Unplanned (happened)' }, { id: 'planned', label: 'Planned (announce)' }]} />
          <Field label="Heat stream" error={err.sourceId} required>
            <select className="input" value={form.sourceId} onChange={(e) => setForm({ ...form, sourceId: e.target.value })}>{mySources.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={form.planned === 'planned' ? 'Starts' : 'Started'} error={err.start} required><input type="datetime-local" className="input" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} /></Field>
            <Field label="Duration (hours)" error={err.hours} required><input className="input" inputMode="decimal" value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} /></Field>
          </div>
          <Field label="Cause"><select className="input" value={form.cause} onChange={(e) => setForm({ ...form, cause: e.target.value as OutageCause })}>{CAUSES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Notes for buyers"><textarea className="input min-h-[72px]" value={form.notes} maxLength={240} placeholder="e.g. ID-fan trip, restart expected by 18:00" onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <Notice tone="cool">Every buyer with an accepted connection to this stream gets a notification and a message in your shared conversation. {form.planned === 'planned' ? 'Announce planned stops at least 30 days ahead.' : ''}</Notice>
        </div>
      </Modal>
    </>
  );
}
