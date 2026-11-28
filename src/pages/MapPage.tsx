import { useMemo, useState } from 'react';
import { LuRadar, LuSatellite, LuFlame, LuFactory, LuArrowRight } from 'react-icons/lu';
import { useApp } from '../lib/store';
import { Badge, Button, Card, DataTag, PageHeader, ScoreRing } from '../components/ui';
import { ALL_LAYERS, NetworkMap, facilityRole, type Layers, type MapSel } from '../components/NetworkMap';
import { MatchDetail } from './Matching';
import { allMatches, verdictLabel, type MatchResult } from '../lib/matching';
import { distanceKm, fmt, fmtDate } from '../lib/util';
import { INDUSTRIES } from './Sources';

export default function MapPage() {
  const { state, intent, go } = useApp();
  const focusId = intent.mapFocus;
  const initialSel: MapSel = focusId ? (focusId.startsWith('c-') ? { kind: 'cluster', id: focusId } : focusId.startsWith('h-') ? { kind: 'hotspot', id: focusId } : { kind: 'facility', id: focusId }) : null;
  const [sel, setSel] = useState<MapSel>(initialSel);
  const [layers, setLayers] = useState<Layers>(ALL_LAYERS);
  const [ind, setInd] = useState('all');
  const [detail, setDetail] = useState<MatchResult | null>(null);
  const matches = useMemo(() => allMatches(state.sources, state.demands, state.facilities), [state.sources, state.demands, state.facilities]);
  const facilities = ind === 'all' ? state.facilities : state.facilities.filter((f) => f.industry === ind);
  const shownMatches = matches.filter((m) => facilities.includes(m.supplier) && facilities.includes(m.consumer));
  const focusObj = initialSel ? (initialSel.kind === 'cluster' ? state.clusters.find((c) => c.id === initialSel.id) : initialSel.kind === 'hotspot' ? state.hotspots.find((h) => h.id === initialSel.id) : state.facilities.find((f) => f.id === initialSel.id)) ?? null : null;

  const f = sel?.kind === 'facility' ? state.facilities.find((x) => x.id === sel.id) : null;
  const h = sel?.kind === 'hotspot' ? state.hotspots.find((x) => x.id === sel.id) : null;
  const c = sel?.kind === 'cluster' ? state.clusters.find((x) => x.id === sel.id) : null;
  const fMatches = f ? matches.filter((m) => (m.supplier.id === f.id || m.consumer.id === f.id) && (m.verdict === 'strong' || m.verdict === 'possible' || m.verdict === 'weak')).sort((a, b) => b.score - a.score) : [];
  const toggle = (k: keyof Layers) => setLayers((l) => ({ ...l, [k]: !l[k] }));
  const LAYER_LABELS: [keyof Layers, string, string][] = [['suppliers', 'Heat suppliers', 'bg-ember-500'], ['consumers', 'Heat consumers', 'bg-cool-400'], ['matches', 'Potential matches', 'bg-gradient-to-r from-ember-500 to-cool-400'], ['clusters', 'Industrial clusters', 'border border-dashed border-amber-600'], ['hotspots', 'Satellite hotspots (sim.)', 'bg-red-500 rotate-45'], ['unverified', 'Unverified facilities', 'border border-dashed border-slate-400']];

  return (
    <>
      <PageHeader eyebrow="Network" title="Industrial Network Map" subtitle="Suppliers, consumers, screened matches, clusters and simulated hotspots across the demo region."
        actions={<Badge tone="amber" className="!text-xs !py-1">Schematic map of a fictional region — not real geography</Badge>} />
      <div className="flex flex-wrap gap-2 mb-3">
        {LAYER_LABELS.map(([k, l, dot]) => (
          <button key={k} onClick={() => toggle(k)} aria-pressed={layers[k]} className={`flex items-center gap-2 h-8 px-3 rounded-full border text-xs transition cursor-pointer ${layers[k] ? 'border-ink-500 bg-ink-800 text-white' : 'border-ink-700 text-slate-500'}`}>
            <i className={`w-2.5 h-2.5 rounded-full ${dot} ${layers[k] ? '' : 'opacity-30'}`} />{l}
          </button>))}
        <select className="input !w-auto !h-8 !py-0 !text-xs ml-auto" value={ind} onChange={(e) => setInd(e.target.value)} aria-label="Filter by industry"><option value="all">All industries</option>{INDUSTRIES.map((i) => <option key={i}>{i}</option>)}</select>
      </div>
      <div className="grid xl:grid-cols-[1fr_360px] gap-4">
        <NetworkMap height={600} facilities={facilities} sources={state.sources} demands={state.demands} hotspots={state.hotspots} clusters={state.clusters} matches={shownMatches} layers={layers} selected={sel} onSelect={setSel} focus={focusObj} />
        <Card title={f ? f.name : h ? h.name : c ? c.name : 'Select a marker'} action={f ? <DataTag kind={f.verification} /> : h ? <DataTag kind="simulated" /> : c ? <DataTag kind="simulated" /> : null}>
          {f ? (() => {
            const role = facilityRole(f, state.sources, state.demands);
            const srcs = state.sources.filter((s) => s.facilityId === f.id), dems = state.demands.filter((d) => d.facilityId === f.id);
            return (
              <div className="space-y-4 text-sm">
                <div><div className="text-slate-400">{f.industry} · {role === 'both' ? 'Supplier & consumer' : role === 'supplier' ? 'Heat supplier' : role === 'consumer' ? 'Heat consumer' : 'No streams registered'}</div><div className="text-xs text-slate-500 mt-1">{f.address} · grid {f.x} E / {f.y} N</div></div>
                {srcs.map((s) => <div key={s.id} className="rounded-lg bg-ink-900 p-3"><div className="flex items-center gap-2 text-heat-300 text-xs"><LuFlame /> Source</div><div className="text-white mt-1">{s.label}</div><div className="text-xs text-slate-400 mt-0.5">{fmt(s.tempC)} °C · {s.powerKW != null ? `${fmt(s.powerKW)} kW` : 'power unknown'} · {s.type}</div></div>)}
                {dems.map((d) => <div key={d.id} className="rounded-lg bg-ink-900 p-3"><div className="flex items-center gap-2 text-cool-300 text-xs"><LuFactory /> Demand</div><div className="text-white mt-1">{d.process}</div><div className="text-xs text-slate-400 mt-0.5">{fmt(d.tempC)} °C · {d.powerKW != null ? `${fmt(d.powerKW)} kW` : 'power unknown'}</div></div>)}
                <div>
                  <div className="text-xs text-slate-500 mb-2">Potential matches <span className="text-violet-300">(simulated)</span></div>
                  {fMatches.length === 0 ? <p className="text-slate-400 text-xs">No scored matches.</p> : <ul className="space-y-1.5">{fMatches.slice(0, 5).map((m) => { const o = m.supplier.id === f.id ? m.consumer : m.supplier; return (
                    <li key={m.sourceId + m.demandId}><button onClick={() => setDetail(m)} className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-ink-700/50 text-left cursor-pointer"><ScoreRing score={m.score} size={36} /><span className="min-w-0 flex-1"><span className="block text-white text-xs truncate">{o.name}</span><span className="block text-[11px] text-slate-500">{m.distanceKm.toFixed(1)} km · {verdictLabel[m.verdict]}</span></span><LuArrowRight className="text-slate-500" /></button></li>); })}</ul>}
                </div>
                <div className="flex flex-wrap gap-2">
                  {srcs[0] && <Button size="sm" variant="primary" onClick={() => go('matching', { matchSourceId: srcs[0].id, autoRun: true })}><LuRadar /> Match source</Button>}
                  {dems[0] && <Button size="sm" variant="cool" onClick={() => go('matching', { matchDemandId: dems[0].id, autoRun: true })}><LuRadar /> Match demand</Button>}
                </div>
              </div>
            );
          })() : h ? (
            <div className="space-y-3 text-sm">
              <p className="text-slate-400">{h.notes}</p>
              <dl className="grid grid-cols-2 gap-3"><div><dt className="text-xs text-slate-500">Anomaly</dt><dd className="text-white">+{h.anomalyK} K</dd></div><div><dt className="text-xs text-slate-500">Observed</dt><dd className="text-white">{fmtDate(h.observed)}</dd></div><div><dt className="text-xs text-slate-500">Confidence</dt><dd className="text-white capitalize">{h.confidence}</dd></div><div><dt className="text-xs text-slate-500">Status</dt><dd className="text-white capitalize">{h.status}</dd></div></dl>
              <p className="text-[11px] text-slate-500">{h.source}. Not a heat measurement.</p>
              <Button size="sm" onClick={() => go('satellite', { hotspotId: h.id })}><LuSatellite /> Investigate in Satellite Intelligence</Button>
            </div>
          ) : c ? (
            <div className="space-y-2 text-sm">
              <div className="text-slate-300">{c.dominant} · {c.facilityCount} mapped footprints · radius ≈ {c.r} km</div>
              <div className="text-xs text-slate-500">Registered here: {state.facilities.filter((x) => distanceKm(x, c) <= c.r).map((x) => x.name).join(', ') || 'none'}</div>
              <div className="text-[11px] text-slate-500">{c.source} · updated {fmtDate(c.updated)} · confidence {c.confidence}</div>
              <Button size="sm" onClick={() => go('satellite')}><LuSatellite /> Satellite Intelligence</Button>
            </div>
          ) : (
            <div className="text-sm text-slate-400 space-y-3">
              <p>Click any marker to see facility details, heat data, verification status and potential matches. Drag to pan, scroll or use the buttons to zoom.</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-ink-900 p-3"><div className="text-slate-500">Facilities</div><div className="text-white text-lg font-display">{state.facilities.length}</div></div>
                <div className="rounded-lg bg-ink-900 p-3"><div className="text-slate-500">Viable links</div><div className="text-white text-lg font-display">{matches.filter((m) => m.verdict === 'strong' || m.verdict === 'possible').length}</div></div>
              </div>
            </div>
          )}
        </Card>
      </div>
      <MatchDetail m={detail} onClose={() => setDetail(null)} />
    </>
  );
}
