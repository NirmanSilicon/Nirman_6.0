import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { LuRoute, LuRadar, LuBookmark, LuBookmarkCheck, LuSend, LuCalculator, LuFileText, LuCircleCheck, LuCircleX, LuTriangleAlert, LuCircleHelp, LuListChecks, LuChevronDown, LuInfo, LuMapPin, LuThermometer, LuZap, LuClock, LuRuler } from 'react-icons/lu';
import { useApp } from '../lib/store';
import { Badge, Bar, Button, Card, EmptyState, Field, Modal, Notice, PageHeader, ScoreRing, Skeleton, Tabs } from '../components/ui';
import { FactorRadar, OpportunityRadar } from '../components/charts';
import { ENGINE, evaluatePair, matchesForDemand, matchesForSource, verdictLabel, type MatchResult } from '../lib/matching';
import { inputsFromMatch } from '../lib/feasibility';
import { maybeAutoAccept, sendConnectionRequest } from '../lib/actions';
import { bearingDeg, fmt, nowISO } from '../lib/util';
import { HeatGradeCard, ReliabilityCard, EngineeringMini } from '../components/FeatureCards';
import { INDUSTRIES } from './Sources';

type Mode = 'source' | 'demand';
const key = (m: MatchResult) => m.sourceId + '|' + m.demandId;

export function MatchDetail({ m, onClose }: { m: MatchResult | null; onClose: () => void }) {
  const { go, state, user, facility, update, toast } = useApp();
  const [connect, setConnect] = useState(false);
  if (!m) return null;
  const saved = state.savedMatches.some((s) => s.userId === user?.id && s.sourceId === m.sourceId && s.demandId === m.demandId);
  const party = facility && (facility.id === m.supplier.id || facility.id === m.consumer.id);
  const scored = m.verdict !== 'rejected' && m.verdict !== 'incomplete';
  const toggleSave = () => {
    update((s) => ({ ...s, savedMatches: saved ? s.savedMatches.filter((x) => !(x.userId === user!.id && x.sourceId === m.sourceId && x.demandId === m.demandId)) : [...s.savedMatches, { userId: user!.id, sourceId: m.sourceId, demandId: m.demandId, savedAt: nowISO() }] }));
    toast(saved ? 'Removed from saved matches' : 'Match saved', saved ? 'info' : 'ok');
  };
  return (
    <>
      <Modal open={!!m} onClose={onClose} wide="xl" title={<span className="flex items-center gap-2 flex-wrap">Compatibility analysis <Badge tone="violet">Simulated demo result</Badge></span>}
        footer={<>
          <Button variant="ghost" onClick={toggleSave}>{saved ? <><LuBookmarkCheck /> Saved</> : <><LuBookmark /> Save match</>}</Button>
          <Button onClick={() => go('reports', { report: { sourceId: m.sourceId, demandId: m.demandId } })}><LuFileText /> Generate report</Button>
          {scored && <Button onClick={() => go('infrastructure', { infra: { sourceId: m.sourceId, demandId: m.demandId } })}><LuRoute /> Plan infrastructure</Button>}
          {scored && <Button onClick={() => go('feasibility', { feasibility: { inputs: inputsFromMatch(m), sourceId: m.sourceId, demandId: m.demandId } })}><LuCalculator /> Calculate feasibility</Button>}
          {party && <Button variant="primary" onClick={() => setConnect(true)}><LuSend /> Send connection request</Button>}
        </>}>
        <div className="grid lg:grid-cols-[1fr_300px] gap-6">
          <div>
            <div className="flex items-center gap-4">
              <ScoreRing score={m.score} size={76} muted={!scored} />
              <div className="min-w-0">
                <div className="text-xs text-slate-400">{m.source.type} → {m.demand.category}</div>
                <div className="font-display text-lg text-white leading-snug"><span className="text-heat-300">{m.supplier.name}</span> → <span className="text-cool-300">{m.consumer.name}</span></div>
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  <Badge tone={m.verdict === 'strong' ? 'cool' : m.verdict === 'possible' ? 'amber' : m.verdict === 'weak' ? 'heat' : 'red'}>{verdictLabel[m.verdict]}</Badge>
                  <Badge tone="slate"><LuRuler /> {m.distanceKm.toFixed(1)} km straight-line</Badge>
                </div>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 mt-5">
              <Metric icon={<LuThermometer />} label="Temperature compatibility" a={`${fmt(m.source.tempC)} °C source`} b={`${fmt(m.demand.tempC)} °C needed`} c={m.deliveredTempC != null ? `≈ ${Math.round(m.deliveredTempC)} °C deliverable after ${ENGINE.approachK[m.source.medium]} K approach + transport drop` : 'Not computable'} ok={m.deliveredTempC != null && m.demand.tempC != null && m.deliveredTempC >= m.demand.tempC} />
              <Metric icon={<LuZap />} label="Thermal power compatibility" a={`${fmt(m.source.powerKW)} kW available`} b={`${fmt(m.demand.powerKW)} kW needed`} c={m.coverage != null ? `≈ ${fmt(m.deliveredPowerKW)} kW deliverable · ${Math.round(m.coverage * 100)} % coverage` : 'Missing power data'} ok={(m.coverage ?? 0) >= ENGINE.minCoverage} />
              <Metric icon={<LuClock />} label="Schedule compatibility" a={`${m.source.hoursPerDay ?? '—'} h × ${m.source.daysPerYear ?? '—'} d supply`} b={`${m.demand.hoursPerDay ?? '—'} h × ${m.demand.daysPerYear ?? '—'} d demand`} c={m.scheduleOverlap != null ? `${Math.round(m.scheduleOverlap * 100)} % of demand hours covered (assumes coincident shifts)` : 'Missing schedule'} ok={(m.scheduleOverlap ?? 0) >= ENGINE.minScheduleOverlap} />
              <Metric icon={<LuMapPin />} label="Distance" a={`${m.distanceKm.toFixed(1)} km`} b={`limit ${ENGINE.maxDistanceKm} km`} c={`Assumed pipe route ≈ ${(m.distanceKm * 1.3).toFixed(1)} km · ≈ ${(ENGINE.pipeLossPerKm * m.distanceKm * 100).toFixed(0)} % heat loss`} ok={m.distanceKm <= ENGINE.maxDistanceKm} />
            </div>

            <div className="grid md:grid-cols-2 gap-3 mt-3">
              <HeatGradeCard source={m.source} demand={m.demand} distanceKm={m.distanceKm} />
              <ReliabilityCard source={m.source} facility={m.supplier} demand={m.demand} />
            </div>
            <EngineeringMini m={m} />

            {m.rejections.length > 0 && (
              <div className="mt-5 rounded-xl border border-red-500/40 bg-red-500/[.06] p-4">
                <div className="flex items-center gap-2 text-red-300 font-medium text-sm"><LuCircleX /> Rejected by the screening engine</div>
                <ul className="mt-2 space-y-1.5 text-sm text-red-100/90">{m.rejections.map((r) => <li key={r}>• {r}</li>)}</ul>
                {m.heatPumpNote && <p className="mt-2 text-xs text-amber-200">{m.heatPumpNote}</p>}
              </div>
            )}
            <div className="grid md:grid-cols-2 gap-4 mt-5">
              <List title="Why it matches" icon={<LuCircleCheck className="text-emerald-400" />} items={m.reasons} empty="No positive factors identified." />
              <List title="What makes it unsuitable or risky" icon={<LuTriangleAlert className="text-amber-400" />} items={m.concerns} empty="No major concerns flagged at screening level." />
              <List title="Information still missing" icon={<LuCircleHelp className="text-violet-300" />} items={m.missing} empty="—" />
              <List title="Technical checks required" icon={<LuListChecks className="text-cool-300" />} items={m.checks} empty="—" />
            </div>
          </div>
          <div className="space-y-4">
            <div className="panel !bg-ink-900 p-4">
              <div className="text-xs text-slate-400 mb-2">Score breakdown</div>
              {m.factors.length ? <>
                <FactorRadar factors={m.factors} />
                <div className="space-y-2.5 mt-3">
                  {m.factors.map((f) => (
                    <div key={f.key}><div className="flex justify-between text-xs"><span className="text-slate-300">{f.label}</span><span className="text-slate-400 tabular">{f.score.toFixed(1)}/{f.max}</span></div>
                      <Bar value={f.score} max={f.max} tone={f.score / f.max > 0.7 ? 'cool' : 'heat'} /><div className="text-[10px] text-slate-500 mt-0.5">{f.note}</div></div>))}
                  {m.multipliers.map((x) => <div key={x.label} className="text-[11px] text-amber-300">× {x.factor} — {x.label}</div>)}
                </div>
              </> : <p className="text-sm text-slate-400">Not scored: {m.verdict === 'incomplete' ? 'critical data missing.' : 'failed a hard technical gate.'}</p>}
            </div>
            <Notice tone="violet">Screening heuristic v0.3 on fictional data. A high score means “worth investigating”, not “feasible”.</Notice>
          </div>
        </div>
      </Modal>
      <ConnectModal open={connect} onClose={() => setConnect(false)} m={m} />
    </>
  );
}

function Metric({ icon, label, a, b, c, ok }: { icon: ReactNode; label: string; a: string; b: string; c: string; ok: boolean }) {
  return (
    <div className={`rounded-xl border p-3.5 ${ok ? 'border-ink-600/70 bg-ink-900' : 'border-red-500/30 bg-red-500/[.04]'}`}>
      <div className="flex items-center justify-between text-xs text-slate-400"><span className="flex items-center gap-1.5">{icon}{label}</span>{ok ? <LuCircleCheck className="text-emerald-400" /> : <LuCircleX className="text-red-400" />}</div>
      <div className="flex justify-between mt-2 text-sm"><span className="text-heat-300">{a}</span><span className="text-cool-300">{b}</span></div>
      <div className="text-[11px] text-slate-500 mt-1">{c}</div>
    </div>
  );
}
function List({ title, icon, items, empty }: { title: string; icon: ReactNode; items: string[]; empty: string }) {
  return (
    <div><div className="flex items-center gap-2 text-sm text-white font-medium mb-2">{icon}{title}</div>
      {items.length ? <ul className="space-y-1.5 text-[13px] text-slate-300">{items.map((x) => <li key={x} className="flex gap-2"><span className="text-slate-600">–</span>{x}</li>)}</ul> : <p className="text-[13px] text-slate-500">{empty}</p>}</div>
  );
}

export function ConnectModal({ open, onClose, m }: { open: boolean; onClose: () => void; m: MatchResult }) {
  const { state, user, facility, update, toast, go } = useApp();
  const target = facility?.id === m.supplier.id ? m.consumer : m.supplier;
  const [msg, setMsg] = useState('');
  useEffect(() => { if (open) setMsg(`Hello ${target.contactName.split(' ')[0]} — HEATBRIDGE screened ${m.source.label.toLowerCase()} against ${m.demand.process.toLowerCase()} at ${m.score}/100 (preliminary). Would your team be open to an exploratory call and sharing basic load data?`); }, [open, m, target]);
  const existing = state.connections.find((c) => c.status !== 'rejected' && ((c.fromFacilityId === facility?.id && c.toFacilityId === target.id) || (c.toFacilityId === facility?.id && c.fromFacilityId === target.id)));
  const send = () => {
    if (msg.trim().length < 10) { toast('Write a short message (10+ characters)', 'err'); return; }
    const id = sendConnectionRequest(update, { fromUserId: user!.id, fromFacilityId: facility?.id ?? null, toFacilityId: target.id, sourceId: m.sourceId, demandId: m.demandId, score: m.verdict === 'rejected' ? null : m.score, message: msg.trim() });
    maybeAutoAccept(update, state, id, target.id);
    toast(`Connection request sent to ${target.name}`);
    onClose(); go('messages', { awaitConnectionId: id });
  };
  return (
    <Modal open={open} onClose={onClose} title={`Connect with ${target.name}`} footer={existing ? <><Button onClick={onClose}>Close</Button><Button variant="primary" onClick={() => go('messages', existing.conversationId ? { conversationId: existing.conversationId } : {})}>Open in Messages</Button></> : <><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={send}><LuSend /> Send request</Button></>}>
      {existing ? <Notice tone="cool">You already have a {existing.status} connection with {target.name}.</Notice> : <>
        <p className="text-sm text-slate-400 mb-3">They will see the match summary and your message. Contact details are shared only after they accept.</p>
        <Field label="Message"><textarea className="input min-h-[120px]" value={msg} onChange={(e) => setMsg(e.target.value)} /></Field>
        {!state.users.some((u) => u.facilityId === target.id && !u.demo) && <Notice tone="violet" className="mt-3">{target.name} is a fictional demo facility; its response will be simulated.</Notice>}
      </>}
    </Modal>
  );
}

export default function Matching() {
  const { state, user, facility, intent, update, toast } = useApp();
  const mySources = state.sources.filter((s) => s.facilityId === facility?.id);
  const myDemands = state.demands.filter((d) => d.facilityId === facility?.id);
  const initialMode: Mode = intent.matchDemandId && !intent.matchSourceId ? 'demand' : intent.matchSourceId ? 'source' : mySources.length || !myDemands.length ? 'source' : 'demand';
  const [mode, setMode] = useState<Mode>(initialMode);
  const [sourceId, setSourceId] = useState(intent.matchSourceId ?? mySources[0]?.id ?? state.sources[0]?.id ?? '');
  const [demandId, setDemandId] = useState((!intent.matchSourceId && intent.matchDemandId) || myDemands[0]?.id || state.demands[0]?.id || '');
  const [status, setStatus] = useState<'idle' | 'loading' | 'done'>('idle');
  const [results, setResults] = useState<MatchResult[]>([]);
  const [sort, setSort] = useState<'score' | 'distance'>('score');
  const [ind, setInd] = useState('all');
  const [tMin, setTMin] = useState(''); const [tMax, setTMax] = useState(''); const [pMin, setPMin] = useState('');
  const [showRej, setShowRej] = useState(false);
  const [detail, setDetail] = useState<MatchResult | null>(null);
  const [connectFor, setConnectFor] = useState<MatchResult | null>(null);
  const [tab, setTab] = useState<'results' | 'saved'>('results');
  const [selRadar, setSelRadar] = useState<string | null>(null);
  const [howOpen, setHowOpen] = useState(false);

  const run = (m = mode, sid = sourceId, did = demandId, openKey?: string) => {
    setStatus('loading'); setTab('results');
    window.setTimeout(() => {
      const src = state.sources.find((s) => s.id === sid), dem = state.demands.find((d) => d.id === did);
      const r = m === 'source' ? (src ? matchesForSource(src, state.demands, state.facilities) : []) : dem ? matchesForDemand(dem, state.sources, state.facilities) : [];
      setResults(r); setStatus('done');
      if (openKey) { const hit = r.find((x) => key(x) === openKey); if (hit) setDetail(hit); }
    }, 850);
  };
  useEffect(() => {
    if (!intent.autoRun) return;
    const m: Mode = intent.matchMode ?? (intent.matchSourceId ? 'source' : intent.matchDemandId ? 'demand' : mode);
    const sid = intent.matchSourceId ?? sourceId, did = intent.matchDemandId ?? demandId;
    setMode(m); setSourceId(sid); setDemandId(did);
    run(m, sid, did, intent.openDetail && intent.matchSourceId && intent.matchDemandId ? `${sid}|${did}` : undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intent]);

  const viewed = useMemo(() => {
    let r = results.filter((x) => x.verdict !== 'rejected');
    const other = (x: MatchResult) => (mode === 'source' ? x.consumer : x.supplier);
    if (ind !== 'all') r = r.filter((x) => other(x).industry === ind);
    const temp = (x: MatchResult) => (mode === 'source' ? x.demand.tempC : x.source.tempC) ?? 0;
    if (tMin) r = r.filter((x) => temp(x) >= Number(tMin));
    if (tMax) r = r.filter((x) => temp(x) <= Number(tMax));
    const pw = (x: MatchResult) => (mode === 'source' ? x.demand.powerKW : x.source.powerKW) ?? 0;
    if (pMin) r = r.filter((x) => pw(x) >= Number(pMin));
    return r.sort((a, b) => (sort === 'score' ? b.score - a.score || a.distanceKm - b.distanceKm : a.distanceKm - b.distanceKm));
  }, [results, ind, tMin, tMax, pMin, sort, mode]);
  const rejected = results.filter((x) => x.verdict === 'rejected');
  const saved = state.savedMatches.filter((s) => s.userId === user?.id).map((s) => {
    const src = state.sources.find((x) => x.id === s.sourceId), dem = state.demands.find((x) => x.id === s.demandId);
    const a = state.facilities.find((f) => f.id === src?.facilityId), b = state.facilities.find((f) => f.id === dem?.facilityId);
    return src && dem && a && b ? evaluatePair(src, dem, a, b) : null;
  }).filter((x): x is MatchResult => !!x);

  const center = mode === 'source' ? state.facilities.find((f) => f.id === state.sources.find((s) => s.id === sourceId)?.facilityId) : state.facilities.find((f) => f.id === state.demands.find((d) => d.id === demandId)?.facilityId);
  const radarPts = results.map((m) => { const o = mode === 'source' ? m.consumer : m.supplier; return { id: key(m), bearing: center ? bearingDeg(center, o) : 0, km: m.distanceKm, score: m.score, label: o.name, rejected: m.verdict === 'rejected' || m.verdict === 'incomplete' }; });
  const isSaved = (m: MatchResult) => state.savedMatches.some((s) => s.userId === user?.id && s.sourceId === m.sourceId && s.demandId === m.demandId);
  const toggleSave = (m: MatchResult) => {
    const was = isSaved(m);
    update((s) => ({ ...s, savedMatches: was ? s.savedMatches.filter((x) => !(x.userId === user!.id && x.sourceId === m.sourceId && x.demandId === m.demandId)) : [...s.savedMatches, { userId: user!.id, sourceId: m.sourceId, demandId: m.demandId, savedAt: nowISO() }] }));
    toast(was ? 'Removed from saved' : 'Match saved', was ? 'info' : 'ok');
  };

  const Row = ({ m }: { m: MatchResult }) => {
    const o = mode === 'source' || tab === 'saved' ? m.consumer : m.supplier;
    const party = facility && (facility.id === m.supplier.id || facility.id === m.consumer.id);
    const incomplete = m.verdict === 'incomplete';
    return (
      <article className={`panel p-4 flex flex-col sm:flex-row gap-4 sm:items-center rise ${selRadar === key(m) ? '!border-cool-400/60' : ''}`}>
        <ScoreRing score={m.score} muted={incomplete} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap"><h3 className="text-white font-medium">{tab === 'saved' ? `${m.supplier.name} → ${m.consumer.name}` : o.name}</h3><Badge tone={m.verdict === 'strong' ? 'cool' : m.verdict === 'possible' ? 'amber' : m.verdict === 'weak' ? 'heat' : 'violet'}>{verdictLabel[m.verdict]}</Badge></div>
          <div className="text-xs text-slate-400 mt-0.5 truncate">{o.industry} · {mode === 'source' ? m.demand.process : m.source.label}</div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-slate-300">
            <span className="flex items-center gap-1"><LuRuler className="text-slate-500" />{m.distanceKm.toFixed(1)} km</span>
            <span className="flex items-center gap-1"><LuThermometer className="text-slate-500" />{fmt(m.source.tempC)} → {fmt(m.demand.tempC)} °C</span>
            <span className="flex items-center gap-1"><LuZap className="text-slate-500" />{m.coverage != null ? `${Math.min(100, Math.round(m.coverage * 100))} % coverage` : 'power unknown'}</span>
            <span className="flex items-center gap-1"><LuClock className="text-slate-500" />{m.scheduleOverlap != null ? `${Math.round(m.scheduleOverlap * 100)} % schedule` : 'schedule unknown'}</span>
          </div>
          {m.concerns[0] && !incomplete && <div className="text-[11px] text-amber-300/80 mt-1.5 truncate">⚠ {m.concerns[0]}</div>}
          {incomplete && <div className="text-[11px] text-violet-300 mt-1.5">Missing: {m.missing.slice(0, 2).join(', ')}</div>}
        </div>
        <div className="flex sm:flex-col gap-2 shrink-0">
          <Button size="sm" variant="primary" onClick={() => setDetail(m)}>View details</Button>
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={() => toggleSave(m)} aria-label={isSaved(m) ? 'Unsave' : 'Save'}>{isSaved(m) ? <LuBookmarkCheck className="text-heat-400" /> : <LuBookmark />}</Button>
            {party && !incomplete && <Button size="sm" variant="ghost" onClick={() => setConnectFor(m)}><LuSend /> Connect</Button>}
          </div>
        </div>
      </article>
    );
  };

  return (
    <>
      <PageHeader eyebrow="Matching engine" title="Smart Matching" subtitle="Screens every supplier–consumer pair with hard technical gates, then scores survivors out of 100 and explains the result."
        actions={<Badge tone="violet" className="!text-xs !py-1">Scores are simulated demo results on fictional data</Badge>} />
      <Card>
        <div className="grid lg:grid-cols-[auto_1fr_auto] gap-3 items-end">
          <Field label="Match from"><Tabs value={mode} onChange={(v) => { setMode(v); setStatus('idle'); }} tabs={[{ id: 'source', label: 'A heat source' }, { id: 'demand', label: 'A heat demand' }]} /></Field>
          {mode === 'source' ? (
            <Field label="Heat source"><select className="input" value={sourceId} onChange={(e) => { setSourceId(e.target.value); setStatus('idle'); }}>
              {state.sources.map((s) => { const f = state.facilities.find((x) => x.id === s.facilityId); return <option key={s.id} value={s.id}>{f?.id === facility?.id ? '★ ' : ''}{f?.name} — {s.label} ({fmt(s.tempC)} °C)</option>; })}
            </select></Field>
          ) : (
            <Field label="Heat demand"><select className="input" value={demandId} onChange={(e) => { setDemandId(e.target.value); setStatus('idle'); }}>
              {state.demands.map((d) => { const f = state.facilities.find((x) => x.id === d.facilityId); return <option key={d.id} value={d.id}>{f?.id === facility?.id ? '★ ' : ''}{f?.name} — {d.process} ({fmt(d.tempC)} °C)</option>; })}
            </select></Field>
          )}
          <Button variant="primary" size="lg" onClick={() => run()} disabled={status === 'loading'}><LuRadar className={status === 'loading' ? 'animate-spin' : ''} /> {status === 'loading' ? 'Screening…' : 'Find Matches'}</Button>
        </div>
        <button onClick={() => setHowOpen(!howOpen)} className="mt-3 text-xs text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"><LuInfo /> How the engine screens and scores <LuChevronDown className={howOpen ? 'rotate-180' : ''} /></button>
        {howOpen && (
          <div className="mt-3 grid md:grid-cols-2 gap-4 text-xs text-slate-300 rise">
            <div className="rounded-xl bg-ink-900 p-4"><div className="text-white font-medium mb-2">Hard gates (any failure = rejected)</div>
              <ul className="space-y-1 list-disc pl-4">
                <li>Straight-line distance ≤ {ENGINE.maxDistanceKm} km</li>
                <li>Delivered temperature = source − approach ({ENGINE.approachK.gas} K gas / {ENGINE.approachK.liquid} K liquid) − {ENGINE.transportDropKPerKm} K/km ≥ required</li>
                <li>Deliverable power ≥ {ENGINE.minCoverage * 100} % of demand (after reuse, exchanger effectiveness, {ENGINE.pipeLossPerKm * 100} %/km loss)</li>
                <li>Schedule overlap ≥ {ENGINE.minScheduleOverlap * 100} %; strict-continuity consumers reject intermittent sources</li>
                <li>Heat already fully reused, or toxic streams next to food processes</li>
              </ul></div>
            <div className="rounded-xl bg-ink-900 p-4"><div className="text-white font-medium mb-2">Score (0–100)</div>
              <ul className="space-y-1">{Object.entries(ENGINE.weights).map(([k, v]) => <li key={k} className="flex justify-between capitalize"><span>{k}</span><span className="tabular text-slate-400">{v} pts</span></li>)}</ul>
              <p className="mt-2 text-slate-400">Risk multipliers for hazardous areas, continuity mismatch and corrosive low-temperature gas; −2 pts per extra data gap. Similar temperatures alone never produce a match.</p></div>
          </div>
        )}
      </Card>

      <div className="flex items-center justify-between mt-6 mb-3 gap-3 flex-wrap">
        <Tabs value={tab} onChange={setTab} tabs={[{ id: 'results', label: `Results${status === 'done' ? ` (${viewed.length})` : ''}` }, { id: 'saved', label: `Saved (${saved.length})` }]} />
        {tab === 'results' && status === 'done' && (
          <div className="flex flex-wrap gap-2">
            <select className="input !w-auto !h-9 !py-0" value={sort} onChange={(e) => setSort(e.target.value as 'score' | 'distance')} aria-label="Sort"><option value="score">Sort: compatibility</option><option value="distance">Sort: distance</option></select>
            <select className="input !w-auto !h-9 !py-0" value={ind} onChange={(e) => setInd(e.target.value)} aria-label="Filter by industry"><option value="all">All industries</option>{INDUSTRIES.map((i) => <option key={i}>{i}</option>)}</select>
            <input className="input !w-24 !h-9 !py-0" placeholder="Min °C" value={tMin} onChange={(e) => setTMin(e.target.value.replace(/[^\d]/g, ''))} aria-label={`Minimum ${mode === 'source' ? 'required' : 'source'} temperature`} />
            <input className="input !w-24 !h-9 !py-0" placeholder="Max °C" value={tMax} onChange={(e) => setTMax(e.target.value.replace(/[^\d]/g, ''))} aria-label="Maximum temperature" />
            <input className="input !w-28 !h-9 !py-0" placeholder="Min kW" value={pMin} onChange={(e) => setPMin(e.target.value.replace(/[^\d]/g, ''))} aria-label="Minimum power" />
          </div>
        )}
      </div>

      {tab === 'saved' ? (
        saved.length === 0 ? <div className="panel"><EmptyState icon={<LuBookmark />} title="No saved matches" body="Save promising pairs from the results to compare them later." /></div>
          : <div className="space-y-3">{saved.map((m) => <Row key={key(m)} m={m} />)}</div>
      ) : status === 'idle' ? (
        <div className="panel"><EmptyState icon={<LuRadar />} title="Ready to screen" body={`Pick a ${mode === 'source' ? 'heat source' : 'heat demand'} and press Find Matches. Every ${mode === 'source' ? 'registered demand' : 'registered source'} in the network will be evaluated.`} action={<Button variant="primary" onClick={() => run()}>Find Matches</Button>} /></div>
      ) : status === 'loading' ? (
        <div className="grid lg:grid-cols-[360px_1fr] gap-4"><Skeleton className="h-[360px]" /><div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-[110px]" />)}</div></div>
      ) : (
        <div className="grid lg:grid-cols-[360px_1fr] gap-4 items-start">
          <Card title="Heat Opportunity Radar" subtitle={`Centred on ${center?.name ?? '—'} · rings every 5 km`} className="lg:sticky lg:top-2">
            <OpportunityRadar points={radarPts} centerLabel={center?.name.split(' ')[0] ?? ''} selected={selRadar} onSelect={(id) => { setSelRadar(id); const m = results.find((x) => key(x) === id); if (m) setDetail(m); }} />
            <div className="flex justify-center flex-wrap gap-3 text-[10px] text-slate-400 mt-2">
              <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-cool-400" />≥ 75</span><span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-heat-400" />55–74</span>
              <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-ember-500" />&lt; 55</span><span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-slate-600" />rejected / incomplete</span>
            </div>
            <p className="text-[10px] text-slate-500 text-center mt-2">Illustrative · simulated demo results</p>
          </Card>
          <div className="space-y-3">
            {viewed.length === 0 ? <div className="panel"><EmptyState icon={<LuRadar />} title="No candidates pass the screen" body={results.length ? 'Every pair was rejected or filtered out. See the rejected list below for reasons, or relax your filters.' : 'No counterparts registered yet.'} /></div>
              : viewed.map((m) => <Row key={key(m)} m={m} />)}
            {rejected.length > 0 && (
              <div className="panel">
                <button onClick={() => setShowRej(!showRej)} className="w-full flex items-center justify-between p-4 cursor-pointer">
                  <span className="flex items-center gap-2 text-sm text-white"><LuCircleX className="text-red-400" /> Rejected combinations ({rejected.length})</span>
                  <span className="text-xs text-slate-400 flex items-center gap-1">{showRej ? 'Hide' : 'Show'} reasons <LuChevronDown className={showRej ? 'rotate-180' : ''} /></span>
                </button>
                {showRej && <ul className="border-t border-ink-700/60 divide-y divide-ink-700/60">
                  {rejected.map((m) => { const o = mode === 'source' ? m.consumer : m.supplier; return (
                    <li key={key(m)} className="p-4 flex flex-col sm:flex-row gap-3 sm:items-start">
                      <div className="flex-1 min-w-0"><div className="text-sm text-slate-200">{o.name} <span className="text-slate-500">· {m.distanceKm.toFixed(1)} km · {mode === 'source' ? m.demand.process : m.source.label}</span></div>
                        <ul className="text-xs text-red-200/80 mt-1 space-y-0.5">{m.rejections.map((r) => <li key={r}>• {r}</li>)}</ul>
                        {m.heatPumpNote && <div className="text-[11px] text-amber-300/80 mt-1">{m.heatPumpNote}</div>}</div>
                      <Button size="sm" variant="ghost" onClick={() => setDetail(m)}>Details</Button>
                    </li>); })}
                </ul>}
              </div>
            )}
          </div>
        </div>
      )}
      <MatchDetail m={detail} onClose={() => setDetail(null)} />
      {connectFor && <ConnectModal open={!!connectFor} onClose={() => setConnectFor(null)} m={connectFor} />}
    </>
  );
}
