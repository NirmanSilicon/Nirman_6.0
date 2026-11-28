import { useEffect, useMemo, useState } from 'react';
import { LuFileText, LuDownload, LuCopy, LuSave, LuTrash2, LuSparkles, LuLoader } from 'react-icons/lu';
import { useApp } from '../lib/store';
import { Badge, Button, Card, EmptyState, Field, Notice, PageHeader } from '../components/ui';
import { evaluatePair } from '../lib/matching';
import { buildReport, reportToPdf, reportToText, type ReportData } from '../lib/report';
import { fmtDate, nowISO, saveFile, uid } from '../lib/util';
import type { FeasibilityInputsExt } from '../lib/feasibility';

export function ReportView({ r }: { r: ReportData }) {
  return (
    <article className="bg-white text-slate-900 rounded-xl overflow-hidden shadow-2xl">
      <div className="h-1.5 flex"><span className="flex-1 bg-ember-500" /><span className="flex-1 bg-cool-500" /></div>
      <div className="p-6 sm:p-9">
        <div className="text-[11px] font-bold tracking-[.2em] text-ember-600">HEATBRIDGE</div>
        <h2 className="font-display text-2xl font-bold mt-2 leading-tight">{r.title}</h2>
        <p className="text-slate-700 mt-1">{r.subtitle}</p>
        <p className="text-xs text-slate-500 mt-1">Ref {r.ref} · Generated {r.generated} · Screening result: <b>{r.score}</b></p>
        {r.sections.map((s, i) => (
          <section key={s.title} className={`mt-6 ${i === 0 ? 'rounded-lg bg-amber-50 border border-amber-200 p-3 -mx-1' : ''}`}>
            <h3 className={`font-semibold ${i === 0 ? 'text-amber-900 text-sm' : 'text-[15px] border-b border-slate-200 pb-1.5 mb-2'}`}>{s.title}</h3>
            {s.rows && <dl className="grid sm:grid-cols-[220px_1fr] gap-x-4 gap-y-1.5 text-[13px]">{s.rows.map(([k, v]) => <div key={k} className="contents"><dt className="text-slate-500">{k}</dt><dd className="text-slate-900">{v}</dd></div>)}</dl>}
            {s.bullets && <ul className={`text-[13px] space-y-1 ${i === 0 ? 'text-amber-900' : 'text-slate-800'} list-disc pl-5`}>{s.bullets.map((b) => <li key={b}>{b}</li>)}</ul>}
          </section>
        ))}
        <p className="mt-8 pt-4 border-t border-slate-200 text-[11px] text-slate-500">HEATBRIDGE demo MVP · fictional data · preliminary estimate, not engineering advice or certification.</p>
      </div>
    </article>
  );
}

export default function Reports() {
  const { state, user, intent, update, toast, notify, go } = useApp();
  const [sid, setSid] = useState(intent.report?.sourceId ?? 's-iv-reheat');
  const [did, setDid] = useState(intent.report?.demandId ?? 'd-sunrise');
  const [inputs, setInputs] = useState<FeasibilityInputsExt | undefined>(intent.report?.inputs);
  const [report, setReport] = useState<ReportData | null>(null);
  const [busy, setBusy] = useState<'gen' | 'pdf' | null>(null);

  const match = useMemo(() => {
    const s = state.sources.find((x) => x.id === sid), d = state.demands.find((x) => x.id === did);
    const a = state.facilities.find((f) => f.id === s?.facilityId), b = state.facilities.find((f) => f.id === d?.facilityId);
    return s && d && a && b && a.id !== b.id ? evaluatePair(s, d, a, b) : null;
  }, [state, sid, did]);

  const generate = (withInputs = inputs) => {
    if (!match) { toast('Choose a source and a demand from different facilities', 'err'); return; }
    setBusy('gen');
    window.setTimeout(() => { setReport(buildReport(match, withInputs, state.outages, state)); setBusy(null); }, 600);
  };
  useEffect(() => {
    if (intent.report) { setSid(intent.report.sourceId); setDid(intent.report.demandId); setInputs(intent.report.inputs); }
  }, [intent.report]);
  useEffect(() => { if (intent.report && match && match.sourceId === intent.report.sourceId && match.demandId === intent.report.demandId && !report) generate(intent.report.inputs); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [intent.report, match]);

  const mine = state.reports.filter((r) => r.userId === user?.id);
  const save = () => {
    if (!report || !match) return;
    update((s) => ({ ...s, reports: [{ id: uid('rp'), userId: user!.id, title: report.subtitle, sourceId: match.sourceId, demandId: match.demandId, createdAt: nowISO(), score: match.score }, ...s.reports] }));
    notify({ userId: user!.id, kind: 'report', title: 'Feasibility report saved', body: `${report.subtitle} (${report.ref})`, route: 'reports' });
    toast('Report saved to your library');
  };
  const pdf = async () => {
    if (!report) return;
    setBusy('pdf');
    try {
      const bytes = await reportToPdf(report);
      const res = await saveFile(`HEATBRIDGE-${report.ref}.pdf`, new Blob([bytes as BlobPart], { type: 'application/pdf' }));
      toast(res === 'declined' ? 'Download cancelled' : 'PDF ready', res === 'declined' ? 'info' : 'ok');
    } catch (e) { console.warn(e); toast('Could not create the PDF in this browser', 'err'); }
    setBusy(null);
  };
  const copy = async () => { if (!report) return; try { await navigator.clipboard.writeText(reportToText(report)); toast('Report copied as text'); } catch { toast('Clipboard not available here', 'warn'); } };

  return (
    <>
      <PageHeader eyebrow="Analysis" title="Preliminary Feasibility Reports" subtitle="Bundle the match analysis, economics, assumptions, missing information and risks into one shareable document." />
      <div className="grid xl:grid-cols-[380px_1fr] gap-4 items-start">
        <div className="space-y-4">
          <Card title="Generate a report">
            <div className="space-y-3">
              <Field label="Supplier heat source"><select className="input" value={sid} onChange={(e) => { setSid(e.target.value); setInputs(undefined); setReport(null); }}>{state.sources.map((s) => <option key={s.id} value={s.id}>{state.facilities.find((f) => f.id === s.facilityId)?.name} — {s.label}</option>)}</select></Field>
              <Field label="Consumer heat demand"><select className="input" value={did} onChange={(e) => { setDid(e.target.value); setInputs(undefined); setReport(null); }}>{state.demands.map((d) => <option key={d.id} value={d.id}>{state.facilities.find((f) => f.id === d.facilityId)?.name} — {d.process}</option>)}</select></Field>
              {match && <div className="text-xs text-slate-400">Screening: <span className="text-white">{match.verdict === 'rejected' ? 'Rejected' : match.verdict === 'incomplete' ? 'Incomplete data' : `${match.score}/100`}</span> · {match.distanceKm.toFixed(1)} km {inputs && <Badge tone="amber" className="ml-1">custom calculator inputs</Badge>}</div>}
              {!match && <p className="text-xs text-red-300">Source and demand must belong to different facilities.</p>}
              <Button variant="primary" className="w-full" onClick={() => generate()} disabled={busy === 'gen' || !match}>{busy === 'gen' ? <><LuLoader className="animate-spin" /> Generating…</> : <><LuFileText /> Generate preliminary report</>}</Button>
            </div>
          </Card>
          <Card title="Saved reports" subtitle={`${mine.length} in your library`}>
            {mine.length === 0 ? <p className="text-sm text-slate-400">Saved reports appear here.</p> : (
              <ul className="space-y-1.5">{mine.map((r) => (
                <li key={r.id} className="flex items-center gap-2 p-2 rounded-lg hover:bg-ink-700/40">
                  <button className="flex-1 min-w-0 text-left cursor-pointer" onClick={() => { setSid(r.sourceId); setDid(r.demandId); setInputs(undefined); const s = state.sources.find((x) => x.id === r.sourceId), d = state.demands.find((x) => x.id === r.demandId); const a = state.facilities.find((f) => f.id === s?.facilityId), b = state.facilities.find((f) => f.id === d?.facilityId); if (s && d && a && b) setReport(buildReport(evaluatePair(s, d, a, b), undefined, state.outages, state)); else toast('This report references deleted data', 'warn'); }}>
                    <div className="text-sm text-white truncate">{r.title}</div><div className="text-[11px] text-slate-500">{fmtDate(r.createdAt)} · {r.score}/100 (sim.)</div>
                  </button>
                  <button onClick={() => { update((s) => ({ ...s, reports: s.reports.filter((x) => x.id !== r.id) })); toast('Report removed', 'info'); }} className="p-1.5 text-slate-500 hover:text-red-300 cursor-pointer" aria-label="Delete report"><LuTrash2 /></button>
                </li>))}</ul>
            )}
          </Card>
        </div>
        <div>
          {report ? (
            <>
              <div className="flex flex-wrap gap-2 mb-3">
                <Button variant="primary" onClick={pdf} disabled={busy === 'pdf'}><LuDownload /> {busy === 'pdf' ? 'Preparing PDF…' : 'Download PDF'}</Button>
                <Button onClick={save}><LuSave /> Save to library</Button>
                <Button variant="ghost" onClick={copy}><LuCopy /> Copy as text</Button>
              </div>
              <ReportView r={report} />
            </>
          ) : busy === 'gen' ? <div className="panel p-10 text-center text-slate-400"><LuLoader className="animate-spin mx-auto mb-3" size={22} />Compiling report…</div>
            : <div className="panel"><EmptyState icon={<LuFileText />} title="No report generated yet" body="Pick a supplier stream and a consumer demand, then generate a preliminary report." /></div>}
          <Notice tone="amber" className="mt-4">Reports are preliminary screening documents on fictional demo data. They are not engineering-certified and must not be used for investment decisions.</Notice>
        </div>
      </div>
    </>
  );
}
