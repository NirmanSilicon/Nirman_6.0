import { useEffect, useMemo, useState } from 'react';
import { LuPlus, LuSearch, LuRadar, LuMapPin, LuPencil, LuTrash2, LuFactory, LuZap, LuClock, LuIndianRupee } from 'react-icons/lu';
import { useApp, canConsume } from '../lib/store';
import { Badge, Button, DataTag, EmptyState, Field, Modal, Notice, PageHeader } from '../components/ui';
import { ChoiceInput } from '../components/ui';
import { HOURS_PER_DAY, DAYS_PER_YEAR, PROCESSES, HEATING_METHODS, SEASONAL_NEEDS, BOILER_EFF, RETURN_TEMP } from '../lib/formOptions';
import { NetworkMap } from '../components/NetworkMap';
import type { Consistency, Facility, Fuel, HeatDemand, Industry } from '../types';
import { FUELS, fmt, inr, nowISO, uid } from '../lib/util';
import { INDUSTRIES } from './Sources';

export const CATEGORIES = ['Food processing', 'Textile manufacturing', 'Chemical processing', 'Paper mills', 'Cement production', 'Preheating operations', 'Industrial drying', 'Water heating', 'Hospitals & healthcare', 'Buildings — hot water', 'Buildings — absorption cooling', 'Campuses & institutions'];

type Form = { company: string; industry: Industry; address: string; x: string; y: string; process: string; category: string; tempC: string; powerKW: string; hoursPerDay: string; daysPerYear: string; currentMethod: string; fuel: Fuel; spend: string; consistency: Consistency; seasonal: string; hazardousArea: boolean; notes: string; contactName: string; contactEmail: string; contactPhone: string; minLoadKW: string; boilerEff: string; fuelPrice: string; returnC: string; isCooling: boolean };
const toForm = (f: Facility | null, d?: HeatDemand): Form => ({
  company: f?.name ?? '', industry: f?.industry ?? 'Food Processing', address: f?.address ?? '', x: String(f?.x ?? 30), y: String(f?.y ?? 20),
  process: d?.process ?? '', category: d?.category ?? 'Food processing', tempC: d?.tempC?.toString() ?? '', powerKW: d?.powerKW?.toString() ?? '', hoursPerDay: d?.hoursPerDay?.toString() ?? '', daysPerYear: d?.daysPerYear?.toString() ?? '',
  currentMethod: d?.currentMethod ?? '', fuel: d?.fuel ?? 'natural_gas', spend: d?.annualSpendINR?.toString() ?? '', consistency: d?.consistency ?? 'moderate', seasonal: d?.seasonal ?? '', hazardousArea: d?.hazardousArea ?? false, notes: d?.notes ?? '',
  contactName: f?.contactName ?? '', contactEmail: f?.contactEmail ?? '', contactPhone: f?.contactPhone ?? '',
  minLoadKW: d?.minLoadKW?.toString() ?? '', boilerEff: d?.boilerEff != null ? String(Math.round(d.boilerEff * 100)) : '', fuelPrice: d?.fuelPricePerUnit?.toString() ?? '', returnC: d?.returnC?.toString() ?? '', isCooling: d?.isCooling ?? false,
});
const num = (v: string) => (v.trim() === '' ? null : Number(v.replace(/,/g, '')));

function DemandForm({ open, onClose, editing }: { open: boolean; onClose: () => void; editing: HeatDemand | null }) {
  const { state, update, facility, toast, notify, user } = useApp();
  const fac = editing ? state.facilities.find((f) => f.id === editing.facilityId) ?? facility : facility;
  const [f, setF] = useState<Form>(() => toForm(fac, editing ?? undefined));
  const [errs, setErrs] = useState<Record<string, string>>({});
  useEffect(() => { if (open) { setF(toForm(fac, editing ?? undefined)); setErrs({}); } }, [open, editing, fac]);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((o) => ({ ...o, [k]: v }));
  const fld = (k: string) => `input ${errs[k] ? 'invalid' : ''}`;

  const save = () => {
    const e: Record<string, string> = {};
    if (f.company.trim().length < 2) e.company = 'Required';
    if (!f.address.trim()) e.address = 'Required';
    if (!(Number(f.x) >= 0 && Number(f.x) <= 60)) e.x = '0–60 km'; if (!(Number(f.y) >= 0 && Number(f.y) <= 40)) e.y = '0–40 km';
    if (f.process.trim().length < 3) e.process = 'Describe the process';
    const t = num(f.tempC); if (t == null || isNaN(t) || t < 20 || t > 1200) e.tempC = 'Enter 20–1200 °C';
    const p = num(f.powerKW); if (p != null && (isNaN(p) || p <= 0)) e.powerKW = 'Positive kW';
    const h = num(f.hoursPerDay); if (h != null && (isNaN(h) || h < 1 || h > 24)) e.hoursPerDay = '1–24';
    const d = num(f.daysPerYear); if (d != null && (isNaN(d) || d < 1 || d > 366)) e.daysPerYear = '1–366';
    const sp = num(f.spend); if (sp != null && (isNaN(sp) || sp < 0)) e.spend = 'Enter rupees per year';
    if (!f.currentMethod.trim()) e.currentMethod = 'Required';
    const ml = num(f.minLoadKW); if (ml != null && (isNaN(ml) || ml < 0 || (p != null && ml > p))) e.minLoadKW = 'Between 0 and the design load';
    const be = num(f.boilerEff); if (be != null && (isNaN(be) || be < 30 || be > 100)) e.boilerEff = '30–100 %';
    const fp = num(f.fuelPrice); if (fp != null && (isNaN(fp) || fp <= 0)) e.fuelPrice = 'Positive price';
    const rc = num(f.returnC); if (rc != null && (isNaN(rc) || (t != null && rc >= t))) e.returnC = 'Below the required temperature';
    if (f.contactEmail && !/^\S+@\S+\.\S+$/.test(f.contactEmail)) e.contactEmail = 'Invalid email';
    setErrs(e);
    if (Object.keys(e).length) { toast('Please fix the highlighted fields', 'err'); return; }
    const facId = fac?.id ?? uid('f');
    const facility = { ...(fac ?? { id: facId, verification: 'self-reported', description: '', ownerUserId: user!.id }), name: f.company.trim(), industry: f.industry, address: f.address.trim(), x: Number(f.x), y: Number(f.y), contactName: f.contactName, contactEmail: f.contactEmail, contactPhone: f.contactPhone } as Facility;
    const dem: HeatDemand = { id: editing?.id ?? uid('d'), facilityId: facId, process: f.process.trim(), category: f.category, tempC: t, powerKW: p, hoursPerDay: h, daysPerYear: d, currentMethod: f.currentMethod.trim(), fuel: f.fuel, annualSpendINR: sp, consistency: f.consistency, seasonal: f.seasonal, hazardousArea: f.hazardousArea, notes: f.notes, createdAt: editing?.createdAt ?? nowISO(),
      minLoadKW: num(f.minLoadKW), boilerEff: num(f.boilerEff) != null ? num(f.boilerEff)! / 100 : null, fuelPricePerUnit: num(f.fuelPrice), returnC: num(f.returnC), isCooling: f.isCooling };
    update((s) => ({
      ...s,
      facilities: s.facilities.some((x) => x.id === facId) ? s.facilities.map((x) => (x.id === facId ? facility : x)) : [...s.facilities, facility],
      users: fac ? s.users : s.users.map((u) => (u.id === user!.id ? { ...u, facilityId: facId } : u)),
      demands: editing ? s.demands.map((x) => (x.id === editing.id ? dem : x)) : [...s.demands, dem],
    }));
    if (!editing) notify({ userId: user!.id, kind: 'match', title: 'Heat demand registered', body: `${dem.process} is now included in matching.`, route: 'matching' });
    toast(editing ? 'Heat demand updated' : 'Heat demand registered'); onClose();
  };

  return (
    <Modal open={open} onClose={onClose} wide title={editing ? 'Edit heat demand' : 'Register a thermal-energy requirement'}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="cool" onClick={save}>{editing ? 'Save changes' : 'Register demand'}</Button></>}>
      <h4 className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-3">Facility</h4>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Company name" required error={errs.company}><input className={fld('company')} value={f.company} onChange={(e) => set('company', e.target.value)} /></Field>
        <Field label="Industry category"><select className="input" value={f.industry} onChange={(e) => set('industry', e.target.value as Industry)}>{INDUSTRIES.map((i) => <option key={i}>{i}</option>)}</select></Field>
        <Field label="Industrial area" hint="Picks the map position for you">
          <select className="input" value={state.clusters.find((c) => c.x === Number(f.x) && c.y === Number(f.y))?.id ?? ''} onChange={(e) => { const c = state.clusters.find((k) => k.id === e.target.value); if (!c) return; set('x', String(c.x)); set('y', String(c.y)); if (!f.address.trim()) set('address', `${c.name}, Varuna Industrial Corridor (fictional)`); }}>
            <option value="">Choose an area…</option>{state.clusters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></Field>
        <Field label="Location / address" required error={errs.address}><input className={fld('address')} value={f.address} onChange={(e) => set('address', e.target.value)} /></Field>
        <Field label="km east" error={errs.x}><input className={fld('x')} value={f.x} onChange={(e) => set('x', e.target.value)} /></Field>
        <Field label="km north" error={errs.y}><input className={fld('y')} value={f.y} onChange={(e) => set('y', e.target.value)} /></Field>
        <div className="sm:col-span-2"><NetworkMap compact height={160} facilities={state.facilities} sources={state.sources} demands={state.demands} hotspots={[]} clusters={state.clusters} matches={[]} onPick={(x, y) => { set('x', String(x)); set('y', String(y)); }} pickPoint={{ x: Number(f.x) || 0, y: Number(f.y) || 0 }} /></div>
      </div>
      <h4 className="text-xs uppercase tracking-wider text-slate-500 font-semibold mt-6 mb-3">Heat requirement</h4>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Process" required error={errs.process}><ChoiceInput ariaLabel="Process" invalid={!!errs.process} options={PROCESSES} value={f.process} onChange={(v) => set('process', v)} otherPlaceholder="Describe the process" /></Field>
        <Field label="Use category"><select className="input" value={f.category} onChange={(e) => set('category', e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Required temperature (°C)" required error={errs.tempC}><input className={fld('tempC')} value={f.tempC} onChange={(e) => set('tempC', e.target.value)} /></Field>
        <Field label="Required thermal power (kW)" error={errs.powerKW} hint="Leave blank if unknown"><input className={fld('powerKW')} value={f.powerKW} onChange={(e) => set('powerKW', e.target.value)} /></Field>
        <Field label="Operating hours / day" error={errs.hoursPerDay}><ChoiceInput ariaLabel="Operating hours per day" invalid={!!errs.hoursPerDay} inputMode="numeric" options={HOURS_PER_DAY} value={f.hoursPerDay} onChange={(v) => set('hoursPerDay', v)} otherPlaceholder="Hours per day" /></Field>
        <Field label="Operating days / year" error={errs.daysPerYear}><ChoiceInput ariaLabel="Operating days per year" invalid={!!errs.daysPerYear} inputMode="numeric" options={DAYS_PER_YEAR} value={f.daysPerYear} onChange={(v) => set('daysPerYear', v)} otherPlaceholder="Days per year" /></Field>
        <Field label="Current heating method" required error={errs.currentMethod}><ChoiceInput ariaLabel="Current heating method" invalid={!!errs.currentMethod} options={HEATING_METHODS} value={f.currentMethod} onChange={(v) => set('currentMethod', v)} otherPlaceholder="e.g. Rice-husk thermic-fluid heater" /></Field>
        <Field label="Fuel displaced"><select className="input" value={f.fuel} onChange={(e) => set('fuel', e.target.value as Fuel)}>{Object.entries(FUELS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></Field>
        <Field label="Current energy expenditure (₹ / year)" error={errs.spend}><input className={fld('spend')} value={f.spend} onChange={(e) => set('spend', e.target.value)} placeholder="e.g. 41000000" /></Field>
        <Field label="Required heat consistency"><select className="input" value={f.consistency} onChange={(e) => set('consistency', e.target.value as Consistency)}><option value="strict">Strict — no interruptions</option><option value="moderate">Moderate — short gaps OK</option><option value="flexible">Flexible — storage / backup available</option></select></Field>
        <Field label="Seasonal requirements" className="sm:col-span-2"><ChoiceInput ariaLabel="Seasonal requirements" options={SEASONAL_NEEDS} value={f.seasonal} onChange={(v) => set('seasonal', v)} otherPlaceholder="e.g. Peak during wedding season" /></Field>
        <label className="sm:col-span-2 flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer"><input type="checkbox" className="accent-cyan-400" checked={f.hazardousArea} onChange={(e) => set('hazardousArea', e.target.checked)} /> The heat-use point is inside a classified hazardous area</label>
        <div className="sm:col-span-2 mt-1 text-[11px] uppercase tracking-wide text-slate-500">Engineering details — required fields block matching until filled</div>
        <Field label="Minimum load (kW)" required hint="Lowest expected demand — heat loss is checked here" error={errs.minLoadKW}><input className={fld('minLoadKW')} inputMode="decimal" value={f.minLoadKW} onChange={(e) => set('minLoadKW', e.target.value)} /></Field>
        <Field label="Return temperature (°C)" hint="Temperature you send the loop back at" error={errs.returnC}><ChoiceInput ariaLabel="Return temperature" invalid={!!errs.returnC} inputMode="decimal" options={RETURN_TEMP} value={f.returnC} onChange={(v) => set('returnC', v)} otherPlaceholder="°C" /></Field>
        <Field label="Current boiler / heater efficiency (%)" required error={errs.boilerEff}><ChoiceInput ariaLabel="Current boiler efficiency" invalid={!!errs.boilerEff} inputMode="decimal" options={BOILER_EFF} value={f.boilerEff} onChange={(v) => set('boilerEff', v)} otherPlaceholder="e.g. 78" /></Field>
        <Field label="Fuel price (₹ per kg / SCM / kWh)" required hint="Used for your avoided cost of heat" error={errs.fuelPrice}><input className={fld('fuelPrice')} inputMode="decimal" value={f.fuelPrice} onChange={(e) => set('fuelPrice', e.target.value)} placeholder="e.g. 5.6 for coal per kg" /></Field>
        <label className="sm:col-span-2 flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer"><input type="checkbox" className="accent-cyan-400" checked={f.isCooling} onChange={(e) => set('isCooling', e.target.checked)} /> Part of this demand is cooling (served by an absorption chiller)</label>
        <Field label="Notes" className="sm:col-span-2"><textarea className="input min-h-[56px]" value={f.notes} onChange={(e) => set('notes', e.target.value)} /></Field>
      </div>
      <h4 className="text-xs uppercase tracking-wider text-slate-500 font-semibold mt-6 mb-3">Contact</h4>
      <div className="grid sm:grid-cols-3 gap-3">
        <Field label="Name"><input className="input" value={f.contactName} onChange={(e) => set('contactName', e.target.value)} /></Field>
        <Field label="Email" error={errs.contactEmail}><input className={fld('contactEmail')} value={f.contactEmail} onChange={(e) => set('contactEmail', e.target.value)} /></Field>
        <Field label="Phone"><input className="input" value={f.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} /></Field>
      </div>
    </Modal>
  );
}

export default function Consumers() {
  const { state, user, facility, update, go, toast, intent, clearIntent } = useApp();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [scope, setScope] = useState<'all' | 'mine'>(facility && canConsume(user) ? 'mine' : 'all');
  const [form, setForm] = useState(false);
  const [editing, setEditing] = useState<HeatDemand | null>(null);
  const [del, setDel] = useState<HeatDemand | null>(null);
  useEffect(() => { if (intent.register && canConsume(user)) { setEditing(null); setForm(true); clearIntent(); } }, [intent.register, user, clearIntent]);

  const list = useMemo(() => state.demands.filter((d) => {
    const f = state.facilities.find((x) => x.id === d.facilityId);
    if (scope === 'mine' && d.facilityId !== facility?.id) return false;
    if (cat !== 'all' && d.category !== cat) return false;
    const t = q.toLowerCase();
    return !t || d.process.toLowerCase().includes(t) || f?.name.toLowerCase().includes(t);
  }), [state.demands, state.facilities, scope, cat, q, facility]);

  return (
    <>
      <PageHeader eyebrow="Network" title="Heat Consumers" subtitle="Thermal-energy requirements registered by industries that currently generate their own heat."
        actions={canConsume(user) ? <Button variant="cool" onClick={() => { setEditing(null); setForm(true); }}><LuPlus /> Register heat demand</Button> : <Badge tone="slate">Your role can view demands but not register them</Badge>} />
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="relative flex-1 min-w-[200px]"><LuSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" /><input className="input !pl-9" placeholder="Search by facility or process" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="input !w-auto" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter by category"><option value="all">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        {facility && <select className="input !w-auto" value={scope} onChange={(e) => setScope(e.target.value as 'all' | 'mine')} aria-label="Scope"><option value="mine">My facility</option><option value="all">Whole network</option></select>}
      </div>
      {list.length === 0 ? (
        <div className="panel"><EmptyState icon={<LuFactory />} title={scope === 'mine' ? 'No heat demands registered yet' : 'No demands match your filters'} body={scope === 'mine' ? 'Tell HEATBRIDGE what heat you need and it will screen nearby sources.' : 'Try clearing filters.'}
          action={scope === 'mine' && canConsume(user) ? <Button variant="cool" onClick={() => setForm(true)}><LuPlus /> Register heat demand</Button> : <Button onClick={() => { setQ(''); setCat('all'); setScope('all'); }}>Clear filters</Button>} /></div>
      ) : (
        <div className="grid md:grid-cols-2 gap-3">
          {list.map((d) => {
            const f = state.facilities.find((x) => x.id === d.facilityId)!;
            const own = d.facilityId === facility?.id;
            const incomplete = d.powerKW == null || d.hoursPerDay == null || d.daysPerYear == null;
            return (
              <article key={d.id} className="panel p-4 sm:p-5 flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs text-slate-400">{f.name} · {f.industry}</div>
                    <h3 className="text-white font-medium mt-0.5">{d.process}</h3>
                    <div className="flex flex-wrap gap-1.5 mt-2"><Badge tone="cool">{d.category}</Badge><DataTag kind={f.verification} />{incomplete && <Badge tone="red">Incomplete</Badge>}{d.hazardousArea && <Badge tone="amber">Hazardous area</Badge>}</div>
                  </div>
                  <div className="text-right shrink-0"><div className="text-[10px] text-slate-500">needs</div><div className="font-display text-2xl text-cool-300 tabular">{fmt(d.tempC)}<span className="text-sm text-slate-400"> °C</span></div></div>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-4 text-xs">
                  <div className="rounded-lg bg-ink-900 p-2.5"><div className="text-slate-500 flex items-center gap-1"><LuZap /> Power</div><div className="text-white mt-0.5 tabular">{d.powerKW != null ? `${fmt(d.powerKW)} kW` : '—'}</div></div>
                  <div className="rounded-lg bg-ink-900 p-2.5"><div className="text-slate-500 flex items-center gap-1"><LuClock /> Schedule</div><div className="text-white mt-0.5 tabular">{d.hoursPerDay ?? '—'} h · {d.daysPerYear ?? '—'} d</div></div>
                  <div className="rounded-lg bg-ink-900 p-2.5"><div className="text-slate-500 flex items-center gap-1"><LuIndianRupee /> Spend</div><div className="text-white mt-0.5 tabular">{d.annualSpendINR ? `${inr(d.annualSpendINR)}/yr` : '—'}</div></div>
                </div>
                <div className="mt-3 text-xs text-slate-400 space-y-1">
                  <div><span className="text-slate-500">Current:</span> {d.currentMethod} ({FUELS[d.fuel].label}) · <span className="capitalize">{d.consistency}</span> consistency</div>
                  {d.seasonal && <div><span className="text-slate-500">Seasonal:</span> {d.seasonal}</div>}
                </div>
                <div className="flex flex-wrap gap-2 pt-4 mt-4 border-t border-ink-700/60 mt-auto">
                  <Button size="sm" variant="cool" onClick={() => go('matching', { matchDemandId: d.id, autoRun: true })}><LuRadar /> Find heat sources</Button>
                  <Button size="sm" variant="ghost" onClick={() => go('map', { mapFocus: f.id })}><LuMapPin /> Map</Button>
                  {own && canConsume(user) && <><Button size="sm" variant="ghost" onClick={() => { setEditing(d); setForm(true); }}><LuPencil /> Edit</Button><Button size="sm" variant="ghost" className="!text-red-300" onClick={() => setDel(d)}><LuTrash2 /> Delete</Button></>}
                </div>
              </article>
            );
          })}
        </div>
      )}
      {list.some((d) => d.powerKW == null) && <Notice tone="violet" className="mt-4">Incomplete registrations stay visible but are not scored until thermal power and schedule are provided.</Notice>}
      <DemandForm open={form} onClose={() => setForm(false)} editing={editing} />
      <Modal open={!!del} onClose={() => setDel(null)} title="Delete heat demand?" footer={<><Button onClick={() => setDel(null)}>Cancel</Button><Button variant="danger" onClick={() => { update((s) => ({ ...s, demands: s.demands.filter((x) => x.id !== del!.id) })); toast('Heat demand deleted', 'info'); setDel(null); }}>Delete</Button></>}>
        <p className="text-sm text-slate-300">“{del?.process}” will be removed from matching.</p>
      </Modal>
    </>
  );
}
