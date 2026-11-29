import { useMemo, useState } from 'react';
import { LuWrench, LuCircleCheck, LuCalendarClock, LuTriangleAlert, LuGauge, LuPlus, LuPowerOff, LuThermometerSnowflake } from 'react-icons/lu';
import { useApp } from '../lib/store';
import { Badge, Button, Card, DataTag, Field, Modal, Notice, PageHeader, Stat, Tabs } from '../components/ui';
import { AreaChart } from '../components/charts';
import { compliance, foulingNow, foulingSeries, isFoulingTask, statusLabel, statusTone, taskStatus } from '../lib/maintenance';
import { connectedBuyers, reportOutage } from '../lib/actions';
import { FUELS, fmt, fmtDate, inr, uid } from '../lib/util';
import type { AssetType, MaintTask } from '../types';

const ASSETS: AssetType[] = ['Heat exchanger', 'Pipeline', 'Pumps', 'Insulation', 'Heat meter', 'Valves & controls'];
const localDate = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
// a picked calendar day → a time on that local day (now, if it is today)
const fromLocalDay = (v: string) => (v === localDate(new Date()) ? new Date() : new Date(`${v}T12:00:00`));

export default function Maintenance() {
  const { state, user, facility, update, toast, go } = useApp();
  const now = Date.now();
  const facs = [...new Set(state.maintenance.map((t) => t.facilityId))];
  const [fac, setFac] = useState<string>(facility && facs.includes(facility.id) ? facility.id : 'all');
  const [filter, setFilter] = useState<'all' | 'overdue' | 'due-soon' | 'shutdown'>('all');
  const rows = useMemo(() => state.maintenance.filter((t) => fac === 'all' || t.facilityId === fac).map((t) => ({ t, st: taskStatus(t, now), src: state.sources.find((s) => s.id === t.sourceId) }))
    .sort((a, b) => a.st.daysLeft - b.st.daysLeft), [state.maintenance, state.sources, fac]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = rows.filter((r) => filter === 'all' || (filter === 'shutdown' ? r.t.needsShutdown : r.st.status === filter));
  const overdue = rows.filter((r) => r.st.status === 'overdue');
  const soon = rows.filter((r) => r.st.daysLeft >= 0 && r.st.daysLeft <= 30);
  const comp = compliance(rows.map((r) => r.t));
  const fouling = rows.filter((r) => isFoulingTask(r.t)).map((r) => ({ ...r, f: foulingNow(r.t, r.src, now) })).sort((a, b) => b.f.lostKW - a.f.lostKW);
  const foulKW = fouling.reduce((a, r) => a + r.f.lostKW, 0);
  const [chartId, setChartId] = useState<string>('');
  const chartTask = fouling.find((r) => r.t.id === chartId) ?? fouling[0];
  const series = useMemo(() => (chartTask ? foulingSeries(chartTask.t, chartTask.src, now, 90) : []), [chartTask?.t]); // eslint-disable-line react-hooks/exhaustive-deps
  const canEdit = (t: MaintTask) => !!facility && t.facilityId === facility.id && user?.orgRole !== 'viewer';
  const denied = () => toast('Only the plant team that owns this asset can update its maintenance. Sign in as that company to try it.', 'warn');

  // mark done
  const [done, setDone] = useState<{ t: MaintTask; date: string; note: string } | null>(null);
  const saveDone = () => {
    if (!done) return;
    const d = fromLocalDay(done.date);
    if (isNaN(+d) || +d > now + 60000) { toast('Enter a completion date that is not in the future', 'warn'); return; }
    update((s) => ({ ...s, maintenance: s.maintenance.map((x) => x.id === done.t.id ? { ...x, history: [{ date: d.toISOString(), by: user?.name ?? 'Team', note: done.note.trim() || 'Completed' }, ...x.history].sort((a, b) => b.date.localeCompare(a.date)) } : x) }));
    toast(`“${done.t.task}” marked done — next due ${fmtDate(new Date(+d + done.t.intervalDays * 86400000).toISOString())}`);
    setDone(null);
  };
  // schedule a planned shutdown for a task
  const schedule = (t: MaintTask, due: Date) => {
    if (!t.sourceId) return;
    const start = new Date(Math.max(+due, now + 2 * 86400000)); start.setHours(6, 0, 0, 0);
    const n = connectedBuyers(state, t.sourceId).size;
    reportOutage(update, { sourceId: t.sourceId, start: start.toISOString(), hours: t.durationH, planned: true, cause: 'Scheduled maintenance', notes: `${t.task} — ${t.asset}`, reportedBy: user?.id ?? null });
    update((s) => ({ ...s, maintenance: s.maintenance.map((x) => (x.id === t.id ? { ...x, shutdownScheduledFor: start.toISOString() } : x)) }));
    toast(`Planned shutdown on ${fmtDate(start.toISOString())} announced${n ? ` — ${n} buyer${n > 1 ? 's' : ''} alerted` : ''}`);
  };
  // add task
  const blank = { asset: '', assetType: 'Heat exchanger' as AssetType, task: '', intervalDays: '30', durationH: '4', needsShutdown: false, sourceId: '', lastDone: localDate(new Date()) };
  const [add, setAdd] = useState<typeof blank | null>(null);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const mySources = state.sources.filter((s) => s.facilityId === facility?.id);
  const saveAdd = () => {
    if (!add || !facility) return;
    const e: Record<string, string> = {};
    if (add.asset.trim().length < 3) e.asset = 'Name the asset, e.g. “HX-102 heat exchanger”.';
    if (add.task.trim().length < 3) e.task = 'Describe the task.';
    const iv = Number(add.intervalDays), du = Number(add.durationH);
    if (!(iv >= 1 && iv <= 3650)) e.intervalDays = 'Interval 1–3,650 days.';
    if (!(du > 0 && du <= 2000)) e.durationH = 'Duration 0–2,000 h.';
    if (!add.lastDone || isNaN(+fromLocalDay(add.lastDone)) || +fromLocalDay(add.lastDone) > Date.now() + 60000) e.lastDone = 'Enter a past date.';
    if (!add.sourceId) e.sourceId = 'Choose the heat stream this asset serves.';
    setErrs(e); if (Object.keys(e).length) return;
    const t: MaintTask = { id: uid('mt'), facilityId: facility.id, sourceId: add.sourceId, exchange: mySources.find((s) => s.id === add.sourceId)?.label ?? '', asset: add.asset.trim(), assetType: add.assetType, task: add.task.trim(), intervalDays: iv, durationH: du, needsShutdown: add.needsShutdown, history: [{ date: fromLocalDay(add.lastDone).toISOString(), by: user?.name ?? 'Team', note: 'Last done (entered at setup)' }], shutdownScheduledFor: null };
    update((s) => ({ ...s, maintenance: [t, ...s.maintenance] }));
    toast('Maintenance task added'); setAdd(null);
  };

  return (
    <>
      <PageHeader eyebrow="Operations" title="Maintenance Tracker" subtitle="Keep heat exchangers, pipes and pumps in shape — late cleaning quietly costs heat, and big jobs stop the supply."
        actions={<Button variant="primary" onClick={() => (mySources.length ? (setErrs({}), setAdd({ ...blank, sourceId: mySources[0].id })) : denied())}><LuPlus /> Add task</Button>} />
      <Notice tone="violet" className="mb-4"><b>Simulated records.</b> Maintenance plans and completion dates are invented for the demo. Fouling losses use typical deposit rates for dusty, corrosive and clean streams — real values come from exchanger outlet temperatures.</Notice>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Stat icon={<LuTriangleAlert />} label="Overdue tasks" value={overdue.length} hint={overdue[0] ? `${overdue[0].t.asset.split(' ')[0]} · ${-overdue[0].st.daysLeft} days late` : 'none'} tag={<DataTag kind="simulated" />} />
        <Stat icon={<LuCalendarClock />} accent="cool" label="Due in next 30 days" value={soon.length} hint={`${soon.filter((r) => r.t.needsShutdown).length} need a supply shutdown`} />
        <Stat icon={<LuCircleCheck />} accent="green" label="Done on time" value={comp != null ? Math.round(comp) : '—'} unit="%" hint="past intervals, 10 % grace" />
        <Stat icon={<LuThermometerSnowflake />} accent="violet" label="Heat lost to fouling now" value={fmt(foulKW)} unit="kW" hint={`≈ ${inr(foulKW * 24 * FUELS.natural_gas.costPerKWhTh)} a day`} tag={<DataTag kind="estimated" />} />
      </div>

      <div className="grid xl:grid-cols-[1fr_380px] gap-4">
        <Card title="Maintenance plan" subtitle="Sorted by due date · click a row’s buttons to update it"
          action={<select className="input !h-9 !py-0 !w-auto" value={fac} onChange={(e) => setFac(e.target.value)} aria-label="Plant"><option value="all">All plants</option>{facs.map((f) => <option key={f} value={f}>{state.facilities.find((x) => x.id === f)?.name}</option>)}</select>}>
          <div className="mb-3"><Tabs value={filter} onChange={setFilter} tabs={[{ id: 'all', label: `All (${rows.length})` }, { id: 'overdue', label: `Overdue (${overdue.length})` }, { id: 'due-soon', label: 'Due soon' }, { id: 'shutdown', label: 'Needs shutdown' }]} /></div>
          {shown.length === 0 ? <p className="text-sm text-slate-400 py-6 text-center">Nothing here.</p> : (
            <ul className="divide-y divide-ink-700/60">{shown.map(({ t, st }) => (
              <li key={t.id} className="py-3 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5"><span className="text-sm text-white font-medium">{t.task}</span><Badge tone={statusTone[st.status]}>{statusLabel[st.status]}</Badge>{t.needsShutdown && <Badge tone="heat"><LuPowerOff /> {t.durationH} h supply stop</Badge>}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{t.asset} · {t.assetType} · every {t.intervalDays} days</div>
                  <div className="text-[11px] text-slate-500">{state.facilities.find((f) => f.id === t.facilityId)?.name} · {t.exchange}</div>
                </div>
                <div className="text-xs sm:text-right shrink-0 sm:w-40">
                  <div className={st.status === 'overdue' ? 'text-red-300' : st.status === 'due-soon' ? 'text-amber-200' : 'text-slate-300'}>{st.daysLeft < 0 ? `${-st.daysLeft} days overdue` : st.daysLeft === 0 ? 'Due today' : `Due in ${st.daysLeft} days`}</div>
                  <div className="text-slate-500">Last done {st.lastDone ? fmtDate(st.lastDone) : 'never'}</div>
                  {st.onTimePct != null && <div className="text-slate-500">{Math.round(st.onTimePct)} % on time</div>}
                </div>
                <div className="flex gap-2 shrink-0">
                  {t.needsShutdown && (t.shutdownScheduledFor ? <Button size="sm" variant="ghost" onClick={() => go('shutdowns', { shutdownSourceId: t.sourceId ?? undefined })}><LuCalendarClock /> {fmtDate(t.shutdownScheduledFor)}</Button>
                    : <Button size="sm" onClick={() => (canEdit(t) ? schedule(t, st.nextDue) : denied())}><LuCalendarClock /> Announce stop</Button>)}
                  <Button size="sm" variant="primary" onClick={() => (canEdit(t) ? setDone({ t, date: localDate(new Date()), note: '' }) : denied())}><LuWrench /> Mark done</Button>
                </div>
              </li>))}</ul>)}
        </Card>

        <div className="space-y-4 min-w-0">
          <Card title="Exchanger fouling" subtitle="Deposits build up between cleanings and cut the heat recovered" action={<DataTag kind="estimated" />}>
            {!chartTask ? <p className="text-sm text-slate-400">No gas-side cleaning tasks for this selection.</p> : <>
              <select className="input mb-3" value={chartTask.t.id} onChange={(e) => setChartId(e.target.value)} aria-label="Exchanger">{fouling.map((r) => <option key={r.t.id} value={r.t.id}>{r.t.asset}</option>)}</select>
              <AreaChart data={series} xKey="d" height={170} unit=" %" format={(v) => v.toFixed(0)} series={[{ key: 'perf', label: 'Capacity vs clean', color: '#22d3ee' }, { key: 'target', label: 'Worst on schedule', color: '#fbbf24', dashed: true }]} />
              <dl className="grid grid-cols-2 gap-3 mt-3 text-sm">
                <div><dt className="text-xs text-slate-500">Capacity lost now</dt><dd className="text-white tabular">{chartTask.f.lossPct.toFixed(1)} %</dd></div>
                <div><dt className="text-xs text-slate-500">Heat lost now</dt><dd className="text-white tabular">{fmt(chartTask.f.lostKW)} kW</dd></div>
                <div><dt className="text-xs text-slate-500">Deposit rate</dt><dd className="text-white tabular">{chartTask.f.ratePerDay} %/day</dd></div>
                <div><dt className="text-xs text-slate-500">If cleaned on time</dt><dd className="text-white tabular">≤ {chartTask.f.atCleanPct.toFixed(1)} %</dd></div>
              </dl>
              {chartTask.st.status === 'overdue' && <Notice tone="red" className="mt-3">Cleaning is {-chartTask.st.daysLeft} days late: about {fmt(chartTask.f.lostKW)} kW of heat is not reaching the buyer — worth ≈ {inr(chartTask.f.lostKW * 24 * FUELS.natural_gas.costPerKWhTh)} a day.</Notice>}
            </>}
          </Card>
          <Card title="Why it matters">
            <ul className="space-y-2 text-xs text-slate-300">
              <li className="flex gap-2"><LuGauge className="text-cool-300 shrink-0 mt-0.5" />Dusty flue gas coats exchanger tubes within days; a late cleaning can cut recovered heat by 5–20 %.</li>
              <li className="flex gap-2"><LuPowerOff className="text-heat-400 shrink-0 mt-0.5" />Big inspections stop the heat supply. “Announce stop” books it in the Shutdown Tracker and alerts every connected buyer weeks ahead.</li>
              <li className="flex gap-2"><LuCircleCheck className="text-emerald-300 shrink-0 mt-0.5" />The on-time record feeds the Supply Continuity Risk score buyers see.</li>
            </ul>
          </Card>
        </div>
      </div>

      <Modal open={!!done} onClose={() => setDone(null)} title="Mark task done" footer={<><Button onClick={() => setDone(null)}>Cancel</Button><Button variant="primary" onClick={saveDone}><LuCircleCheck /> Save</Button></>}>
        {done && <div className="space-y-3">
          <div className="text-sm text-white">{done.t.task}<div className="text-xs text-slate-400">{done.t.asset}</div></div>
          <Field label="Completed on" required><input type="date" className="input" value={done.date} max={localDate(new Date())} onChange={(e) => setDone({ ...done, date: e.target.value })} /></Field>
          <Field label="Notes"><textarea className="input min-h-[70px]" maxLength={200} value={done.note} placeholder="e.g. 3 mm deposit removed, ΔP back to normal" onChange={(e) => setDone({ ...done, note: e.target.value })} /></Field>
        </div>}
      </Modal>

      <Modal open={!!add} onClose={() => setAdd(null)} title="Add maintenance task" footer={<><Button onClick={() => setAdd(null)}>Cancel</Button><Button variant="primary" onClick={saveAdd}><LuPlus /> Add</Button></>}>
        {add && <div className="space-y-3">
          <Field label="Heat stream served" required error={errs.sourceId}><select className="input" value={add.sourceId} onChange={(e) => setAdd({ ...add, sourceId: e.target.value })}>{mySources.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Asset" required error={errs.asset}><input className="input" value={add.asset} placeholder="HX-102 heat exchanger" onChange={(e) => setAdd({ ...add, asset: e.target.value })} /></Field>
            <Field label="Asset type"><select className="input" value={add.assetType} onChange={(e) => setAdd({ ...add, assetType: e.target.value as AssetType })}>{ASSETS.map((a) => <option key={a}>{a}</option>)}</select></Field>
          </div>
          <Field label="Task" required error={errs.task}><input className="input" value={add.task} placeholder="Soot blowing" onChange={(e) => setAdd({ ...add, task: e.target.value })} /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Every (days)" required error={errs.intervalDays}><input className="input" inputMode="numeric" value={add.intervalDays} onChange={(e) => setAdd({ ...add, intervalDays: e.target.value })} /></Field>
            <Field label="Takes (h)" required error={errs.durationH}><input className="input" inputMode="decimal" value={add.durationH} onChange={(e) => setAdd({ ...add, durationH: e.target.value })} /></Field>
            <Field label="Last done" error={errs.lastDone}><input type="date" className="input" value={add.lastDone} max={localDate(new Date())} onChange={(e) => setAdd({ ...add, lastDone: e.target.value })} /></Field>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer"><input type="checkbox" className="accent-amber-500" checked={add.needsShutdown} onChange={(e) => setAdd({ ...add, needsShutdown: e.target.checked })} /> Heat supply must stop during this task</label>
        </div>}
      </Modal>
    </>
  );
}

