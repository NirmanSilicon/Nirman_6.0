import { useMemo, type ReactNode } from 'react';
import { LuFlame, LuRadar, LuSatellite, LuLeaf, LuArrowRight, LuPlus, LuPlay, LuCheck, LuWrench, LuCalendarClock, LuShieldAlert, LuMessageSquare, LuCircleCheck } from 'react-icons/lu';
import { useApp, canConsume, canSupply, roleLabel, type AppRoute } from '../lib/store';
import { Badge, Button, Card, DataTag, PageHeader, ScoreRing, Stat, Notice } from '../components/ui';
import { MODULES } from '../components/Layout';
import { allMatches, verdictLabel } from '../lib/matching';
import { computeFeasibility, inputsFromMatch } from '../lib/feasibility';
import { taskStatus } from '../lib/maintenance';
import { fmt } from '../lib/util';

const DAY = 86_400_000;

export default function Overview() {
  const { state, user, facility, go } = useApp();
  const matches = useMemo(() => allMatches(state.sources, state.demands, state.facilities), [state.sources, state.demands, state.facilities]);
  const mine = facility ? matches.filter((m) => m.supplier.id === facility.id || m.consumer.id === facility.id) : matches;
  const viable = mine.filter((m) => m.verdict === 'strong' || m.verdict === 'possible').sort((a, b) => b.score - a.score);
  const mySources = state.sources.filter((s) => s.facilityId === facility?.id);
  const myDemands = state.demands.filter((d) => d.facilityId === facility?.id);
  const top5 = viable.slice(0, 5).map((m) => computeFeasibility(inputsFromMatch(m)));
  const potentialMWh = top5.reduce((s, f) => s + f.usefulMWh, 0);
  const potentialCO2 = top5.reduce((s, f) => s + f.co2t, 0);
  const activeHotspots = state.hotspots.filter((h) => h.status === 'unverified' || h.status === 'investigating').length;

  // ---- things that need a decision
  const now = Date.now();
  const scopeSrc = new Set((facility ? mySources : state.sources).map((s) => s.id));
  const overdue = (state.maintenance ?? []).filter((t) => (!facility || t.facilityId === facility.id || (t.sourceId && scopeSrc.has(t.sourceId))) && taskStatus(t, now).status === 'overdue');
  const upcoming = (state.outages ?? []).filter((o) => scopeSrc.has(o.sourceId) && +new Date(o.start) > now && +new Date(o.start) < now + 30 * DAY);
  const pendingRegs = (state.registrations ?? []).filter((r) => r.status === 'pending');
  const unreadMsgs = state.conversations.filter((c) => facility && c.facilityIds.includes(facility.id) && c.unreadFor.includes(facility.id)).length
    + state.connections.filter((c) => c.status === 'pending' && c.toFacilityId === facility?.id).length;
  const myConnections = state.connections.filter((c) => facility && (c.toFacilityId === facility.id || c.fromFacilityId === facility.id) && c.status === 'accepted').length;

  const attention: { icon: ReactNode; tone: string; title: string; sub: string; route: AppRoute; cta: string }[] = [
    ...(overdue.length ? [{ icon: <LuWrench />, tone: 'text-red-300 bg-red-500/10', title: `${overdue.length} maintenance task${overdue.length > 1 ? 's' : ''} overdue`, sub: overdue.slice(0, 2).map((t) => t.asset).join(' · '), route: 'maintenance' as AppRoute, cta: 'Review' }] : []),
    ...(upcoming.length ? [{ icon: <LuCalendarClock />, tone: 'text-amber-300 bg-amber-500/10', title: `${upcoming.length} planned shutdown${upcoming.length > 1 ? 's' : ''} in the next 30 days`, sub: 'Buyers may need back-up heat', route: 'shutdowns' as AppRoute, cta: 'Plan' }] : []),
    ...(pendingRegs.length ? [{ icon: <LuShieldAlert />, tone: 'text-violet-300 bg-violet-500/10', title: `${pendingRegs.length} registration${pendingRegs.length > 1 ? 's' : ''} awaiting checks`, sub: 'GSTIN, pollution report and heat-claim checks', route: 'verify' as AppRoute, cta: 'Check' }] : []),
    ...(unreadMsgs ? [{ icon: <LuMessageSquare />, tone: 'text-cool-300 bg-cool-400/10', title: `${unreadMsgs} unread message${unreadMsgs > 1 ? 's' : ''} or request${unreadMsgs > 1 ? 's' : ''}`, sub: 'From potential heat partners', route: 'messages' as AppRoute, cta: 'Open' }] : []),
  ];

  // ---- the three-step path
  const steps = [
    { n: 1, t: 'Register your heat', d: mySources.length || myDemands.length ? `${mySources.length + myDemands.length} stream${mySources.length + myDemands.length === 1 ? '' : 's'} registered` : 'Add a source or a demand', done: mySources.length + myDemands.length > 0, route: (canSupply(user) ? 'sources' : 'consumers') as AppRoute },
    { n: 2, t: 'Find a match', d: viable.length ? `${viable.length} viable · best ${viable[0].score}/100` : 'Run the matching engine', done: viable.length > 0, route: 'matching' as AppRoute },
    { n: 3, t: 'Check & connect', d: myConnections ? `${myConnections} partner${myConnections === 1 ? '' : 's'} connected` : 'Engineering check, then message', done: myConnections > 0, route: 'engineering' as AppRoute },
  ];
  const nextStep = steps.find((s) => !s.done) ?? steps[2];

  // ---- one or two numbers per module
  const modStats: Record<string, { v: ReactNode; l: string }[]> = {
    discover: [{ v: state.sources.length, l: 'heat sources' }, { v: activeHotspots, l: 'hotspots to check' }],
    plan: [{ v: viable.length, l: 'viable matches' }, { v: viable[0]?.score ?? '—', l: 'best score' }],
    operate: [{ v: overdue.length, l: 'tasks overdue' }, { v: upcoming.length, l: 'shutdowns (30 d)' }],
    trust: [{ v: pendingRegs.length, l: 'registrations to check' }, { v: unreadMsgs, l: 'unread' }],
    reports: [{ v: state.reports.length, l: 'saved reports' }, { v: fmt(potentialCO2), l: 't CO₂/yr avoidable' }],
  };

  return (
    <>
      <PageHeader eyebrow={roleLabel[user!.role]} title={`Good to see you, ${user!.name.split(' ')[0]}`}
        subtitle={facility ? <><span className="text-white">{facility.name}</span> · {facility.industry}</> : 'Region-wide view of the Varuna Industrial Corridor (fictional demo region).'}
        actions={<>
          {canSupply(user) && <Button onClick={() => go('sources', { register: true })}><LuPlus /> Add heat source</Button>}
          {!canSupply(user) && canConsume(user) && <Button onClick={() => go('consumers', { register: true })}><LuPlus /> Add heat demand</Button>}
          <Button variant="primary" onClick={() => go('matching', mySources[0] ? { autoRun: true, matchSourceId: mySources[0].id } : myDemands[0] ? { autoRun: true, matchDemandId: myDemands[0].id } : {})}><LuRadar /> Find matches</Button>
        </>} />

      {user?.id === 'u-arjun' && (
        <Notice tone="cool" className="mb-5" icon={<LuPlay />}>
          New here? <button className="underline cursor-pointer font-medium" onClick={() => { try { sessionStorage.setItem('hb-tour', '0'); } catch { /* ignore */ } window.dispatchEvent(new Event('hb-tour')); }}>Start the guided demo</button> — it walks the whole story in 2 minutes.
        </Notice>
      )}

      {/* 1 · the path */}
      <section aria-labelledby="path-h" className="panel p-4 sm:p-5 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <h2 id="path-h" className="font-display text-base font-semibold text-white">Your path</h2>
          <Button size="sm" variant="primary" onClick={() => go(nextStep.route)}>{nextStep.done ? 'Continue' : 'Up next'}: {nextStep.t} <LuArrowRight /></Button>
        </div>
        <ol className="grid sm:grid-cols-3 gap-2">
          {steps.map((s) => (
            <li key={s.n}>
              <button onClick={() => go(s.route)} className={`w-full h-full text-left flex items-center gap-3 p-3 rounded-xl border transition cursor-pointer ${s === nextStep && !s.done ? 'border-heat-400/60 bg-heat-500/[.07]' : 'border-ink-600/60 hover:border-ink-500'}`}>
                <span className={`w-9 h-9 rounded-full grid place-items-center shrink-0 text-sm font-bold ${s.done ? 'bg-emerald-500/20 text-emerald-300' : 'bg-ink-700 text-slate-200'}`} aria-hidden>{s.done ? <LuCheck /> : s.n}</span>
                <span className="min-w-0"><span className="block text-sm text-white font-medium">{s.t}</span><span className="block text-xs text-slate-400 truncate">{s.d}</span></span>
                <span className="sr-only">{s.done ? '(done)' : '(to do)'}</span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      {/* 2 · headline numbers */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 mt-4">
        <Stat icon={<LuFlame />} label={facility ? 'Your heat streams' : 'Heat streams'} value={facility ? mySources.length + myDemands.length : state.sources.length} unit={facility ? `${mySources.length} source · ${myDemands.length} demand` : 'sources'} tag={<DataTag kind="demo" />} />
        <Stat icon={<LuRadar />} accent="cool" label="Viable matches" value={viable.length} unit={`of ${mine.length} screened`} tag={<DataTag kind="simulated" />} />
        <Stat icon={<LuLeaf />} accent="green" label="Recoverable heat (top 5)" value={fmt(potentialMWh / 1000, 1)} unit="GWh/yr" tag={<DataTag kind="estimated" />} hint={`≈ ${fmt(potentialCO2)} t CO₂/yr avoided`} />
        <Stat icon={<LuSatellite />} accent="violet" label="Hotspots to investigate" value={activeHotspots} unit="in region" tag={<DataTag kind="simulated" />} />
      </div>

      {/* 3 · modules */}
      <h2 className="font-display text-base font-semibold text-white mt-7 mb-3">Modules</h2>
      <div className="grid sm:grid-cols-2 xl:grid-cols-5 gap-3">
        {MODULES.map((m, i) => (
          <div key={m.id} className="panel p-4 flex flex-col">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl grid place-items-center bg-heat-400/15 text-heat-300 text-lg shrink-0" aria-hidden>{m.icon}</span>
              <span className="min-w-0"><span className="block text-sm font-semibold text-white"><span className="text-slate-500 mr-1">{i + 1}</span>{m.label}</span><span className="block text-xs text-slate-400">{m.blurb}</span></span>
            </div>
            <dl className="grid grid-cols-2 gap-2 mt-3">
              {modStats[m.id].map((x) => (
                <div key={x.l} className="rounded-lg bg-ink-900/70 px-2.5 py-2"><dd className="font-display text-lg text-white tabular leading-none">{x.v}</dd><dt className="text-[11px] text-slate-400 mt-1 leading-tight">{x.l}</dt></div>
              ))}
            </dl>
            <ul className="mt-3 space-y-0.5 flex-1">
              {m.items.map((it) => (
                <li key={it.id}><button onClick={() => go(it.id)} className="w-full min-h-9 flex items-center gap-2 px-2 rounded-lg text-[13px] text-slate-300 hover:text-white hover:bg-ink-700/60 cursor-pointer text-left">
                  <span className="text-slate-500 shrink-0" aria-hidden>{it.icon}</span><span className="truncate">{it.label}</span></button></li>
              ))}
            </ul>
            <Button size="sm" variant="outline" className="mt-3 w-full" onClick={() => go(m.items[0].id)}>Open {m.label} <LuArrowRight /></Button>
          </div>
        ))}
      </div>

      {/* 4 · today */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-7">
        <Card className="min-w-0" title="Needs your attention" subtitle={attention.length ? `${attention.length} item${attention.length > 1 ? 's' : ''}` : undefined}>
          {attention.length === 0 ? (
            <div className="flex items-center gap-2 text-sm text-emerald-300 py-6 justify-center"><LuCircleCheck /> All clear — nothing needs a decision right now.</div>
          ) : (
            <ul className="space-y-2">
              {attention.map((a) => (
                <li key={a.title} className="flex items-center gap-3 p-2.5 rounded-xl border border-ink-600/50">
                  <span className={`w-9 h-9 rounded-lg grid place-items-center shrink-0 ${a.tone}`} aria-hidden>{a.icon}</span>
                  <span className="min-w-0 flex-1"><span className="block text-sm text-white">{a.title}</span><span className="block text-xs text-slate-400 truncate">{a.sub}</span></span>
                  <Button size="sm" onClick={() => go(a.route)} aria-label={`${a.cta}: ${a.title}`}>{a.cta}</Button>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="min-w-0" title="Top matches" subtitle="Simulated screening results" action={<Button size="sm" variant="ghost" onClick={() => go('matching')}>See all <LuArrowRight /></Button>}>
          {viable.length === 0 ? (
            <div className="text-sm text-slate-400 py-6 text-center">No viable matches yet. Register a stream with temperature, power and schedule to start.</div>
          ) : (
            <ul className="space-y-1">
              {viable.slice(0, 3).map((m) => {
                const other = facility?.id === m.supplier.id ? m.consumer : m.supplier;
                return (
                  <li key={m.sourceId + m.demandId}>
                    <button onClick={() => go('matching', { matchSourceId: m.sourceId, matchDemandId: m.demandId, matchMode: facility?.id === m.consumer.id ? 'demand' : 'source', autoRun: true, openDetail: true })} className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-ink-700/50 text-left cursor-pointer">
                      <ScoreRing score={m.score} size={44} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm text-white truncate">{other.name}</span>
                        <span className="block text-xs text-slate-400 truncate">{m.source.type} → {m.demand.category}</span>
                      </span>
                      <span className="text-right shrink-0"><span className="block text-xs text-slate-300 tabular">{m.distanceKm.toFixed(1)} km</span><Badge tone={m.verdict === 'strong' ? 'cool' : 'amber'}>{verdictLabel[m.verdict]}</Badge></span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
