import { useEffect, useMemo, useState } from 'react';
import { LuActivity, LuThermometer, LuZap, LuClock, LuGauge, LuRadio, LuTriangleAlert, LuRadar } from 'react-icons/lu';
import { useApp } from '../lib/store';
import { Badge, Button, Card, DataTag, EmptyState, Field, Notice, PageHeader, Stat, Tabs } from '../components/ui';
import { AreaChart, BarChart } from '../components/charts';
import { ReliabilityCard, reliabilityTone } from '../components/FeatureCards';
import { availabilityStats, hasTelemetry, history, liveReading } from '../lib/telemetry';
import { reliabilityScore } from '../lib/reliability';
import { fmt } from '../lib/util';

export default function Availability() {
  const { state, facility, intent, go } = useApp();
  const mine = state.sources.filter((s) => s.facilityId === facility?.id);
  const [sid, setSid] = useState(intent.availabilitySourceId ?? mine[0]?.id ?? state.sources[0]?.id ?? '');
  const [range, setRange] = useState<'24' | '168'>('24');
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), 2000); return () => window.clearInterval(t); }, []);

  const src = state.sources.find((s) => s.id === sid);
  const fac = state.facilities.find((f) => f.id === src?.facilityId);
  const minuteKey = Math.floor(now / 60000);
  const series = useMemo(() => (src ? history(src, Number(range), minuteKey * 60000) : []), [src, range, minuteKey]);
  const stats = useMemo(() => (src ? availabilityStats(src, minuteKey * 60000) : null), [src, minuteKey]);
  const live = src ? liveReading(src, now) : null;
  const step = range === '24' ? 1 : 4; // thin the 7-day series for the chart
  const chart = series.filter((_, i) => i % step === 0).map((p) => ({ t: new Date(p.t).toLocaleString('en-IN', range === '24' ? { hour: '2-digit', minute: '2-digit' } : { weekday: 'short', hour: '2-digit' }), power: p.powerKW, temp: p.tempC }));
  if (live && chart.length) chart[chart.length - 1] = { ...chart[chart.length - 1], power: live.powerKW, temp: live.tempC };
  const events = useMemo(() => {
    const out: { t: number; text: string; tone: 'red' | 'amber' | 'green' }[] = [];
    for (let i = 1; i < series.length; i++) {
      const a = series[i - 1], b = series[i];
      if (a.running && !b.running) out.push({ t: b.t, text: 'Source stopped (shift end / planned outage)', tone: 'amber' });
      if (!a.running && b.running) out.push({ t: b.t, text: 'Source restarted', tone: 'green' });
      if (b.running && src?.powerKW && b.powerKW < src.powerKW * 0.7 && !(a.running && a.powerKW < src.powerKW * 0.7)) out.push({ t: b.t, text: `Output dipped to ${fmt(b.powerKW)} kW (< 70 % of registered)`, tone: 'red' });
    }
    return out.slice(-6).reverse();
  }, [series, src]);

  return (
    <>
      <PageHeader eyebrow="Network" title="Real-time Heat Availability" subtitle="Track temperature, thermal power and operating hours of each registered heat stream."
        actions={<Badge tone="violet" className="!text-xs !py-1"><LuRadio /> Simulated telemetry — no plant sensors connected</Badge>} />
      <Notice tone="violet" className="mb-4">In production this page reads plant meters through an OPC-UA / MQTT gateway. Here the readings are generated from each registration (schedule, pattern, seasonality), so they are <b>simulated</b>, not measured.</Notice>
      <div className="flex flex-wrap items-end gap-3 mb-4">
        <Field label="Heat source" className="flex-1 min-w-[260px]"><select className="input" value={sid} onChange={(e) => setSid(e.target.value)}>
          {state.sources.map((s) => { const f = state.facilities.find((x) => x.id === s.facilityId); return <option key={s.id} value={s.id}>{f?.id === facility?.id ? '★ ' : ''}{f?.name} — {s.label}</option>; })}
        </select></Field>
        <Tabs value={range} onChange={setRange} tabs={[{ id: '24', label: 'Last 24 h' }, { id: '168', label: 'Last 7 days' }]} />
      </div>
      {!src || !hasTelemetry(src) ? (
        <div className="panel"><EmptyState icon={<LuActivity />} title="No telemetry for this stream" body="Temperature, power and operating hours must be registered before availability can be tracked. This registration is incomplete." action={<Button onClick={() => go('sources')}>Go to Heat Sources</Button>} /></div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="panel p-4 col-span-2 lg:col-span-1">
              <div className="text-xs text-slate-400 flex items-center gap-1.5"><LuRadio className="text-red-400" /> Status</div>
              <div className="mt-2 flex items-center gap-2"><span className={`w-2.5 h-2.5 rounded-full ${live?.running ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} /><span className="font-display text-2xl text-white">{live?.running ? 'Running' : 'Stopped'}</span></div>
              <div className="text-[11px] text-slate-500 mt-1">Updated {new Date(now).toLocaleTimeString('en-IN')} · live (sim.)</div>
            </div>
            <Stat icon={<LuThermometer />} label="Temperature now" value={live?.running ? fmt(live.tempC, 1) : '—'} unit="°C" hint={`Registered ${fmt(src.tempC)} °C`} tag={<DataTag kind="simulated" />} />
            <Stat icon={<LuZap />} accent="cool" label="Thermal power now" value={live?.running ? fmt(live.powerKW) : '0'} unit="kW" hint={`Registered ${fmt(src.powerKW)} kW`} tag={<DataTag kind="simulated" />} />
            <Stat icon={<LuClock />} accent="green" label="Operating hours (24 h)" value={fmt(stats?.hours24 ?? 0, 1)} unit="h" hint={`Scheduled ${src.hoursPerDay} h/day`} />
            <Stat icon={<LuGauge />} accent="violet" label="Availability (7 d)" value={fmt(stats?.availabilityPct ?? 0, 1)} unit="%" hint={`${stats?.dips ?? 0} low-output intervals`} />
          </div>
          <div className="grid xl:grid-cols-[1fr_360px] gap-4 mt-4">
            <div className="space-y-4 min-w-0">
              <Card className="min-w-0" title="Thermal power" subtitle={`${fac?.name} · 15-minute intervals`} action={<DataTag kind="simulated" />}>
                <AreaChart data={chart} xKey="t" series={[{ key: 'power', label: 'Thermal power', color: '#22d3ee' }]} unit=" kW" height={200} />
              </Card>
              <Card className="min-w-0" title="Stream temperature" action={<DataTag kind="simulated" />}>
                <AreaChart data={chart} xKey="t" series={[{ key: 'temp', label: 'Temperature', color: '#f97316' }]} unit=" °C" height={170} />
              </Card>
              <div className="grid md:grid-cols-2 gap-4">
                <Card className="min-w-0" title="Operating hours per day" subtitle="Last 7 days">
                  <BarChart data={(stats?.byDay ?? []).map((d) => ({ d: d.day, h: Math.round(d.hours * 10) / 10 }))} xKey="d" series={[{ key: 'h', label: 'Hours', color: '#34d399' }]} height={180} format={(v) => fmt(v, 1)} />
                </Card>
                <Card className="min-w-0" title="Recent events">
                  {events.length === 0 ? <p className="text-sm text-slate-400">No events in this window.</p> : <ul className="space-y-2.5">{events.map((e) => (
                    <li key={e.t + e.text} className="flex gap-2.5 text-sm"><span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${e.tone === 'red' ? 'bg-red-400' : e.tone === 'amber' ? 'bg-amber-400' : 'bg-emerald-400'}`} /><span><span className="text-slate-200">{e.text}</span><span className="block text-[11px] text-slate-500">{new Date(e.t).toLocaleString('en-IN', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</span></span></li>))}</ul>}
                </Card>
              </div>
            </div>
            <div className="space-y-4 min-w-0">
              <ReliabilityCard source={src} facility={fac} />
              <Button variant="primary" className="w-full" onClick={() => go('matching', { matchSourceId: src.id, autoRun: true })}><LuRadar /> Find buyers for this heat</Button>
            </div>
          </div>
        </>
      )}
      <Card className="min-w-0 mt-4" title="All registered streams" subtitle="Live status across the network (simulated)">
        <div className="overflow-x-auto"><table className="w-full text-sm min-w-[720px]">
          <thead className="text-xs text-slate-500 text-left"><tr className="border-b border-ink-700">{['Facility · stream', 'Status', 'Temp now', 'Power now', 'Availability 7 d', 'Reliability'].map((h) => <th key={h} className="py-2.5 pr-3 font-medium">{h}</th>)}</tr></thead>
          <tbody>{state.sources.map((s) => {
            const f = state.facilities.find((x) => x.id === s.facilityId); const lr = liveReading(s, now); const st = availabilityStats(s, minuteKey * 60000); const rel = reliabilityScore(s, f, null, minuteKey * 60000, state.outages);
            return (
              <tr key={s.id} onClick={() => setSid(s.id)} className={`border-b border-ink-700/50 cursor-pointer hover:bg-ink-700/30 ${s.id === sid ? 'bg-ink-700/40' : ''}`}>
                <td className="py-2.5 pr-3"><div className="text-white">{f?.name}</div><div className="text-[11px] text-slate-500">{s.label}</div></td>
                <td className="pr-3">{lr ? <span className="flex items-center gap-1.5 text-xs"><span className={`w-2 h-2 rounded-full ${lr.running ? 'bg-emerald-400' : 'bg-slate-500'}`} />{lr.running ? 'Running' : 'Stopped'}</span> : <Badge tone="red"><LuTriangleAlert /> No data</Badge>}</td>
                <td className="pr-3 text-slate-200 tabular">{lr?.running ? `${fmt(lr.tempC)} °C` : '—'}</td>
                <td className="pr-3 text-slate-200 tabular">{lr?.running ? `${fmt(lr.powerKW)} kW` : '—'}</td>
                <td className="pr-3 text-slate-200 tabular">{st ? `${st.availabilityPct.toFixed(0)} %` : '—'}</td>
                <td><Badge tone={reliabilityTone(rel)}>{rel.score ?? '—'}{rel.score != null && ` · ${rel.grade}`}</Badge></td>
              </tr>);
          })}</tbody>
        </table></div>
      </Card>
      <LiveLinks />
    </>
  );
}

// Live KPIs for links that are built and metered (guide §6 + monitoring section). SIMULATED meter data.
const LINKS = [
  { id: 'col-1', name: 'Granite Ridge → Riverbend Paper', medium: 'Pressurised hot water 178/95 °C', sent: 1610, received: 1426, band: [10, 20], compliance: 96.4, availability: 88.1, steam: false, approach: { design: 25, now: 31, weeks: 6 }, alarms: [
    { t: 'Losses creeping up', d: 'Real loss 11.4 % for 9 days — above the 10 % band. Maintenance ticket raised: thermal-camera insulation survey (already overdue in the Maintenance Tracker).', tone: 'amber' as const },
    { t: 'Cold delivery', d: '2 short events below the ±5 K contract band during kiln stops — Riverbend’s back-up boiler started automatically.', tone: 'amber' as const }] },
  { id: 'col-2', name: 'Coastline → Loomcraft Textiles', medium: 'Hot water 95/60 °C (economiser loop)', sent: 520, received: 489, band: [15, 25], compliance: 99.2, availability: 96.3, steam: false, approach: { design: 25, now: 26, weeks: 6 }, alarms: [
    { t: 'Contaminated condensate check', d: 'Conductivity normal; no diversion this month.', tone: 'green' as const }] },
];
function LiveLinks() {
  return (
    <Card title="Live links — monthly KPIs" subtitle="Meter both ends, compare with the medium’s limits, act automatically on breaches, bill from the same meters" className="mt-4" action={<DataTag kind="simulated" />}>
      <div className="grid lg:grid-cols-2 gap-3">{LINKS.map((l) => { const loss = ((l.sent - l.received) / l.sent) * 100; const tone = loss > l.band[1] ? 'red' : loss > l.band[0] ? 'amber' : 'green'; return (
        <div key={l.id} className="rounded-xl border border-ink-600/70 p-3.5">
          <div className="text-white font-medium text-sm">{l.name}</div><div className="text-xs text-slate-500">{l.medium} · EN 1434 class 2 heat meters at both ends</div>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mt-3 text-[11px]">
            <div><div className="text-slate-500">Real loss</div><Badge tone={tone}>{loss.toFixed(1)} %</Badge></div>
            <div><div className="text-slate-500">Temp. compliance</div><div className="text-white tabular">{l.compliance} %</div></div>
            <div><div className="text-slate-500">Availability</div><div className={`tabular ${l.availability < 90 ? 'text-amber-200' : 'text-white'}`}>{l.availability} %</div></div>
            <div><div className="text-slate-500">Energy billed</div><div className="text-white tabular">{l.received.toLocaleString('en-IN')} MWh</div></div>
            <div><div className="text-slate-500">Trap failures</div><div className="text-slate-400">{l.steam ? '—' : 'n/a (water)'}</div></div>
          </div>
          {(() => { const rise = l.approach.now - l.approach.design; return <div className={`mt-3 rounded-lg px-2.5 py-1.5 text-xs ${rise >= 4 ? 'bg-amber-500/[.07] text-amber-100' : 'bg-ink-900 text-slate-300'}`}><b>Exchanger approach:</b> design {l.approach.design} K → now {l.approach.now} K (+{rise} K in {l.approach.weeks} weeks){rise >= 4 ? ' — fouling: cleaning alert raised before efficiency drops (Maintenance Tracker).' : ' — clean.'}</div>; })()}
          <ul className="mt-2 space-y-1.5">{l.alarms.map((a) => <li key={a.t} className={`text-xs rounded-lg px-2.5 py-1.5 ${a.tone === 'amber' ? 'bg-amber-500/[.07] text-amber-100' : 'bg-emerald-500/[.06] text-emerald-100'}`}><b>{a.t}:</b> {a.d}</li>)}</ul>
        </div>); })}</div>
      <p className="text-[11px] text-slate-500 mt-3">Automatic actions: losses above band for 7 days → maintenance ticket · delivery below band → buyer’s back-up starts · pressure falls at constant flow → isolate the section · gas detected in the loop → trip the link · power failure → valves fail closed on UPS.</p>
    </Card>
  );
}
