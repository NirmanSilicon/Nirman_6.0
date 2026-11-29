import { useEffect, useMemo, useState } from 'react';
import { LuSatellite, LuScanLine, LuTriangleAlert, LuLayers, LuFlame, LuShieldCheck, LuCalendar, LuDatabase, LuMailPlus, LuMapPin, LuCircleCheck, LuSparkles, LuGauge } from 'react-icons/lu';
import { useApp } from '../lib/store';
import { Badge, Button, Card, DataTag, Field, Modal, Notice, PageHeader, Stat, Tabs } from '../components/ui';
import { NetworkMap, type MapSel } from '../components/NetworkMap';
import type { Cluster, Hotspot, HotspotStatus } from '../types';
import { SIM_SOURCE } from '../data/seed';
import { distanceKm, fmtDate, nowISO, uid } from '../lib/util';

const statusTone: Record<HotspotStatus, 'red' | 'amber' | 'green' | 'slate'> = { unverified: 'red', investigating: 'amber', matched: 'green', dismissed: 'slate' };
const statusLabel: Record<HotspotStatus, string> = { unverified: 'Unverified', investigating: 'Under investigation', matched: 'Matched to registered facility', dismissed: 'Dismissed' };
const confTone = { low: 'slate', medium: 'amber', high: 'cool' } as const;
const SUPPLY_HINT = /steel|metal|cement|foundr|alloy|brick|kiln|glass/i;
const DEMAND_HINT = /food|dairy|agro|textile|paper/i;

const DATASETS = [
  { n: 'Landsat 8/9 TIRS (thermal infrared)', r: '100 m thermal bands (distributed at 30 m), ~16-day revisit per satellite', u: 'Surface-temperature anomalies over industrial sites', s: 'Not connected — simulated in MVP' },
  { n: 'ECOSTRESS land-surface temperature', r: '~70 m, irregular revisit (ISS orbit)', u: 'Higher-resolution LST, variable time of day', s: 'Not connected — simulated in MVP' },
  { n: 'Sentinel-3 SLSTR / MODIS LST', r: '~1 km, daily', u: 'Regional context and persistence checks', s: 'Not connected' },
  { n: 'OpenStreetMap landuse=industrial & man_made tags', r: 'Vector footprints, community-maintained', u: 'Cluster discovery, facility footprints', s: 'Not connected — simulated in MVP' },
  { n: 'Public industrial registries & directories', r: 'Varies by state / agency', u: 'Facility names and categories', s: 'Planned' },
  { n: 'HEATBRIDGE registrations', r: 'Self-reported by facilities', u: 'Ground truth for matching (after verification)', s: 'Live (local demo store)' },
];

export default function Satellite() {
  const { state, update, user, toast, notify, go, intent } = useApp();
  const [sel, setSel] = useState<MapSel>(intent.hotspotId ? { kind: 'hotspot', id: intent.hotspotId } : null);
  const [tab, setTab] = useState<'hotspots' | 'clusters' | 'opps' | 'data'>('hotspots');
  const [scan, setScan] = useState<number | null>(null);
  const [invite, setInvite] = useState<Hotspot | null>(null);
  const [invMsg, setInvMsg] = useState('');
  useEffect(() => { if (intent.hotspotId) setSel({ kind: 'hotspot', id: intent.hotspotId }); }, [intent.hotspotId]);

  const hs = state.hotspots;
  const active = hs.filter((h) => h.status !== 'dismissed');
  const recent = state.clusters.filter((c) => (Date.now() - +new Date(c.discovered)) / 86400000 < 30);
  const verifiedFac = state.facilities.filter((f) => f.verification === 'verified').length;

  const opportunities = useMemo(() => {
    const out: { id: string; title: string; basis: string; km: number; conf: 'low' | 'medium' | 'high'; a: Cluster | Hotspot; b: string }[] = [];
    for (const a of state.clusters) for (const b of state.clusters) {
      if (a.id === b.id || !SUPPLY_HINT.test(a.dominant) || !DEMAND_HINT.test(b.dominant)) continue;
      const km = distanceKm(a, b);
      if (km <= 18) out.push({ id: a.id + b.id, title: `${a.name} ↔ ${b.name}`, basis: `Heat-intensive cluster (${a.dominant}) ≈ ${km.toFixed(1)} km from heat-using cluster (${b.dominant}).`, km, conf: a.confidence === 'low' || b.confidence === 'low' ? 'low' : km < 10 ? 'high' : 'medium', a, b: b.name });
    }
    for (const h of state.hotspots.filter((x) => !x.linkedFacilityId && x.status !== 'dismissed')) {
      const near = state.demands.map((d) => ({ d, f: state.facilities.find((f) => f.id === d.facilityId)! })).map((x) => ({ ...x, km: distanceKm(h, x.f) })).sort((p, q) => p.km - q.km)[0];
      if (near && near.km <= 20) out.push({ id: h.id + near.d.id, title: `${h.name} → ${near.f.name}`, basis: `Unregistered thermal anomaly (+${h.anomalyK} K, simulated) ≈ ${near.km.toFixed(1)} km from a registered ${near.d.category.toLowerCase()} demand.`, km: near.km, conf: h.confidence, a: h, b: near.f.name });
    }
    return out.sort((p, q) => p.km - q.km);
  }, [state.clusters, state.hotspots, state.demands, state.facilities]);

  const selHot = sel?.kind === 'hotspot' ? hs.find((h) => h.id === sel.id) : null;
  const selCluster = sel?.kind === 'cluster' ? state.clusters.find((c) => c.id === sel.id) : null;
  const selFac = sel?.kind === 'facility' ? state.facilities.find((f) => f.id === sel.id) : null;
  const setStatus = (h: Hotspot, status: HotspotStatus) => { update((s) => ({ ...s, hotspots: s.hotspots.map((x) => (x.id === h.id ? { ...x, status, isNew: false } : x)) })); toast(`Hotspot marked “${statusLabel[status]}”`); };
  const link = (h: Hotspot, fid: string) => { update((s) => ({ ...s, hotspots: s.hotspots.map((x) => (x.id === h.id ? { ...x, linkedFacilityId: fid || null, status: fid ? 'matched' : x.status === 'matched' ? 'investigating' : x.status } : x)) })); toast(fid ? 'Hotspot linked to registered facility' : 'Link removed'); };

  const runScan = () => {
    const steps = 4; setScan(0);
    for (let i = 1; i <= steps; i++) window.setTimeout(() => setScan(i), i * 700);
    window.setTimeout(() => {
      setScan(null);
      const exists = state.hotspots.some((h) => h.id === 'h-09');
      update((s) => ({
        ...s, lastScan: nowISO(),
        hotspots: exists ? s.hotspots : [...s.hotspots, { id: 'h-09', name: 'Riverside — possible glass works', x: 34.5, y: 33, anomalyK: 5.4, observed: new Date().toISOString().slice(0, 10), source: SIM_SOURCE, confidence: 'medium', status: 'unverified', linkedFacilityId: null, clusterId: null, notes: 'New anomaly from simulated scan. Large roof footprint; persistent across 3 simulated scenes.', isNew: true }],
      }));
      if (!exists) { notify({ userId: 'all', kind: 'hotspot', title: 'New industrial hotspot (simulated)', body: 'Riverside — possible glass works, medium confidence. Awaiting investigation.', route: 'satellite' }); setSel({ kind: 'hotspot', id: 'h-09' }); toast('Scan complete: 1 new simulated hotspot', 'info'); }
      else toast('Scan complete: no new anomalies (simulated)', 'info');
    }, steps * 700 + 300);
  };
  const scanSteps = ['Querying scene catalogue (simulated)', 'Computing LST anomaly vs. local background', 'Masking clouds, water and solar-heated surfaces', 'Cross-referencing registered facilities & clusters'];

  return (
    <>
      <PageHeader eyebrow="Differentiator" title="Satellite Industrial Intelligence" subtitle="Find industrial clusters and thermal anomalies that never registered — then turn them into leads for investigation."
        actions={<Button variant="primary" onClick={runScan} disabled={scan != null}><LuScanLine className={scan != null ? 'animate-pulse' : ''} /> {scan != null ? 'Scanning…' : 'Run region scan'}</Button>} />
      <Notice tone="violet" icon={<LuTriangleAlert />} className="mb-4">
        <b>Simulated data.</b> No live satellite API is connected in this MVP, so every hotspot and cluster below is simulated and labelled as such. Satellite thermal imagery can flag <i>surface-temperature anomalies</i> for investigation; it <b>cannot</b> establish exhaust temperature, usable thermal power, gas composition or recoverability. Hotspots are never treated as heat measurements.
      </Notice>
      {scan != null && (
        <div className="panel p-4 mb-4 rise">
          <div className="text-sm text-white mb-3 flex items-center gap-2"><LuSatellite className="text-violet-300" /> Simulated scan of the demo region</div>
          <ol className="space-y-1.5 text-sm">{scanSteps.map((s, i) => <li key={s} className={`flex items-center gap-2 ${i < scan ? 'text-slate-300' : 'text-slate-600'}`}>{i < scan ? <LuCircleCheck className="text-emerald-400" /> : <span className="w-3.5 h-3.5 rounded-full border border-slate-600" />}{s}</li>)}</ol>
        </div>
      )}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Stat icon={<LuLayers />} accent="violet" label="Industrial clusters" value={state.clusters.length} tag={<DataTag kind="simulated" />} />
        <Stat icon={<LuFlame />} label="Potential hotspots" value={active.length} tag={<DataTag kind="simulated" />} />
        <Stat icon={<LuSparkles />} accent="cool" label="Unverified opportunities" value={opportunities.length} tag={<DataTag kind="unverified" />} />
        <Stat icon={<LuShieldCheck />} accent="green" label="Verified registered facilities" value={verifiedFac} tag={<DataTag kind="demo" />} />
        <Stat icon={<LuCalendar />} accent="violet" label="Zones discovered (30 d)" value={recent.length} hint={`Last scan ${fmtDate(state.lastScan)}`} />
      </div>

      <div className="grid xl:grid-cols-[1fr_380px] gap-4 mt-4">
        <Card title="Hotspot & cluster layer" subtitle="Click a red diamond (hotspot) or dashed ring (cluster)">
          <NetworkMap height={480} facilities={state.facilities} sources={state.sources} demands={state.demands} hotspots={hs} clusters={state.clusters} matches={[]} selected={sel} onSelect={setSel}
            layers={{ suppliers: true, consumers: true, matches: false, clusters: true, hotspots: true, unverified: true }} />
        </Card>
        <Card title={selHot ? 'Hotspot details' : selCluster ? 'Cluster details' : selFac ? 'Facility' : 'Select a feature'} action={selHot && <Badge tone={statusTone[selHot.status]}>{statusLabel[selHot.status]}</Badge>}>
          {selHot ? (
            <div className="space-y-4">
              <div><div className="font-display text-lg text-white">{selHot.name}{selHot.isNew && <Badge tone="red" className="ml-2">New</Badge>}</div><p className="text-sm text-slate-400 mt-1">{selHot.notes}</p></div>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-3 text-sm">
                <div><dt className="text-xs text-slate-500">Approx. location</dt><dd className="text-white tabular">{selHot.x.toFixed(1)} km E, {selHot.y.toFixed(1)} km N <span className="text-slate-500">± 0.5 km</span></dd></div>
                <div><dt className="text-xs text-slate-500">Observation date</dt><dd className="text-white">{fmtDate(selHot.observed)} <span className="text-violet-300 text-xs">(sim.)</span></dd></div>
                <div><dt className="text-xs text-slate-500">Surface anomaly</dt><dd className="text-white">+{selHot.anomalyK} K vs background</dd></div>
                <div><dt className="text-xs text-slate-500">Confidence</dt><dd><Badge tone={confTone[selHot.confidence]}><LuGauge /> {selHot.confidence}</Badge></dd></div>
                <div className="col-span-2"><dt className="text-xs text-slate-500">Data source</dt><dd className="text-slate-300 text-xs">{selHot.source}</dd></div>
                <div className="col-span-2"><dt className="text-xs text-slate-500">Verification status</dt><dd className="text-slate-300 text-xs">{selHot.linkedFacilityId ? `Co-located with ${state.facilities.find((f) => f.id === selHot.linkedFacilityId)?.name} — facility data is self-reported/verified separately; the anomaly itself is not a heat measurement.` : 'Not verified. No registered facility linked.'}</dd></div>
              </dl>
              <Field label="Investigation status">
                <select className="input" value={selHot.status} onChange={(e) => setStatus(selHot, e.target.value as HotspotStatus)}>{(Object.keys(statusLabel) as HotspotStatus[]).map((k) => <option key={k} value={k}>{statusLabel[k]}</option>)}</select>
              </Field>
              <Field label="Link to registered facility">
                <select className="input" value={selHot.linkedFacilityId ?? ''} onChange={(e) => link(selHot, e.target.value)}>
                  <option value="">— none —</option>
                  {state.facilities.map((f) => ({ f, km: distanceKm(f, selHot) })).sort((a, b) => a.km - b.km).map(({ f, km }) => <option key={f.id} value={f.id}>{f.name} ({km.toFixed(1)} km)</option>)}
                </select>
              </Field>
              <div className="flex flex-wrap gap-2">
                {!selHot.linkedFacilityId && <Button size="sm" variant="primary" onClick={() => { setInvite(selHot); setInvMsg(`HEATBRIDGE flagged a possible industrial heat source near ${selHot.x.toFixed(1)} km E / ${selHot.y.toFixed(1)} km N. If this is your site, registering your waste-heat streams lets nearby industries evaluate a heat exchange. Registration is free.`); }}><LuMailPlus /> Invite facility to register</Button>}
                <Button size="sm" variant="ghost" onClick={() => go('map', { mapFocus: selHot.id })}><LuMapPin /> Open on network map</Button>
              </div>
            </div>
          ) : selCluster ? (
            <div className="space-y-3 text-sm">
              <div className="font-display text-lg text-white">{selCluster.name}</div>
              <div className="flex flex-wrap gap-1.5"><DataTag kind="simulated" /><DataTag kind={selCluster.verification} /><Badge tone={confTone[selCluster.confidence]}>confidence {selCluster.confidence}</Badge></div>
              <dl className="grid grid-cols-2 gap-3">
                <div><dt className="text-xs text-slate-500">Dominant activity</dt><dd className="text-white">{selCluster.dominant}</dd></div>
                <div><dt className="text-xs text-slate-500">Mapped footprints</dt><dd className="text-white">{selCluster.facilityCount}</dd></div>
                <div><dt className="text-xs text-slate-500">Radius</dt><dd className="text-white">≈ {selCluster.r} km</dd></div>
                <div><dt className="text-xs text-slate-500">Updated</dt><dd className="text-white">{fmtDate(selCluster.updated)}</dd></div>
                <div className="col-span-2"><dt className="text-xs text-slate-500">Registered on HEATBRIDGE</dt><dd className="text-white">{state.facilities.filter((f) => distanceKm(f, selCluster) <= selCluster.r).map((f) => f.name).join(', ') || 'None yet'}</dd></div>
                <div className="col-span-2"><dt className="text-xs text-slate-500">Source</dt><dd className="text-slate-300 text-xs">{selCluster.source}</dd></div>
              </dl>
            </div>
          ) : selFac ? (
            <div className="text-sm space-y-2"><div className="font-display text-lg text-white">{selFac.name}</div><div className="text-slate-400">{selFac.industry} · {selFac.address}</div><DataTag kind={selFac.verification} /><div><Button size="sm" onClick={() => go('map', { mapFocus: selFac.id })}>Open on network map</Button></div></div>
          ) : <p className="text-sm text-slate-400">Select a hotspot or cluster on the map, or from the tables below, to see its source, date, confidence and verification status.</p>}
        </Card>
      </div>

      <div className="mt-6"><Tabs value={tab} onChange={setTab} tabs={[{ id: 'hotspots', label: `Hotspots (${hs.length})` }, { id: 'clusters', label: `Clusters (${state.clusters.length})` }, { id: 'opps', label: `Opportunity discovery (${opportunities.length})` }, { id: 'data', label: 'Data sources & method' }]} /></div>
      <div className="panel mt-3 overflow-x-auto">
        {tab === 'hotspots' && (
          <table className="w-full text-sm min-w-[760px]">
            <thead className="text-xs text-slate-500 text-left"><tr className="border-b border-ink-700">{['Hotspot', 'Approx. location', 'Observed', 'Anomaly', 'Source', 'Confidence', 'Status'].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>{hs.map((h) => (
              <tr key={h.id} onClick={() => { setSel({ kind: 'hotspot', id: h.id }); window.scrollTo?.({ top: 0 }); document.getElementById('main-scroll')?.scrollTo({ top: 300, behavior: 'smooth' }); }} className={`border-b border-ink-700/50 hover:bg-ink-700/30 cursor-pointer ${sel?.id === h.id ? 'bg-ink-700/40' : ''}`}>
                <td className="px-4 py-3 text-white">{h.name}{h.isNew && <Badge tone="red" className="ml-2">New</Badge>}</td>
                <td className="px-4 py-3 text-slate-300 tabular">{h.x.toFixed(1)} E, {h.y.toFixed(1)} N</td>
                <td className="px-4 py-3 text-slate-300">{fmtDate(h.observed)}</td>
                <td className="px-4 py-3 text-slate-300">+{h.anomalyK} K</td>
                <td className="px-4 py-3"><DataTag kind="simulated" /></td>
                <td className="px-4 py-3"><Badge tone={confTone[h.confidence]}>{h.confidence}</Badge></td>
                <td className="px-4 py-3"><Badge tone={statusTone[h.status]}>{statusLabel[h.status]}</Badge></td>
              </tr>))}</tbody>
          </table>
        )}
        {tab === 'clusters' && (
          <table className="w-full text-sm min-w-[700px]">
            <thead className="text-xs text-slate-500 text-left"><tr className="border-b border-ink-700">{['Cluster', 'Dominant activity', 'Footprints', 'Discovered', 'Confidence', 'Verification'].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>{state.clusters.map((c) => (
              <tr key={c.id} onClick={() => setSel({ kind: 'cluster', id: c.id })} className="border-b border-ink-700/50 hover:bg-ink-700/30 cursor-pointer">
                <td className="px-4 py-3 text-white">{c.name}</td><td className="px-4 py-3 text-slate-300">{c.dominant}</td><td className="px-4 py-3 text-slate-300">{c.facilityCount}</td>
                <td className="px-4 py-3 text-slate-300">{fmtDate(c.discovered)}</td><td className="px-4 py-3"><Badge tone={confTone[c.confidence]}>{c.confidence}</Badge></td><td className="px-4 py-3"><DataTag kind={c.verification} /></td>
              </tr>))}</tbody>
          </table>
        )}
        {tab === 'opps' && (
          <div className="p-4 space-y-3">
            <Notice tone="cool">Opportunities combine facility locations, industry categories, proximity, public information and registrations. Each is a prompt for investigation — <b>not</b> a validated match.</Notice>
            {opportunities.map((o) => (
              <div key={o.id} className="rounded-xl border border-ink-600/60 bg-ink-900 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1 min-w-0"><div className="text-white text-sm font-medium">{o.title}</div><div className="text-xs text-slate-400 mt-0.5">{o.basis}</div></div>
                <div className="flex gap-1.5 flex-wrap"><Badge tone="red">Unverified</Badge><Badge tone={confTone[o.conf]}>conf. {o.conf}</Badge></div>
                <Button size="sm" variant="ghost" onClick={() => setSel('anomalyK' in o.a ? { kind: 'hotspot', id: o.a.id } : { kind: 'cluster', id: o.a.id })}>Inspect</Button>
              </div>
            ))}
          </div>
        )}
        {tab === 'data' && (
          <div className="p-4">
            <table className="w-full text-sm min-w-[700px]">
              <thead className="text-xs text-slate-500 text-left"><tr className="border-b border-ink-700">{['Dataset', 'Resolution / cadence', 'Used for', 'Status in this MVP'].map((h) => <th key={h} className="px-3 py-2.5 font-medium">{h}</th>)}</tr></thead>
              <tbody>{DATASETS.map((d) => <tr key={d.n} className="border-b border-ink-700/50"><td className="px-3 py-2.5 text-white flex items-center gap-2"><LuDatabase className="text-slate-500 shrink-0" />{d.n}</td><td className="px-3 py-2.5 text-slate-300">{d.r}</td><td className="px-3 py-2.5 text-slate-300">{d.u}</td><td className="px-3 py-2.5"><Badge tone={d.s.startsWith('Live') ? 'green' : 'violet'}>{d.s}</Badge></td></tr>)}</tbody>
            </table>
            <div className="grid md:grid-cols-3 gap-3 mt-4 text-xs text-slate-300">
              {[['1 · Anomaly', 'Land-surface temperature compared with a local rural/vegetated background; persistence across several scenes raises confidence.'],
                ['2 · Context', 'Anomalies are intersected with industrial footprints and registered facilities to suppress false positives (asphalt, roofs, fires).'],
                ['3 · Human check', 'Every lead is investigated, linked to a facility, or dismissed. Only registered, measured data feeds feasibility estimates.']].map(([t, b]) => (
                <div key={t} className="rounded-xl bg-ink-900 p-3.5"><div className="text-white font-medium mb-1">{t}</div>{b}</div>))}
            </div>
          </div>
        )}
      </div>

      <Modal open={!!invite} onClose={() => setInvite(null)} title="Invite facility to register" footer={<><Button onClick={() => setInvite(null)}>Cancel</Button><Button variant="primary" onClick={() => {
        update((s) => ({ ...s, hotspots: s.hotspots.map((h) => (h.id === invite!.id ? { ...h, status: 'investigating', isNew: false, notes: h.notes + ' Invitation queued via local industries association (simulated).' } : h)) }));
        notify({ userId: user!.id, kind: 'hotspot', title: 'Invitation queued (simulated)', body: `Outreach for “${invite!.name}” queued. No real message was sent.`, route: 'satellite' });
        toast('Invitation queued — simulated, nothing was sent'); setInvite(null);
      }}>Queue invitation</Button></>}>
        <p className="text-sm text-slate-400 mb-3">The owner of an unregistered site is unknown. In production, outreach would go through an industries association or local authority. In this demo, nothing is sent.</p>
        <Field label="Message"><textarea className="input min-h-[120px]" value={invMsg} onChange={(e) => setInvMsg(e.target.value)} /></Field>
      </Modal>
    </>
  );
}
