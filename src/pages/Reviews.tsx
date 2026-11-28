import { useState } from 'react';
import { LuStar, LuFlag, LuPenLine, LuShieldCheck } from 'react-icons/lu';
import { useApp } from '../lib/store';
import { Badge, Button, Card, EmptyState, Field, Modal, Notice, PageHeader } from '../components/ui';
import type { Collaboration } from '../types';
import { fmtDate, nowISO, uid } from '../lib/util';

const Stars = ({ n, size = 14, onPick }: { n: number; size?: number; onPick?: (n: number) => void }) => (
  <span className="inline-flex gap-0.5" role={onPick ? 'radiogroup' : undefined} aria-label={`${n} of 5 stars`}>
    {[1, 2, 3, 4, 5].map((i) => {
      const el = <LuStar size={size} className={i <= Math.round(n) ? 'text-heat-400 fill-heat-400' : 'text-ink-500'} />;
      return onPick ? <button key={i} type="button" role="radio" aria-checked={i === n} aria-label={`${i} stars`} onClick={() => onPick(i)} className="cursor-pointer p-0.5">{el}</button> : <span key={i}>{el}</span>;
    })}
  </span>
);

export default function Reviews() {
  const { state, user, facility, update, toast, notify } = useApp();
  const [writing, setWriting] = useState<Collaboration | null>(null);
  const [form, setForm] = useState({ rating: 0, title: '', body: '' });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [flagOpen, setFlagOpen] = useState(false);
  const [flag, setFlag] = useState({ target: '', field: 'Location', details: '' });
  const [filter, setFilter] = useState('all');

  const rated = state.facilities.map((f) => { const rs = state.reviews.filter((r) => r.subjectFacilityId === f.id); return { f, rs, avg: rs.length ? rs.reduce((s, r) => s + r.rating, 0) / rs.length : 0 }; }).filter((x) => x.rs.length).sort((a, b) => b.avg - a.avg);
  const myCollabs = state.collaborations.filter((c) => facility && (c.supplierFacilityId === facility.id || c.consumerFacilityId === facility.id));
  const reviews = state.reviews.filter((r) => filter === 'all' || r.subjectFacilityId === filter).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const name = (id: string) => state.facilities.find((f) => f.id === id)?.name ?? '—';

  const submit = () => {
    const e: Record<string, string> = {};
    if (!form.rating) e.rating = 'Choose a rating';
    if (form.title.trim().length < 4) e.title = 'Add a short title';
    if (form.body.trim().length < 20) e.body = 'At least 20 characters, please';
    setErrs(e); if (Object.keys(e).length) return;
    const subject = writing!.supplierFacilityId === facility!.id ? writing!.consumerFacilityId : writing!.supplierFacilityId;
    update((s) => ({ ...s, reviews: [{ id: uid('r'), collaborationId: writing!.id, authorFacilityId: facility!.id, subjectFacilityId: subject, rating: form.rating, title: form.title.trim(), body: form.body.trim(), createdAt: nowISO() }, ...s.reviews] }));
    toast('Review published'); setWriting(null);
  };

  return (
    <>
      <PageHeader eyebrow="Trust" title="Ratings & Reviews" subtitle="Feedback from businesses that completed a collaboration through HEATBRIDGE."
        actions={<Button onClick={() => { setFlag({ target: state.facilities[0].id, field: 'Location', details: '' }); setFlagOpen(true); }}><LuFlag /> Report inaccurate information</Button>} />
      <Notice tone="cool" icon={<LuShieldCheck />} className="mb-4">Only parties to a <b>completed</b> collaboration can rate each other — one review per party per collaboration. All companies and reviews here are fictional demo data.</Notice>
      <div className="grid lg:grid-cols-[1fr_360px] gap-4 items-start">
        <div className="space-y-4">
          {facility && (
            <Card title="Your collaborations" subtitle={facility.name}>
              {myCollabs.length === 0 ? <p className="text-sm text-slate-400">No collaborations yet. Mark a conversation “Completed” in Messages once an exchange is live.</p> : (
                <ul className="space-y-2">{myCollabs.map((c) => {
                  const other = c.supplierFacilityId === facility.id ? c.consumerFacilityId : c.supplierFacilityId;
                  const done = state.reviews.some((r) => r.collaborationId === c.id && r.authorFacilityId === facility.id);
                  return (
                    <li key={c.id} className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-xl bg-ink-900 border border-ink-700/60">
                      <div className="flex-1 min-w-0"><div className="text-sm text-white">{c.title}</div><div className="text-xs text-slate-400">with {name(other)} · {c.status === 'completed' ? `completed ${fmtDate(c.completedAt)}` : 'in progress'}</div></div>
                      {c.status !== 'completed' ? <Badge tone="amber">Reviews open after completion</Badge> : done ? <Badge tone="green">Reviewed</Badge> : <Button size="sm" variant="primary" onClick={() => { setWriting(c); setForm({ rating: 0, title: '', body: '' }); setErrs({}); }}><LuPenLine /> Write review</Button>}
                    </li>);
                })}</ul>
              )}
            </Card>
          )}
          <Card title="Reviews" action={<select className="input !w-auto !h-8 !py-0 !text-xs" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by company"><option value="all">All companies</option>{rated.map(({ f }) => <option key={f.id} value={f.id}>{f.name}</option>)}</select>}>
            {reviews.length === 0 ? <EmptyState icon={<LuStar />} title="No reviews" body="Reviews appear after collaborations complete." /> : (
              <ul className="space-y-4">{reviews.map((r) => { const col = state.collaborations.find((c) => c.id === r.collaborationId); return (
                <li key={r.id} className="border-b border-ink-700/60 pb-4 last:border-0 last:pb-0">
                  <div className="flex items-center justify-between gap-3 flex-wrap"><div className="flex items-center gap-2"><Stars n={r.rating} /><span className="text-white text-sm font-medium">{r.title}</span></div><span className="text-[11px] text-slate-500">{fmtDate(r.createdAt)}</span></div>
                  <p className="text-sm text-slate-300 mt-1.5">{r.body}</p>
                  <div className="text-xs text-slate-500 mt-1.5">{name(r.authorFacilityId)} reviewed <span className="text-slate-300">{name(r.subjectFacilityId)}</span> · {col?.title} <Badge tone="green" className="ml-1">Completed collaboration</Badge></div>
                </li>); })}</ul>
            )}
          </Card>
        </div>
        <div className="space-y-4">
          <Card title="Company ratings">
            {rated.length === 0 ? <p className="text-sm text-slate-400">No ratings yet.</p> : <ul className="space-y-3">{rated.map(({ f, rs, avg }) => (
              <li key={f.id} className="flex items-center gap-3"><div className="flex-1 min-w-0"><div className="text-sm text-white truncate">{f.name}</div><div className="flex items-center gap-2"><Stars n={avg} size={12} /><span className="text-xs text-slate-400">{avg.toFixed(1)} · {rs.length} review{rs.length > 1 ? 's' : ''}</span></div></div></li>))}</ul>}
            <p className="text-[11px] text-slate-500 mt-4">Facilities without completed collaborations show no rating rather than a default score.</p>
          </Card>
          <Card title="Your data-accuracy reports">
            {state.flags.filter((x) => x.reporterUserId === user?.id).length === 0 ? <p className="text-sm text-slate-400">Spotted a wrong temperature, location or contact? Report it and moderators review it.</p> : (
              <ul className="space-y-2">{state.flags.filter((x) => x.reporterUserId === user?.id).map((x) => <li key={x.id} className="text-sm"><div className="text-white">{name(x.targetFacilityId)} — {x.field}</div><div className="text-xs text-slate-400">{x.details}</div><Badge tone="amber" className="mt-1 capitalize">{x.status}</Badge></li>)}</ul>
            )}
          </Card>
        </div>
      </div>

      <Modal open={!!writing} onClose={() => setWriting(null)} title={`Review ${writing ? name(writing.supplierFacilityId === facility?.id ? writing.consumerFacilityId : writing.supplierFacilityId) : ''}`} footer={<><Button onClick={() => setWriting(null)}>Cancel</Button><Button variant="primary" onClick={submit}>Publish review</Button></>}>
        <div className="space-y-4">
          <Field label="Overall experience" error={errs.rating}><Stars n={form.rating} size={24} onPick={(n) => setForm({ ...form, rating: n })} /></Field>
          <Field label="Title" error={errs.title}><input className={`input ${errs.title ? 'invalid' : ''}`} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Your review" error={errs.body} hint="Data sharing, responsiveness, reliability of supply, safety practices"><textarea className={`input min-h-[110px] ${errs.body ? 'invalid' : ''}`} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></Field>
        </div>
      </Modal>
      <Modal open={flagOpen} onClose={() => setFlagOpen(false)} title="Report inaccurate information" footer={<><Button onClick={() => setFlagOpen(false)}>Cancel</Button><Button variant="primary" onClick={() => {
        if (flag.details.trim().length < 10) { toast('Describe what is inaccurate (10+ characters)', 'err'); return; }
        update((s) => ({ ...s, flags: [{ id: uid('fl'), reporterUserId: user!.id, targetFacilityId: flag.target, field: flag.field, details: flag.details.trim(), status: 'submitted', createdAt: nowISO() }, ...s.flags] }));
        notify({ userId: user!.id, kind: 'system', title: 'Report submitted for moderation', body: `${name(flag.target)} — ${flag.field}`, route: 'reviews' });
        toast('Thanks — your report was submitted'); setFlagOpen(false);
      }}>Submit report</Button></>}>
        <div className="space-y-3">
          <Field label="Company / facility"><select className="input" value={flag.target} onChange={(e) => setFlag({ ...flag, target: e.target.value })}>{state.facilities.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></Field>
          <Field label="What is inaccurate?"><select className="input" value={flag.field} onChange={(e) => setFlag({ ...flag, field: e.target.value })}>{['Location', 'Temperature', 'Thermal power', 'Operating schedule', 'Contact details', 'Company identity', 'Review content', 'Other'].map((x) => <option key={x}>{x}</option>)}</select></Field>
          <Field label="Details"><textarea className="input min-h-[90px]" value={flag.details} onChange={(e) => setFlag({ ...flag, details: e.target.value })} /></Field>
        </div>
      </Modal>
    </>
  );
}
