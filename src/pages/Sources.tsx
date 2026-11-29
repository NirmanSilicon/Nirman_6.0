import { useEffect, useMemo, useState } from 'react';
import { LuActivity, LuPlus, LuSearch, LuTriangleAlert, LuRadar, LuMapPin, LuPencil, LuTrash2, LuThermometer, LuZap, LuClock, LuFlame } from 'react-icons/lu';
import { useApp, canSupply } from '../lib/store';
import { Badge, Button, DataTag, EmptyState, Field, Modal, Notice, PageHeader } from '../components/ui';
import { ChoiceInput } from '../components/ui';
import { HOURS_PER_DAY, DAYS_PER_YEAR, AVAILABILITY_PCT, EXISTING_RECOVERY, GAS_COMPOSITION, STEAM_PRESSURE, DISPOSAL_COST } from '../lib/formOptions';
import { NetworkMap } from '../components/NetworkMap';
import { ReliabilityBadge } from '../components/FeatureCards';
import type { Contaminant, Facility, HeatSource, Industry, Medium, Pattern, ReuseStatus, Seasonal, SourceType } from '../types';
import { fmt, nowISO, uid } from '../lib/util';

export const SOURCE_TYPES: SourceType[] = ['Blast furnace exhaust gas', 'Coke oven flue gas', 'Sinter plant exhaust', 'Reheating furnace exhaust', 'Boiler exhaust', 'Industrial cooling water', 'Kiln exhaust', 'Other waste-heat stream'];
export const INDUSTRIES: Industry[] = ['Steel', 'Cement', 'Chemical', 'Food Processing', 'Textile', 'Paper', 'Dairy', 'Pharmaceutical', 'Hospital', 'Hotel', 'Residential', 'Institutional', 'Other'];
const defaultMedium = (t: SourceType): Medium => (t === 'Industrial cooling water' ? 'liquid' : 'gas');

export const completeness = (s: HeatSource) => {
  const req = [s.tempC, s.powerKW, s.hoursPerDay, s.daysPerYear];
  const opt = [s.flow, s.existingRecovery];
  return Math.round(((req.filter((x) => x != null).length * 2 + opt.filter(Boolean).length) / 10) * 100);
};

type Form = {
  company: string; industry: Industry; address: string; x: string; y: string; label: string; type: SourceType; medium: Medium;
  tempC: string; powerKW: string; flow: string; hoursPerDay: string; daysPerYear: string; pattern: Pattern; seasonal: Seasonal;
  existingRecovery: string; reuse: ReuseStatus; contaminant: Contaminant; safetyNotes: string; contactName: string; contactEmail: string; contactPhone: string; ack: boolean;
  returnMaxC: string; pressureBarG: string; gasComposition: string; sulphurBearing: boolean; acidDewPointC: string; fuelGas: boolean; sourceSideExchanger: boolean; availabilityPct: string; disposal: string;
};

function toForm(f: Facility | null, s?: HeatSource): Form {
  return {
    company: f?.name ?? '', industry: f?.industry ?? 'Steel', address: f?.address ?? '', x: String(f?.x ?? 30), y: String(f?.y ?? 20),
    label: s?.label ?? '', type: s?.type ?? 'Reheating furnace exhaust', medium: s?.medium ?? 'gas', tempC: s?.tempC?.toString() ?? '', powerKW: s?.powerKW?.toString() ?? '',
    flow: s?.flow ?? '', hoursPerDay: s?.hoursPerDay?.toString() ?? '', daysPerYear: s?.daysPerYear?.toString() ?? '', pattern: s?.pattern ?? 'continuous', seasonal: s?.seasonal ?? 'low',
    existingRecovery: s?.existingRecovery ?? '', reuse: s?.reuse ?? 'no', contaminant: s?.contaminant ?? 'none', safetyNotes: s?.safetyNotes ?? '',
    contactName: f?.contactName ?? '', contactEmail: f?.contactEmail ?? '', contactPhone: f?.contactPhone ?? '', ack: !!s,
    returnMaxC: s?.returnMaxC?.toString() ?? '', pressureBarG: s?.pressureBarG?.toString() ?? '', gasComposition: s?.gasComposition ?? '', sulphurBearing: s?.sulphurBearing ?? false,
    acidDewPointC: s?.acidDewPointC?.toString() ?? '', fuelGas: s?.fuelGas ?? false, sourceSideExchanger: s?.sourceSideExchanger ?? false, availabilityPct: s?.availabilityPct?.toString() ?? '', disposal: s?.currentDisposalCostPerMWh?.toString() ?? '',
  };
}
const num = (v: string) => (v.trim() === '' ? null : Number(v));

function SourceForm({ open, onClose, editing }: { open: boolean; onClose: () => void; editing: HeatSource | null }) {
  const { state, update, facility, toast, notify, user } = useApp();
  const fac = editing ? state.facilities.find((f) => f.id === editing.facilityId) ?? facility : facility;
  const [f, setF] = useState<Form>(() => toForm(fac, editing ?? undefined));
  const [errs, setErrs] = useState<Record<string, string>>({});
  useEffect(() => { if (open) { setF(toForm(fac, editing ?? undefined)); setErrs({}); } }, [open, editing, fac]);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((o) => ({ ...o, [k]: v }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (f.company.trim().length < 2) e.company = 'Required';
    if (!f.address.trim()) e.address = 'Required';
    const x = Number(f.x), y = Number(f.y);
    if (!(x >= 0 && x <= 60)) e.x = '0–60 km'; if (!(y >= 0 && y <= 40)) e.y = '0–40 km';
    if (f.label.trim().length < 3) e.label = 'Give the stream a short name';
    const t = num(f.tempC); if (t == null || isNaN(t) || t < 20 || t > 1600) e.tempC = 'Enter 20–1600 °C';
    const p = num(f.powerKW); if (p != null && (isNaN(p) || p <= 0 || p > 500000)) e.powerKW = 'Enter a positive kW value';
    const h = num(f.hoursPerDay); if (h != null && (isNaN(h) || h < 1 || h > 24)) e.hoursPerDay = '1–24';
    const d = num(f.daysPerYear); if (d != null && (isNaN(d) || d < 1 || d > 366)) e.daysPerYear = '1–366';
    const rm = num(f.returnMaxC); if (rm != null && (isNaN(rm) || rm < 5 || rm > 300)) e.returnMaxC = 'Enter 5–300 °C';
    const av = num(f.availabilityPct); if (av != null && (isNaN(av) || av < 0 || av > 100)) e.availabilityPct = '0–100 %';
    if (f.contactEmail && !/^\S+@\S+\.\S+$/.test(f.contactEmail)) e.contactEmail = 'Invalid email';
    if (!f.ack) e.ack = 'Please acknowledge';
    setErrs(e); return Object.keys(e).length === 0;
  };
  const save = () => {
    if (!validate()) { toast('Please fix the highlighted fields', 'err'); return; }
    const facId = fac?.id ?? uid('f');
    const facility: Facility = {
      ...(fac ?? { id: facId, verification: 'self-reported', description: '', ownerUserId: user!.id }),
      name: f.company.trim(), industry: f.industry, address: f.address.trim(), x: Number(f.x), y: Number(f.y),
      contactName: f.contactName, contactEmail: f.contactEmail, contactPhone: f.contactPhone,
    } as Facility;
    const src: HeatSource = {
      id: editing?.id ?? uid('s'), facilityId: facId, label: f.label.trim(), type: f.type, medium: f.medium, tempC: num(f.tempC), powerKW: num(f.powerKW), flow: f.flow.trim(),
      hoursPerDay: num(f.hoursPerDay), daysPerYear: num(f.daysPerYear), pattern: f.pattern, seasonal: f.seasonal, existingRecovery: f.existingRecovery.trim(), reuse: f.reuse,
      contaminant: f.contaminant, safetyNotes: f.safetyNotes.trim(), createdAt: editing?.createdAt ?? nowISO(),
      returnMaxC: num(f.returnMaxC), pressureBarG: num(f.pressureBarG), gasComposition: f.gasComposition.trim(), sulphurBearing: f.sulphurBearing, acidDewPointC: f.sulphurBearing ? num(f.acidDewPointC) ?? 140 : null,
      fuelGas: f.fuelGas, sourceSideExchanger: f.sourceSideExchanger, availabilityPct: num(f.availabilityPct), currentDisposalCostPerMWh: num(f.disposal),
    };
    update((s) => ({
      ...s,
      facilities: s.facilities.some((x) => x.id === facId) ? s.facilities.map((x) => (x.id === facId ? facility : x)) : [...s.facilities, facility],
      users: fac ? s.users : s.users.map((u) => (u.id === user!.id ? { ...u, facilityId: facId } : u)),
      sources: editing ? s.sources.map((x) => (x.id === editing.id ? src : x)) : [...s.sources, src],
    }));
    if (!editing) notify({ userId: user!.id, kind: 'match', title: 'Heat source registered', body: `${src.label} is now included in matching. Run Smart Matching to see candidates.`, route: 'matching' });
    toast(editing ? 'Heat source updated' : 'Heat source registered');
    onClose();
  };
  const fld = (k: keyof Form) => `input ${errs[k] ? 'invalid' : ''}`;
  const incomplete = !f.powerKW || !f.hoursPerDay || !f.daysPerYear;

  return (
    <Modal open={open} onClose={onClose} wide title={editing ? 'Edit heat source' : 'Register a potential heat source'}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>{editing ? 'Save changes' : 'Register source'}</Button></>}>
      <Notice tone="amber" icon={<LuTriangleAlert />} className="mb-5">
        <b>Registering a source does not establish that its heat is technically or economically recoverable.</b> HEATBRIDGE screens self-reported data; recoverability needs measurements and an engineering study.
      </Notice>
      <h4 className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-3">Facility</h4>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Company / factory name" required error={errs.company}><input className={fld('company')} value={f.company} onChange={(e) => set('company', e.target.value)} /></Field>
        <Field label="Industry category"><select className="input" value={f.industry} onChange={(e) => set('industry', e.target.value as Industry)}>{INDUSTRIES.map((i) => <option key={i}>{i}</option>)}</select></Field>
        <Field label="Industrial area" hint="Picks the map position for you">
          <select className="input" value={state.clusters.find((c) => c.x === Number(f.x) && c.y === Number(f.y))?.id ?? ''} onChange={(e) => { const c = state.clusters.find((k) => k.id === e.target.value); if (!c) return; set('x', String(c.x)); set('y', String(c.y)); if (!f.address.trim()) set('address', `${c.name}, Varuna Industrial Corridor (fictional)`); }}>
            <option value="">Choose an area…</option>{state.clusters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></Field>
        <Field label="Factory address" required error={errs.address}><input className={fld('address')} value={f.address} onChange={(e) => set('address', e.target.value)} /></Field>
        <Field label="Coordinates — km east" error={errs.x} hint="Demo-region grid, or click the map"><input className={fld('x')} inputMode="decimal" value={f.x} onChange={(e) => set('x', e.target.value)} /></Field>
        <Field label="Coordinates — km north" error={errs.y}><input className={fld('y')} inputMode="decimal" value={f.y} onChange={(e) => set('y', e.target.value)} /></Field>
        <div className="sm:col-span-2"><NetworkMap compact height={170} facilities={state.facilities} sources={state.sources} demands={state.demands} hotspots={[]} clusters={state.clusters} matches={[]} onPick={(x, y) => { set('x', String(x)); set('y', String(y)); }} pickPoint={{ x: Number(f.x) || 0, y: Number(f.y) || 0 }} /></div>
      </div>
      <h4 className="text-xs uppercase tracking-wider text-slate-500 font-semibold mt-6 mb-3">Heat stream</h4>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Stream name" required error={errs.label} className="sm:col-span-2"><input className={fld('label')} value={f.label} onChange={(e) => set('label', e.target.value)} placeholder="e.g. Reheating furnace #2 exhaust" /></Field>
        <Field label="Heat source type"><select className="input" value={f.type} onChange={(e) => { const t = e.target.value as SourceType; set('type', t); set('medium', defaultMedium(t)); }}>{SOURCE_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Heat carrier"><select className="input" value={f.medium} onChange={(e) => set('medium', e.target.value as Medium)}><option value="gas">Gas / exhaust</option><option value="liquid">Liquid (water, oil)</option><option value="steam">Steam / condensate</option></select></Field>
        <Field label="Available temperature (°C)" required error={errs.tempC}><input className={fld('tempC')} inputMode="decimal" value={f.tempC} onChange={(e) => set('tempC', e.target.value)} /></Field>
        <Field label="Available thermal power (kW)" error={errs.powerKW} hint="Leave blank if unknown"><input className={fld('powerKW')} inputMode="decimal" value={f.powerKW} onChange={(e) => set('powerKW', e.target.value)} /></Field>
        <Field label="Heat flow (if known)" hint="e.g. 52,000 Nm³/h or 780 m³/h"><input className="input" value={f.flow} onChange={(e) => set('flow', e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Hours / day" error={errs.hoursPerDay}><ChoiceInput ariaLabel="Hours per day" invalid={!!errs.hoursPerDay} inputMode="numeric" options={HOURS_PER_DAY} value={f.hoursPerDay} onChange={(v) => set('hoursPerDay', v)} otherPlaceholder="Hours per day" /></Field>
          <Field label="Days / year" error={errs.daysPerYear}><ChoiceInput ariaLabel="Days per year" invalid={!!errs.daysPerYear} inputMode="numeric" options={DAYS_PER_YEAR} value={f.daysPerYear} onChange={(v) => set('daysPerYear', v)} otherPlaceholder="Days per year" /></Field>
        </div>
        <Field label="Availability pattern"><select className="input" value={f.pattern} onChange={(e) => set('pattern', e.target.value as Pattern)}><option value="continuous">Continuous</option><option value="batch">Batch / campaign</option><option value="intermittent">Intermittent</option></select></Field>
        <Field label="Seasonal variation"><select className="input" value={f.seasonal} onChange={(e) => set('seasonal', e.target.value as Seasonal)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></Field>
        <Field label="Existing heat-recovery systems" className="sm:col-span-2"><ChoiceInput ariaLabel="Existing heat-recovery systems" options={EXISTING_RECOVERY} value={f.existingRecovery} onChange={(v) => set('existingRecovery', v)} otherPlaceholder="e.g. Recuperator + economiser" /></Field>
        <Field label="Is the heat already reused?"><select className="input" value={f.reuse} onChange={(e) => set('reuse', e.target.value as ReuseStatus)}><option value="no">No — currently wasted</option><option value="partial">Partially</option><option value="full">Fully reused</option></select></Field>
        <Field label="Contaminants"><select className="input" value={f.contaminant} onChange={(e) => set('contaminant', e.target.value as Contaminant)}><option value="none">None known</option><option value="dust">Dust / particulates</option><option value="corrosive">Corrosive (SOx, acids, chlorides)</option><option value="toxic">Toxic / flammable</option></select></Field>
        <Field label="Safety restrictions / notes" className="sm:col-span-2"><textarea className="input min-h-[64px]" value={f.safetyNotes} onChange={(e) => set('safetyNotes', e.target.value)} /></Field>
        <div className="sm:col-span-2 mt-1 text-[11px] uppercase tracking-wide text-slate-500">Engineering details — required fields block matching until filled</div>
        <Field label="Max. acceptable return temperature (°C)" required hint="How cold the loop must come back so your process keeps cooling" error={errs.returnMaxC}><input className={fld('returnMaxC')} inputMode="decimal" value={f.returnMaxC} onChange={(e) => set('returnMaxC', e.target.value)} /></Field>
        <Field label="7-day availability (%)" hint="Share of scheduled hours the stream is really there" error={errs.availabilityPct}><ChoiceInput ariaLabel="7-day availability" invalid={!!errs.availabilityPct} inputMode="decimal" options={AVAILABILITY_PCT} value={f.availabilityPct} onChange={(v) => set('availabilityPct', v)} otherPlaceholder="e.g. 93" /></Field>
        {f.medium === 'gas' && <Field label="Gas composition" className="sm:col-span-2" hint="Main components — needed for the safety gate"><ChoiceInput ariaLabel="Gas composition" options={GAS_COMPOSITION} value={f.gasComposition} onChange={(v) => set('gasComposition', v)} otherPlaceholder="e.g. N₂ 71 %, H₂O 17 %, CO₂ 9 %, O₂ 3 %" /></Field>}
        {f.medium === 'steam' && <Field label="Steam pressure (bar g)" hint="Boilers Act check"><ChoiceInput ariaLabel="Steam pressure" inputMode="decimal" options={STEAM_PRESSURE} value={f.pressureBarG} onChange={(v) => set('pressureBarG', v)} otherPlaceholder="bar g" /></Field>}
        <Field label="Current disposal cost (₹/MWh)" hint="Cooling-tower or fan cost you would save"><ChoiceInput ariaLabel="Current disposal cost" inputMode="decimal" options={DISPOSAL_COST} value={f.disposal} onChange={(v) => set('disposal', v)} otherPlaceholder="₹ per MWh" /></Field>
        {f.medium === 'gas' && <div className="sm:col-span-2 grid sm:grid-cols-3 gap-2 text-sm text-slate-300">
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="accent-amber-500" checked={f.sulphurBearing} onChange={(e) => set('sulphurBearing', e.target.checked)} /> Sulphur-bearing (coal, petcoke, oil)</label>
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="accent-amber-500" checked={f.sourceSideExchanger} onChange={(e) => set('sourceSideExchanger', e.target.checked)} /> Exchanger at source (gas never leaves site)</label>
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="accent-amber-500" checked={f.fuelGas} onChange={(e) => set('fuelGas', e.target.checked)} /> This is a fuel gas (BF / coke-oven gas)</label>
          {f.sulphurBearing && <Field label="Acid dew point (°C)" hint="Heat counted only down to dew point + 20 K"><input className="input" inputMode="decimal" value={f.acidDewPointC} onChange={(e) => set('acidDewPointC', e.target.value)} placeholder="140" /></Field>}
        </div>}
      </div>
      <h4 className="text-xs uppercase tracking-wider text-slate-500 font-semibold mt-6 mb-3">Contact</h4>
      <div className="grid sm:grid-cols-3 gap-3">
        <Field label="Name"><input className="input" value={f.contactName} onChange={(e) => set('contactName', e.target.value)} /></Field>
        <Field label="Email" error={errs.contactEmail}><input className={fld('contactEmail')} value={f.contactEmail} onChange={(e) => set('contactEmail', e.target.value)} /></Field>
        <Field label="Phone"><input className="input" value={f.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} /></Field>
      </div>
      {incomplete && <Notice tone="violet" className="mt-4">Power or schedule is missing — the registration will be saved as <b>incomplete</b> and the matching engine will not score it until the data is added.</Notice>}
      <label className="flex items-start gap-2.5 text-sm text-slate-300 mt-4 cursor-pointer">
        <input type="checkbox" className="mt-1 accent-amber-500" checked={f.ack} onChange={(e) => set('ack', e.target.checked)} />
        I understand this registration is self-reported and does not establish technical or economic recoverability.
      </label>
      {errs.ack && <p className="text-xs text-red-400 mt-1">{errs.ack}</p>}
    </Modal>
  );
}

export default function Sources() {
  const { state, user, facility, update, go, toast, intent, clearIntent } = useApp();
  const [q, setQ] = useState('');
  const [type, setType] = useState('all');
  const [scope, setScope] = useState<'all' | 'mine'>(facility && canSupply(user) ? 'mine' : 'all');
  const [form, setForm] = useState(false);
  const [editing, setEditing] = useState<HeatSource | null>(null);
  const [del, setDel] = useState<HeatSource | null>(null);
  useEffect(() => { if (intent.register && canSupply(user)) { setEditing(null); setForm(true); clearIntent(); } }, [intent.register, user, clearIntent]);

  const list = useMemo(() => state.sources.filter((s) => {
    const f = state.facilities.find((x) => x.id === s.facilityId);
    if (scope === 'mine' && s.facilityId !== facility?.id) return false;
    if (type !== 'all' && s.type !== type) return false;
    const t = q.toLowerCase();
    return !t || s.label.toLowerCase().includes(t) || f?.name.toLowerCase().includes(t) || s.type.toLowerCase().includes(t);
  }), [state.sources, state.facilities, scope, type, q, facility]);

  return (
    <>
      <PageHeader eyebrow="Network" title="Heat Sources" subtitle="Potentially recoverable industrial waste heat registered by suppliers. All data is self-reported unless marked verified."
        actions={canSupply(user) ? <Button variant="primary" onClick={() => { setEditing(null); setForm(true); }}><LuPlus /> Register heat source</Button> : <Badge tone="slate">Your role can view sources but not register them</Badge>} />
      <Notice tone="amber" icon={<LuTriangleAlert />} className="mb-4">A registered source is a <b>claim to investigate</b>, not proof that heat is technically or economically recoverable.</Notice>
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="relative flex-1 min-w-[200px]"><LuSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" /><input className="input !pl-9" placeholder="Search by facility, stream or type" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="input !w-auto" value={type} onChange={(e) => setType(e.target.value)} aria-label="Filter by source type"><option value="all">All source types</option>{SOURCE_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
        {facility && <select className="input !w-auto" value={scope} onChange={(e) => setScope(e.target.value as 'all' | 'mine')} aria-label="Scope"><option value="mine">My facility</option><option value="all">Whole network</option></select>}
      </div>
      {list.length === 0 ? (
        <div className="panel"><EmptyState icon={<LuFlame />} title={scope === 'mine' ? 'No heat sources registered yet' : 'No sources match your filters'} body={scope === 'mine' ? 'Register your first stream to include it in matching.' : 'Try clearing the search or switching to the whole network.'}
          action={scope === 'mine' && canSupply(user) ? <Button variant="primary" onClick={() => setForm(true)}><LuPlus /> Register heat source</Button> : <Button onClick={() => { setQ(''); setType('all'); setScope('all'); }}>Clear filters</Button>} /></div>
      ) : (
        <div className="grid md:grid-cols-2 gap-3">
          {list.map((s) => {
            const f = state.facilities.find((x) => x.id === s.facilityId)!;
            const pct = completeness(s); const own = s.facilityId === facility?.id;
            return (
              <article key={s.id} className="panel p-4 sm:p-5 flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs text-slate-400 truncate">{f.name} · {f.industry}</div>
                    <h3 className="text-white font-medium mt-0.5">{s.label}</h3>
                    <div className="flex flex-wrap gap-1.5 mt-2"><Badge tone="heat">{s.type}</Badge><DataTag kind={f.verification} />{pct < 70 && <Badge tone="red">Incomplete</Badge>}{s.reuse !== 'no' && <Badge tone="amber">{s.reuse === 'full' ? 'Fully reused' : 'Partly reused'}</Badge>}<ReliabilityBadge source={s} facility={f} /></div>
                  </div>
                  <div className="text-right shrink-0"><div className="font-display text-2xl text-heat-300 tabular">{fmt(s.tempC)}<span className="text-sm text-slate-400"> °C</span></div></div>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-4 text-xs">
                  <div className="rounded-lg bg-ink-900 p-2.5"><div className="text-slate-500 flex items-center gap-1"><LuZap /> Power</div><div className="text-white mt-0.5 tabular">{s.powerKW != null ? `${fmt(s.powerKW)} kW` : '—'}</div></div>
                  <div className="rounded-lg bg-ink-900 p-2.5"><div className="text-slate-500 flex items-center gap-1"><LuClock /> Schedule</div><div className="text-white mt-0.5 tabular">{s.hoursPerDay ?? '—'} h · {s.daysPerYear ?? '—'} d</div></div>
                  <div className="rounded-lg bg-ink-900 p-2.5"><div className="text-slate-500 flex items-center gap-1"><LuThermometer /> Carrier</div><div className="text-white mt-0.5 capitalize">{s.medium} · {s.pattern}</div></div>
                </div>
                <div className="mt-3 text-xs text-slate-400 space-y-1">
                  {s.existingRecovery && <div><span className="text-slate-500">Existing recovery:</span> {s.existingRecovery}</div>}
                  {s.contaminant !== 'none' && <div className="text-amber-300/90"><span className="text-slate-500">Restrictions:</span> {s.contaminant}{s.safetyNotes ? ` — ${s.safetyNotes}` : ''}</div>}
                </div>
                <div className="mt-3"><div className="flex justify-between text-[11px] text-slate-500 mb-1"><span>Data completeness</span><span>{pct}%</span></div><div className="h-1 rounded-full bg-ink-700"><div className={`h-full rounded-full ${pct >= 70 ? 'bg-cool-400' : 'bg-red-400'}`} style={{ width: pct + '%' }} /></div></div>
                <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-ink-700/60 mt-auto">
                  <Button size="sm" variant="primary" onClick={() => go('matching', { matchSourceId: s.id, autoRun: true })}><LuRadar /> Find matches</Button>
                  <Button size="sm" variant="ghost" onClick={() => go('availability', { availabilitySourceId: s.id })}><LuActivity /> Live data</Button>
                  <Button size="sm" variant="ghost" onClick={() => go('map', { mapFocus: f.id })}><LuMapPin /> Map</Button>
                  {own && canSupply(user) && <><Button size="sm" variant="ghost" onClick={() => { setEditing(s); setForm(true); }}><LuPencil /> Edit</Button>
                    <Button size="sm" variant="ghost" className="!text-red-300" onClick={() => setDel(s)}><LuTrash2 /> Delete</Button></>}
                </div>
              </article>
            );
          })}
        </div>
      )}
      <SourceForm open={form} onClose={() => setForm(false)} editing={editing} />
      <Modal open={!!del} onClose={() => setDel(null)} title="Delete heat source?" footer={<><Button onClick={() => setDel(null)}>Cancel</Button><Button variant="danger" onClick={() => { update((s) => ({ ...s, sources: s.sources.filter((x) => x.id !== del!.id) })); toast('Heat source deleted', 'info'); setDel(null); }}>Delete</Button></>}>
        <p className="text-sm text-slate-300">“{del?.label}” will be removed from matching. Saved matches that reference it will no longer resolve.</p>
      </Modal>
    </>
  );
}
