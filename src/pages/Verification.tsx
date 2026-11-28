import { useMemo, useState } from 'react';
import { LuShieldCheck, LuShieldAlert, LuShieldX, LuCircleCheck, LuCircleX, LuTriangleAlert, LuMinus, LuSearch, LuBuilding2, LuFileSearch } from 'react-icons/lu';
import { useApp } from '../lib/store';
import { Badge, Button, Card, DataTag, Field, Notice, PageHeader, Stat, Tabs } from '../components/ui';
import { RECOGNISED_LABS, checkRegistration, compareConsent, decodeGstin, inputFromFacility, inputFromRegistration, lookupConsent, verdictTone, type Check, type CheckInput, type TrustReport } from '../lib/verification';
import { LuFileText, LuFingerprint, LuQrCode } from 'react-icons/lu';
import { FUELS } from '../lib/util';
import { LuFactory, LuFlame, LuWind } from 'react-icons/lu';
import { fmtDate, nowISO, uid } from '../lib/util';

type Item = { id: string; kind: 'pending' | 'member'; name: string; sub: string; status: string; when: string; report: TrustReport; input: CheckInput };
const resultIcon = (r: Check['result']) => (r === 'pass' ? <LuCircleCheck className="text-emerald-400" /> : r === 'warn' ? <LuTriangleAlert className="text-amber-300" /> : r === 'fail' ? <LuCircleX className="text-red-400" /> : <LuMinus className="text-slate-500" />);
const verdictIcon = (v: TrustReport['verdict']) => (v === 'genuine' ? <LuShieldCheck /> : v === 'review' ? <LuShieldAlert /> : <LuShieldX />);

export default function Verification() {
  const { state, user, intent, update, toast } = useApp();
  const items = useMemo<Item[]>(() => [
    ...state.registrations.map((r) => { const input = inputFromRegistration(r); return { id: r.id, kind: 'pending' as const, name: r.legalName, sub: `${r.industry} · ${r.email}`, status: r.status, when: r.submittedAt, input, report: checkRegistration(input, state) }; }),
    ...state.facilities.filter((f) => f.org).map((f) => { const input = inputFromFacility(f, state); return { id: f.id, kind: 'member' as const, name: f.org!.legalName, sub: `${f.industry} · KYC ${f.org!.kyc}`, status: f.org!.kyc, when: f.org!.submittedAt, input, report: checkRegistration(input, state) }; }),
  ], [state]);
  const [tab, setTab] = useState<'pending' | 'member'>('pending');
  const [sel, setSel] = useState(intent.verifyId ?? items.find((i) => i.kind === 'pending' && i.status === 'pending')?.id ?? items[0]?.id);
  const it = items.find((i) => i.id === sel) ?? items[0];
  const reg = state.registrations.find((r) => r.id === it?.id);
  const [note, setNote] = useState('');
  const [g, setG] = useState('');
  const dec = g.trim().length >= 2 ? decodeGstin(g) : null;
  const noKyc = state.facilities.filter((f) => !f.org);

  const decide = (status: 'approved' | 'needs-info' | 'rejected') => {
    if (!reg) return;
    if (status !== 'approved' && note.trim().length < 5) { toast('Add a short note for the applicant (what is wrong or missing).', 'warn'); return; }
    update((s) => ({
      ...s,
      registrations: s.registrations.map((r) => (r.id === reg.id ? { ...r, status, reviewNote: note.trim() || 'Approved after automatic checks.' } : r)),
      notifications: user ? [{ id: uid('n'), userId: user.id, kind: 'system', title: `Registration ${status === 'approved' ? 'approved' : status === 'rejected' ? 'rejected' : 'returned for information'}`, body: `${reg.legalName} — ${note.trim() || 'trust checks passed'}`, route: 'verify', createdAt: nowISO(), read: false }, ...s.notifications] : s.notifications,
    }));
    setNote('');
    toast(status === 'approved' ? `${reg.legalName.replace(' (fictional)', '')} approved — it can now list heat streams` : status === 'rejected' ? 'Registration rejected — the applicant has been told why' : 'Sent back to the applicant for more information');
  };

  const r = it?.report;
  const groups = r ? [...new Set(r.checks.map((c) => c.group))] : [];
  const pending = state.registrations.filter((x) => x.status === 'pending');
  const flagged = items.filter((i) => i.kind === 'pending' && i.status === 'pending' && i.report.verdict === 'fake').length;

  return (
    <>
      <PageHeader eyebrow="Trust & safety" title="Registration Check" subtitle="Every new company is screened automatically for signs of a fake or mistaken registration before it can list heat or make deals." />
      <Notice tone="violet" className="mb-4">Checks run on the registration itself (GSTIN check digit and state code, PAN type, duplicate GSTIN / phone, official email, location, documents) and on <b>independent records</b>: the heat a company says it produces or needs is cross-checked against its pollution-board consent and stack monitoring reports (stack temperature and flow, permitted fuel, boiler size) and its fuel bill. A live system would pull these from the GST portal, MCA21, the State Pollution Control Board and CPCB online emission monitoring. <b>All companies here are fictional.</b></Notice>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Stat icon={<LuFileSearch />} label="Awaiting review" value={pending.length} hint="new company registrations" />
        <Stat icon={<LuShieldX />} accent="violet" label="Flagged as likely fake" value={flagged} hint="blocked until reviewed" />
        <Stat icon={<LuShieldCheck />} accent="green" label="Verified members" value={state.facilities.filter((f) => f.org?.kyc === 'verified').length} hint="KYC complete" />
        <Stat icon={<LuBuilding2 />} accent="cool" label="No company KYC yet" value={noKyc.length} hint="their data shows as self-reported" />
      </div>

      <div className="grid xl:grid-cols-[340px_1fr] gap-4">
        <div className="space-y-4 min-w-0">
          <Card title="Registrations">
            <div className="mb-3"><Tabs value={tab} onChange={setTab} tabs={[{ id: 'pending', label: `New (${state.registrations.length})` }, { id: 'member', label: 'Members' }]} /></div>
            <ul className="space-y-2">{items.filter((i) => i.kind === tab).map((i) => (
              <li key={i.id}><button onClick={() => { setSel(i.id); setNote(''); }} className={`w-full text-left rounded-xl border px-3 py-2.5 cursor-pointer transition ${i.id === it?.id ? 'border-heat-500/60 bg-ink-800' : 'border-ink-600/70 hover:border-ink-500'}`}>
                <div className="flex items-start justify-between gap-2"><div className="min-w-0"><div className="text-sm text-white truncate">{i.name.replace(' (fictional)', '')}</div><div className="text-[11px] text-slate-500 truncate">{i.sub}</div></div>
                  <span className={`text-lg font-display tabular ${i.report.verdict === 'genuine' ? 'text-emerald-300' : i.report.verdict === 'review' ? 'text-amber-300' : 'text-red-400'}`}>{i.report.score}</span></div>
                <div className="flex flex-wrap gap-1.5 mt-1.5"><Badge tone={verdictTone[i.report.verdict]}>{verdictIcon(i.report.verdict)} {i.report.verdictLabel}</Badge>{i.kind === 'pending' && i.status !== 'pending' && <Badge tone={i.status === 'approved' ? 'green' : i.status === 'rejected' ? 'red' : 'cool'}>{i.status === 'needs-info' ? 'Info requested' : i.status}</Badge>}</div>
              </button></li>))}</ul>
          </Card>
          <Card title="Quick GSTIN check" subtitle="Decode any GSTIN and verify its check digit">
            <Field label="GSTIN"><input className="input font-mono uppercase" maxLength={15} value={g} placeholder="21AAACI4821K1ZW" onChange={(e) => setG(e.target.value.toUpperCase())} /></Field>
            {dec && (!dec.shape ? <p className="text-xs text-amber-200 mt-2">{g.length < 15 ? `${15 - g.length} more characters…` : 'Not a valid GSTIN pattern (2 digits · 10-char PAN · entity · Z · check).'}</p> : (
              <dl className="grid grid-cols-2 gap-2 mt-3 text-xs">
                <div><dt className="text-slate-500">State</dt><dd className="text-white">{dec.state ?? 'Unknown code'}</dd></div>
                <div><dt className="text-slate-500">PAN</dt><dd className="text-white font-mono">{dec.pan}</dd></div>
                <div><dt className="text-slate-500">Holder type</dt><dd className="text-white">{dec.panType}</dd></div>
                <div><dt className="text-slate-500">Check digit</dt><dd className={dec.checksum ? 'text-emerald-300' : 'text-red-300'}>{dec.checksum ? 'Valid ✓' : `Wrong — should be ${dec.expected}`}</dd></div>
              </dl>))}
            <p className="text-[11px] text-slate-500 mt-2">Tip: change any one character of a valid GSTIN — the check digit catches it.</p>
          </Card>
          <ConsentLookup />
        </div>

        {it && r && <div className="space-y-4 min-w-0">
          <Card>
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <svg width="92" height="92" viewBox="0 0 92 92" role="img" aria-label={`Trust score ${r.score}`} className="shrink-0">
                <circle cx="46" cy="46" r="38" stroke="#1c2740" strokeWidth="8" fill="none" />
                <circle cx="46" cy="46" r="38" stroke={r.verdict === 'genuine' ? '#34d399' : r.verdict === 'review' ? '#fbbf24' : '#f87171'} strokeWidth="8" fill="none" strokeLinecap="round" strokeDasharray={`${(r.score / 100) * 238.8} 238.8`} transform="rotate(-90 46 46)" />
                <text x="46" y="50" textAnchor="middle" fill="#fff" fontSize="22" fontWeight="600" fontFamily="Space Grotesk">{r.score}</text>
                <text x="46" y="66" textAnchor="middle" fill="#64748b" fontSize="9">TRUST</text>
              </svg>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><h2 className="font-display text-xl text-white">{it.name}</h2><DataTag kind="demo" /></div>
                <div className="flex flex-wrap gap-2 mt-1.5"><Badge tone={verdictTone[r.verdict]}>{verdictIcon(r.verdict)} {r.verdictLabel}</Badge><Badge tone="red">{r.fails} failed</Badge><Badge tone="amber">{r.warns} warnings</Badge></div>
                <p className="text-xs text-slate-400 mt-2">{it.kind === 'pending' ? `Submitted ${fmtDate(it.when)}` : `Member since ${fmtDate(it.when)}`}{reg && <> · GSTIN <span className="font-mono text-slate-300">{reg.gstin}</span> · {reg.phone}</>}</p>
              </div>
            </div>
            {r.verdict === 'fake' && <Notice tone="red" className="mt-4">Several independent signs of a fake registration. The account stays blocked: it cannot list heat streams, appear in matches or message other companies until a reviewer clears it.</Notice>}
            {r.verdict === 'review' && <Notice tone="amber" className="mt-4">Some details don’t add up — possibly honest mistakes. A reviewer should contact the company before approving.</Notice>}
          </Card>

          <UploadedDocs i={it.input} />
          <HeatTruth i={it.input} />
          <PollutionCard i={it.input} />

          <Card title="Automatic checks" action={<span className="text-xs text-slate-500">{r.checks.length} checks</span>}>
            <div className="space-y-4">{groups.map((gr) => (
              <div key={gr}><div className="text-[11px] uppercase tracking-wide text-slate-500 mb-1.5">{gr}</div>
                <ul className="space-y-1.5">{r.checks.filter((c) => c.group === gr).map((c) => (
                  <li key={c.label} className={`flex items-start gap-2.5 rounded-lg px-2.5 py-2 ${c.result === 'fail' ? 'bg-red-500/[.07]' : c.result === 'warn' ? 'bg-amber-500/[.06]' : ''}`}>
                    <span className="mt-0.5 shrink-0">{resultIcon(c.result)}</span>
                    <div className="min-w-0"><div className="text-sm text-white">{c.label}</div><div className="text-xs text-slate-400">{c.detail}</div></div>
                  </li>))}</ul>
              </div>))}</div>
          </Card>

          {reg && <Card title="Reviewer decision" subtitle={reg.status === 'pending' ? 'Platform trust team (demo)' : `Decision: ${reg.status === 'needs-info' ? 'information requested' : reg.status}${reg.reviewNote ? ` — “${reg.reviewNote}”` : ''}`}>
            <Field label="Note to the applicant"><textarea className="input min-h-[70px]" maxLength={300} value={note} placeholder={r.verdict === 'fake' ? 'e.g. GSTIN belongs to another state and the phone number is used by another company.' : 'e.g. Please re-check the GSTIN check digit and upload the board authorisation letter.'} onChange={(e) => setNote(e.target.value)} /></Field>
            <div className="flex flex-wrap gap-2 mt-3">
              <Button variant="primary" onClick={() => decide('approved')} disabled={r.verdict === 'fake'} title={r.verdict === 'fake' ? 'Resolve the failed checks before approving' : undefined}><LuShieldCheck /> Approve</Button>
              <Button onClick={() => decide('needs-info')}><LuSearch /> Ask for information</Button>
              <Button variant="danger" onClick={() => decide('rejected')}><LuShieldX /> Reject</Button>
            </div>
            {r.verdict === 'fake' && <p className="text-[11px] text-slate-500 mt-2">Approve is disabled while the registration is flagged as likely fake.</p>}
          </Card>}
        </div>}
      </div>
    </>
  );
}

const kw = (v: number) => `${Math.round(v).toLocaleString('en-IN')} kW`;
const tone = (ok: boolean | null) => (ok == null ? 'text-slate-400' : ok ? 'text-emerald-300' : 'text-red-300');

/** Side-by-side: what the company claims vs what independent records say. */
function HeatTruth({ i }: { i: CheckInput }) {
  const P = i.pollution;
  const fuelKW = P ? P.fuel.reduce((a, f) => a + (f.amount * f.kWhPerUnit) / 24, 0) : null;
  const supply = i.claims.reduce((a, h) => a + h.powerKW, 0);
  if (!i.claims.length && !i.demandClaims.length) return null;
  return (
    <Card title="Is the heat claim true?" subtitle="Claimed figures vs the pollution-board record and fuel bills" action={<DataTag kind="simulated" />}>
      {i.claims.length > 0 && <div className="overflow-x-auto -mx-1"><table className="w-full text-sm min-w-[520px]">
        <thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-500"><th className="py-1.5 px-1">Heat produced</th><th className="px-1">Claimed</th><th className="px-1">Stack report</th><th className="px-1">Max heat from stack</th></tr></thead>
        <tbody>{i.claims.map((h) => {
          const st = P?.stacks.find((k) => k.attachedTo === h.type);
          const mx = st ? (st.flowNm3h * 1.35 * Math.max(0, st.tempC - 60)) / 3600 : null;
          return (<tr key={h.type} className="border-t border-ink-700/60 align-top">
            <td className="py-2 px-1 text-white">{h.type}</td>
            <td className="px-1 tabular">{h.tempC} °C · {h.flow || '—'}<div className="text-slate-400">{kw(h.powerKW)}</div></td>
            <td className="px-1 tabular">{st ? <>{st.tempC} °C · {st.flowNm3h.toLocaleString('en-IN')} Nm³/h<div className="text-[11px] text-slate-500">stack {st.id}, tested {st.monitored}</div></> : h.medium === 'gas' ? <span className="text-red-300">No stack record</span> : <span className="text-slate-500">n/a (liquid stream)</span>}</td>
            <td className={`px-1 tabular ${tone(mx == null ? null : h.powerKW <= mx * 1.1)}`}>{mx != null ? kw(mx) : '—'}</td>
          </tr>);
        })}</tbody></table></div>}
      {supply > 0 && <div className="mt-4">
        <div className="flex justify-between text-xs"><span className="text-slate-300">Declared waste heat vs fuel energy in the consent</span><span className={`tabular ${tone(fuelKW == null ? false : supply <= 0.35 * fuelKW)}`}>{fuelKW ? `${Math.round((supply / fuelKW) * 100)} % (plausible ≤ 35 %)` : 'no fuel on record'}</span></div>
        {fuelKW != null && <div className="relative h-2.5 rounded-full bg-ink-700 mt-1.5 overflow-hidden"><div className={`absolute inset-y-0 left-0 rounded-full ${supply <= 0.35 * fuelKW ? 'bg-cool-400' : 'bg-red-400'}`} style={{ width: `${Math.min(100, (supply / fuelKW) * 100)}%` }} /><div className="absolute inset-y-0 w-0.5 bg-amber-300" style={{ left: '35%' }} /></div>}
        {fuelKW != null && <div className="text-[11px] text-slate-500 mt-1">{kw(supply)} claimed · fuel input ≈ {kw(fuelKW)} ({P!.fuel.map((f) => `${f.amount.toLocaleString('en-IN')} ${f.unit} ${f.name.toLowerCase()}`).join(' + ')})</div>}
      </div>}
      {i.demandClaims.length > 0 && <div className="mt-4"><div className="text-[11px] uppercase tracking-wide text-slate-500 mb-1.5">Heat required</div>
        <ul className="space-y-2">{i.demandClaims.map((d) => {
          const hours = d.hoursPerDay * d.daysPerYear;
          const billKW = d.annualSpendINR ? d.annualSpendINR / (hours * FUELS[d.fuel].costPerKWhTh) : null;
          return (<li key={d.process} className="rounded-lg border border-ink-600/70 p-2.5 text-xs">
            <div className="text-white text-sm">{d.process}</div>
            <div className="grid grid-cols-3 gap-2 mt-1.5">
              <div><div className="text-slate-500">Claimed need</div><div className="text-white tabular">{kw(d.powerKW)}</div></div>
              <div><div className="text-slate-500">Fuel bill supports</div><div className={`tabular ${tone(billKW == null ? null : billKW / d.powerKW >= 0.6 && billKW / d.powerKW <= 1.6)}`}>{billKW ? kw(billKW) : '—'}</div></div>
              <div><div className="text-slate-500">Installed boiler</div><div className={`tabular ${tone(P?.boilerCapacityKW ? d.powerKW <= P.boilerCapacityKW * 1.05 : null)}`}>{P?.boilerCapacityKW ? kw(P.boilerCapacityKW) : '—'}</div></div>
            </div>
          </li>);
        })}</ul></div>}
      <p className="text-[11px] text-slate-500 mt-3">Stack heat = flow × 1.35 kJ/Nm³·K × (stack temperature − 60 °C). A plant cannot release more waste heat than its measured stack gas carries, or more than a plausible share of the fuel it is permitted to burn.</p>
    </Card>
  );
}

/** Summary of the State Pollution Control Board record (simulated). */
function PollutionCard({ i }: { i: CheckInput }) {
  const P = i.pollution;
  if (!P) return <Card title="Pollution report" action={<LuFactory className="text-slate-500" />}><Notice tone="red">No consent to operate (CTO) found for this company in the pollution board register. Every running industrial plant needs one — this is a strong sign the plant may not exist or is operating illegally.</Notice></Card>;
  const expired = +new Date(P.ctoValidUntil) < Date.now();
  const catTone = { Red: 'red', Orange: 'amber', Green: 'green', White: 'slate' } as const;
  return (
    <Card title="Pollution report" subtitle={P.authority} action={<DataTag kind="simulated" />}>
      <div className="flex flex-wrap gap-2 text-xs">
        <Badge tone={expired ? 'red' : 'green'}>CTO {P.ctoNumber} · {expired ? 'expired' : 'valid to'} {P.ctoValidUntil}</Badge>
        <Badge tone={catTone[P.category]}>{P.category} category</Badge>
        <Badge tone={P.cems ? 'cool' : 'slate'}><LuWind /> {P.cems ? 'Online emission monitoring' : 'Periodic stack tests only'}</Badge>
      </div>
      <dl className="grid sm:grid-cols-2 gap-3 mt-3 text-sm">
        <div><dt className="text-xs text-slate-500">Consented capacity</dt><dd className="text-white">{P.capacity}</dd></div>
        <div><dt className="text-xs text-slate-500">Permitted fuel</dt><dd className="text-white">{P.fuel.map((f) => <div key={f.name}><LuFlame className="inline text-heat-400 mr-1" />{f.amount.toLocaleString('en-IN')} {f.unit} · {f.name}</div>)}</dd></div>
      </dl>
      {P.stacks.length > 0 && <div className="overflow-x-auto -mx-1 mt-3"><table className="w-full text-xs min-w-[480px]">
        <thead><tr className="text-left text-[10px] uppercase tracking-wide text-slate-500"><th className="py-1.5 px-1">Stack</th><th className="px-1">Serves</th><th className="px-1">PM</th><th className="px-1">SO₂</th><th className="px-1">NOx</th><th className="px-1">Tested</th></tr></thead>
        <tbody>{P.stacks.map((k) => (
          <tr key={k.id} className="border-t border-ink-700/60"><td className="py-1.5 px-1 text-white">{k.id}</td><td className="px-1 text-slate-300">{k.attachedTo}</td>
            {(['pm', 'so2', 'nox'] as const).map((x) => <td key={x} className={`px-1 tabular ${k[x] > k.limits[x] ? 'text-red-300 font-medium' : 'text-slate-300'}`}>{k[x]}<span className="text-slate-600">/{k.limits[x]}</span></td>)}
            <td className="px-1 text-slate-400">{k.monitored}</td></tr>))}</tbody>
      </table><div className="text-[10px] text-slate-500 mt-1">mg/Nm³, measured / limit</div></div>}
      {P.violations.length > 0 ? <div className="mt-3"><div className="text-xs text-slate-400 mb-1">Notices from the board</div><ul className="space-y-1">{P.violations.map((v) => <li key={v.date + v.parameter} className="text-xs text-red-200 flex gap-1.5"><LuTriangleAlert className="mt-0.5 shrink-0" />{v.date}: {v.parameter} {v.value} vs limit {v.limit} — {v.action}</li>)}</ul></div>
        : <p className="text-xs text-emerald-300 mt-3 flex items-center gap-1.5"><LuCircleCheck /> No notices or exceedances on record.</p>}
    </Card>
  );
}

/** Uploaded consent certificate + stack report, compared field by field with the board register. */
function UploadedDocs({ i }: { i: CheckInput }) {
  const { state } = useApp();
  const d = i.pollutionDoc;
  if (!d) return <Card title="Uploaded pollution documents" action={<LuFileText className="text-slate-500" />}><Notice tone="red">No pollution-board consent certificate uploaded. An industrial plant cannot be approved without it.</Notice></Card>;
  const reg = lookupConsent(state, d.ctoNumber);
  const rows = compareConsent(d, reg);
  const regStack = reg?.stacks.find((k) => k.id === d.stack?.stackId || k.attachedTo === d.stack?.attachedTo);
  const mark = (ok: boolean | null) => (ok == null ? <LuMinus className="text-slate-500" /> : ok ? <LuCircleCheck className="text-emerald-400" /> : <LuCircleX className="text-red-400" />);
  return (
    <Card title="Uploaded pollution documents" subtitle="What the company uploaded vs the pollution board’s register" action={<DataTag kind="simulated" />}>
      <div className="flex flex-wrap items-center gap-2 text-xs mb-3">
        <Badge tone="slate"><LuFileText /> {d.fileName}</Badge>
        <span className="text-slate-500">{d.sizeKB.toLocaleString('en-IN')} KB · {d.mime} · uploaded {fmtDate(d.uploadedAt)}</span>
        <span className="text-slate-500 flex items-center gap-1"><LuFingerprint /> SHA-256 {d.sha256.slice(0, 16)}…</span>
      </div>
      <div className="overflow-x-auto -mx-1"><table className="w-full text-sm min-w-[480px]">
        <thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-500"><th className="py-1.5 px-1">Consent to operate</th><th className="px-1">On the document</th><th className="px-1">Board register</th><th className="px-1 w-8" /></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.label} className={`border-t border-ink-700/60 ${r.ok === false ? 'bg-red-500/[.06]' : ''}`}><td className="py-1.5 px-1 text-slate-400">{r.label}</td><td className="px-1 text-white">{r.doc}</td><td className="px-1 text-slate-300">{r.register}</td><td className="px-1">{mark(r.ok)}</td></tr>))}</tbody>
      </table></div>
      {d.stack ? <div className="mt-4">
        <div className="text-[11px] uppercase tracking-wide text-slate-500 mb-1.5">Stack monitoring report · {d.stack.fileName}</div>
        <div className="grid sm:grid-cols-3 gap-2 text-xs">
          <div className="rounded-lg border border-ink-600/70 p-2.5"><div className="text-slate-500">Laboratory</div><div className={RECOGNISED_LABS.includes(d.stack.lab) ? 'text-emerald-300' : 'text-red-300'}>{d.stack.lab}</div><div className="text-slate-500 mt-1">{RECOGNISED_LABS.includes(d.stack.lab) ? 'Accredited / recognised' : 'Not a recognised lab'}</div></div>
          <div className="rounded-lg border border-ink-600/70 p-2.5"><div className="text-slate-500">Tested on</div><div className="text-white">{d.stack.reportDate}</div><div className="text-slate-500 mt-1">{Math.round((Date.now() - +new Date(d.stack.reportDate)) / (30.44 * 86400000))} months ago</div></div>
          <div className="rounded-lg border border-ink-600/70 p-2.5"><div className="text-slate-500">Report vs board / CEMS</div>
            <div className="text-white">{d.stack.tempC ?? '—'} °C · {d.stack.flowNm3h?.toLocaleString('en-IN') ?? '—'} Nm³/h</div>
            <div className={regStack ? (Math.abs((d.stack.tempC ?? 0) - regStack.tempC) / regStack.tempC <= 0.15 ? 'text-emerald-300' : 'text-red-300') : 'text-slate-500'}>{regStack ? `board ${regStack.id}: ${regStack.tempC} °C · ${regStack.flowNm3h.toLocaleString('en-IN')} Nm³/h` : 'no matching stack on record'}</div></div>
        </div></div> : <p className="text-xs text-slate-500 mt-3">No stack monitoring report uploaded.</p>}
      <p className="text-[11px] text-slate-500 mt-3">How fakes are caught: the file fingerprint catches certificates copied from another company; the consent number, holder, dates, category and the QR / verification code are matched against the board’s register; stack reports must come from a recognised lab, be recent and agree with the board’s own monitoring.</p>
    </Card>
  );
}

/** Look up any consent-to-operate number in the register. */
function ConsentLookup() {
  const { state } = useApp();
  const [n, setN] = useState('');
  const reg = n.trim().length >= 6 ? lookupConsent(state, n) : null;
  return (
    <Card title="Check a consent certificate" subtitle="Look up a pollution-board consent (CTO) number">
      <Field label="Consent number"><input className="input font-mono uppercase" value={n} placeholder="CTO/IND-RED/2024/0412" onChange={(e) => setN(e.target.value.toUpperCase())} /></Field>
      {n.trim().length >= 6 && (reg ? <dl className="grid grid-cols-2 gap-2 mt-3 text-xs">
        <div className="col-span-2"><dt className="text-slate-500">Holder</dt><dd className="text-white">{reg.holder.replace(' (fictional)', '')}</dd></div>
        <div><dt className="text-slate-500">Valid until</dt><dd className={+new Date(reg.ctoValidUntil) < Date.now() ? 'text-red-300' : 'text-emerald-300'}>{reg.ctoValidUntil}</dd></div>
        <div><dt className="text-slate-500">Category</dt><dd className="text-white">{reg.category}</dd></div>
        <div className="col-span-2"><dt className="text-slate-500 flex items-center gap-1"><LuQrCode /> Verification code</dt><dd className="text-white font-mono">{reg.verificationCode.slice(0, 6)}•••• (shown to reviewers only)</dd></div>
      </dl> : <p className="text-xs text-red-300 mt-2">Not found in the register.</p>)}
      <p className="text-[11px] text-slate-500 mt-2">Simulated register built from the demo plants.</p>
    </Card>
  );
}
