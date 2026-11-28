import { useEffect, useMemo, useRef, useState } from 'react';
import { LuSend, LuBuilding2, LuClipboardList, LuHandshake, LuCheck, LuX, LuMessageSquare, LuArrowLeft, LuClock, LuInbox, LuFilePen } from 'react-icons/lu';
import { useApp } from '../lib/store';
import { Badge, Button, EmptyState, Field, Modal, Notice, PageHeader, Tabs } from '../components/ui';
import { postMessage, respondToConnection, simulateReply } from '../lib/actions';
import { fmt, fmtTime, inr, nowISO, timeAgo, uid } from '../lib/util';
import type { Conversation, Message } from '../types';

const STATUS: Conversation['status'][] = ['exploring', 'technical-review', 'negotiating', 'agreement', 'completed'];
const statusLabel: Record<Conversation['status'], string> = { exploring: 'Exploring', 'technical-review': 'Technical review', negotiating: 'Negotiating', agreement: 'Agreement drafted', completed: 'Completed' };
const INFO_ITEMS = ['Hourly load / availability profile (1 typical week)', 'Measured temperature & flow logs', 'Flue-gas / fluid composition analysis', 'Return-water temperature', 'Plot plan with possible pipe-entry point', 'Planned shutdown calendar', 'Existing heat-exchanger datasheets'];

function Bubble({ m, mine, facName }: { m: Message; mine: boolean; facName: string }) {
  if (m.kind === 'system') return <div className="text-center text-[11px] text-slate-500 my-3 px-6">{m.text} · {fmtTime(m.createdAt)}</div>;
  const p = m.payload ?? {};
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'} my-2`}>
      <div className={`max-w-[85%] sm:max-w-[70%] rounded-2xl px-4 py-2.5 ${mine ? 'bg-gradient-to-br from-heat-500/25 to-ember-500/15 border border-heat-500/30 rounded-br-md' : 'bg-ink-700/70 border border-ink-600/60 rounded-bl-md'}`}>
        {!mine && <div className="text-[11px] text-cool-300 mb-0.5">{facName}{m.simulated && <span className="text-violet-300"> · simulated reply</span>}</div>}
        {m.kind === 'facility' && <div className="text-xs"><div className="flex items-center gap-1.5 text-heat-300 font-medium mb-1"><LuBuilding2 /> Shared facility details</div>
          <div className="text-slate-200">{String(p.name)} · {String(p.industry)}</div><div className="text-slate-400">{String(p.address)}</div>
          {(p.streams as string[] | undefined)?.map((s) => <div key={s} className="text-slate-300 mt-0.5">• {s}</div>)}<div className="text-slate-400 mt-1">Contact: {String(p.contact)}</div></div>}
        {m.kind === 'info-request' && <div className="text-xs"><div className="flex items-center gap-1.5 text-cool-300 font-medium mb-1"><LuClipboardList /> Request for technical information</div>
          <ul className="text-slate-200 space-y-0.5">{(p.items as string[]).map((i) => <li key={i}>☐ {i}</li>)}</ul>{p.note ? <div className="text-slate-400 mt-1">{String(p.note)}</div> : null}</div>}
        {m.kind === 'proposal' && <div className="text-xs"><div className="flex items-center gap-1.5 text-emerald-300 font-medium mb-1"><LuFilePen /> Draft exchange terms (non-binding)</div>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-slate-200"><dt className="text-slate-400">Heat price</dt><dd>{inr(Number(p.price))}/kWh</dd><dt className="text-slate-400">Volume</dt><dd>{fmt(Number(p.volume))} MWh/yr</dd><dt className="text-slate-400">Term</dt><dd>{String(p.term)} years</dd><dt className="text-slate-400">Target start</dt><dd>{String(p.start)}</dd><dt className="text-slate-400">Indicative value</dt><dd>{inr(Number(p.price) * Number(p.volume) * 1000)}/yr</dd></dl>{p.note ? <div className="text-slate-400 mt-1">{String(p.note)}</div> : null}</div>}
        {m.kind === 'text' && <div className="text-sm text-slate-100 whitespace-pre-wrap">{m.text}</div>}
        <div className="text-[10px] text-slate-500 mt-1 text-right">{fmtTime(m.createdAt)}</div>
      </div>
    </div>
  );
}

export default function Messages() {
  const { state, facility, user, intent, update, toast, go } = useApp();
  const myConvs = useMemo(() => state.conversations.filter((c) => facility && c.facilityIds.includes(facility.id)).sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt)), [state.conversations, facility]);
  const [active, setActive] = useState<string | null>(intent.conversationId ?? (typeof window !== 'undefined' && window.innerWidth < 768 ? null : myConvs[0]?.id ?? null));
  const [tab, setTab] = useState<'chats' | 'requests'>(intent.awaitConnectionId ? 'requests' : 'chats');
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [propOpen, setPropOpen] = useState(false);
  const [items, setItems] = useState<string[]>([INFO_ITEMS[0], INFO_ITEMS[1]]);
  const [note, setNote] = useState('');
  const [prop, setProp] = useState({ price: '2.6', volume: '15000', term: '7', start: '2027-04', note: 'Indicative only — subject to engineering study and board approval.' });
  const endRef = useRef<HTMLDivElement>(null);

  // when an outgoing request is accepted (simulated), jump straight into the new thread
  const awaited = state.connections.find((c) => c.id === intent.awaitConnectionId);
  useEffect(() => { if (awaited?.conversationId) { setActive(awaited.conversationId); setTab('chats'); } }, [awaited?.conversationId]);
  useEffect(() => { if (intent.conversationId) { setActive(intent.conversationId); setTab('chats'); } }, [intent.conversationId]);

  const conv = myConvs.find((c) => c.id === active) ?? null;
  const other = conv ? state.facilities.find((f) => f.id === conv.facilityIds.find((x) => x !== facility?.id)) : null;
  const msgs = state.messages.filter((m) => m.conversationId === conv?.id).sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [msgs.length, typing, active]);
  useEffect(() => {
    if (conv && facility && conv.unreadFor.includes(facility.id)) update((s) => ({ ...s, conversations: s.conversations.map((c) => (c.id === conv.id ? { ...c, unreadFor: c.unreadFor.filter((x) => x !== facility.id) } : c)) }));
  }, [conv, facility, update]);

  const incoming = state.connections.filter((c) => c.toFacilityId === facility?.id);
  const outgoing = state.connections.filter((c) => c.fromFacilityId === facility?.id);

  if (!facility) return (<><PageHeader title="Messages" /><div className="panel"><EmptyState icon={<LuInbox />} title="No facility inbox" body="Messaging connects facility teams. Analyst accounts can save matches and generate reports, or switch to a facility demo account from the avatar menu." action={<Button onClick={() => go('matching')}>Go to Smart Matching</Button>} /></div></>);

  const send = (kind: Message['kind'], body: string, payload?: Record<string, unknown>) => {
    if (!conv) return;
    postMessage(update, conv.id, facility.id, kind, body, payload);
    simulateReply(update, state, conv.id, facility.id, kind, setTyping);
  };
  const shareFacility = () => {
    const streams = [...state.sources.filter((s) => s.facilityId === facility.id).map((s) => `Source: ${s.label} — ${fmt(s.tempC)} °C, ${s.powerKW ? fmt(s.powerKW) + ' kW' : 'power TBC'}`), ...state.demands.filter((d) => d.facilityId === facility.id).map((d) => `Demand: ${d.process} — ${fmt(d.tempC)} °C, ${d.powerKW ? fmt(d.powerKW) + ' kW' : 'power TBC'}`)];
    send('facility', 'Shared facility details', { name: facility.name, industry: facility.industry, address: facility.address, contact: `${facility.contactName} · ${facility.contactEmail}`, streams });
    toast('Facility details shared');
  };
  const setStatus = (st: Conversation['status']) => {
    update((s) => {
      const next = { ...s, conversations: s.conversations.map((c) => (c.id === conv!.id ? { ...c, status: st } : c)), messages: [...s.messages, { id: uid('m'), conversationId: conv!.id, senderFacilityId: null, kind: 'system' as const, text: `${user!.name} changed status to “${statusLabel[st]}”.`, createdAt: nowISO() }] };
      if (st === 'completed' && !s.collaborations.some((c) => (c.supplierFacilityId === conv!.facilityIds[0] && c.consumerFacilityId === conv!.facilityIds[1]) || (c.supplierFacilityId === conv!.facilityIds[1] && c.consumerFacilityId === conv!.facilityIds[0]))) {
        const supplierFirst = s.sources.some((x) => x.facilityId === conv!.facilityIds[0]);
        next.collaborations = [...s.collaborations, { id: uid('col'), supplierFacilityId: supplierFirst ? conv!.facilityIds[0] : conv!.facilityIds[1], consumerFacilityId: supplierFirst ? conv!.facilityIds[1] : conv!.facilityIds[0], title: conv!.subject, status: 'completed', completedAt: nowISO().slice(0, 10), heatMWhPerYear: 0, verifiedBy: 'Self-reported completion (demo) — awaiting M&V' }];
      } else if (st === 'completed') {
        next.collaborations = s.collaborations.map((c) => (conv!.facilityIds.includes(c.supplierFacilityId) && conv!.facilityIds.includes(c.consumerFacilityId) ? { ...c, status: 'completed', completedAt: c.completedAt ?? nowISO().slice(0, 10), verifiedBy: c.verifiedBy || 'Self-reported completion (demo) — awaiting M&V' } : c));
      }
      return next;
    });
    toast(st === 'completed' ? 'Marked completed — both parties can now leave reviews' : `Status: ${statusLabel[st]}`);
  };

  return (
    <>
      <PageHeader eyebrow="Business" title="Messages" subtitle="Connection requests, conversations, data requests and draft exchange terms between facility teams." />
      {awaited && awaited.status === 'pending' && <Notice tone="cool" icon={<LuClock />} className="mb-4">Request to <b>{state.facilities.find((f) => f.id === awaited.toFacilityId)?.name}</b> is pending. Fictional demo facilities respond automatically within a few seconds (simulated).</Notice>}
      <div className="panel overflow-hidden grid md:grid-cols-[320px_1fr] h-[calc(100vh-230px)] min-h-[520px]">
        <aside className={`border-r border-ink-700/60 flex flex-col min-h-0 ${conv && tab === 'chats' ? 'hidden md:flex' : 'flex'}`}>
          <div className="p-3 border-b border-ink-700/60"><Tabs value={tab} onChange={setTab} tabs={[{ id: 'chats', label: `Conversations (${myConvs.length})` }, { id: 'requests', label: `Requests (${incoming.filter((c) => c.status === 'pending').length})` }]} /></div>
          <div className="flex-1 overflow-y-auto">
            {tab === 'chats' ? (myConvs.length === 0 ? <p className="p-4 text-sm text-slate-400">No conversations yet. Send a connection request from Smart Matching.</p> : myConvs.map((c) => {
              const o = state.facilities.find((f) => f.id === c.facilityIds.find((x) => x !== facility.id));
              const last = state.messages.filter((m) => m.conversationId === c.id).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))[0];
              const unread = c.unreadFor.includes(facility.id);
              return (
                <button key={c.id} onClick={() => setActive(c.id)} className={`w-full text-left px-4 py-3 border-b border-ink-700/40 hover:bg-ink-700/40 cursor-pointer ${c.id === active ? 'bg-ink-700/50' : ''}`}>
                  <div className="flex items-center justify-between gap-2"><span className={`text-sm truncate ${unread ? 'text-white font-semibold' : 'text-slate-200'}`}>{o?.name}</span><span className="text-[10px] text-slate-500 shrink-0">{fmtTime(c.updatedAt)}</span></div>
                  <div className="text-xs text-slate-400 truncate">{c.subject}</div>
                  <div className="flex items-center gap-2 mt-1"><Badge tone={c.status === 'completed' ? 'green' : c.status === 'negotiating' || c.status === 'agreement' ? 'amber' : 'cool'}>{statusLabel[c.status]}</Badge>{unread && <span className="w-2 h-2 rounded-full bg-cool-400" />}</div>
                  {last && <div className="text-[11px] text-slate-500 truncate mt-1">{last.kind === 'text' ? last.text : last.kind === 'system' ? last.text : last.kind === 'proposal' ? 'Draft exchange terms' : last.kind === 'facility' ? 'Shared facility details' : 'Info request'}</div>}
                </button>
              );
            })) : (
              <div className="p-3 space-y-4">
                <div><div className="text-[11px] uppercase tracking-wider text-slate-500 mb-2">Incoming</div>
                  {incoming.length === 0 ? <p className="text-xs text-slate-500">None</p> : incoming.map((c) => { const f = state.facilities.find((x) => x.id === c.fromFacilityId); return (
                    <div key={c.id} className="rounded-xl border border-ink-600/60 bg-ink-900 p-3 mb-2">
                      <div className="text-sm text-white">{f?.name ?? 'Analyst'}</div><div className="text-[11px] text-slate-500">{timeAgo(c.createdAt)}{c.score != null && ` · match ${c.score}/100 (sim.)`}</div>
                      <p className="text-xs text-slate-300 mt-1.5">{c.message}</p>
                      {c.status === 'pending' ? <div className="flex gap-2 mt-2.5"><Button size="sm" variant="cool" onClick={() => { const id = respondToConnection(update, c.id, true); if (id) { setActive(id); setTab('chats'); } toast('Connection accepted'); }}><LuCheck /> Accept</Button><Button size="sm" variant="ghost" onClick={() => { respondToConnection(update, c.id, false); toast('Request declined', 'info'); }}><LuX /> Decline</Button></div>
                        : <Badge tone={c.status === 'accepted' ? 'green' : 'red'} className="mt-2 capitalize">{c.status}</Badge>}
                    </div>); })}
                </div>
                <div><div className="text-[11px] uppercase tracking-wider text-slate-500 mb-2">Sent</div>
                  {outgoing.length === 0 ? <p className="text-xs text-slate-500">None</p> : outgoing.map((c) => { const f = state.facilities.find((x) => x.id === c.toFacilityId); return (
                    <div key={c.id} className="rounded-xl border border-ink-600/60 bg-ink-900 p-3 mb-2">
                      <div className="flex justify-between gap-2"><span className="text-sm text-white">{f?.name}</span><Badge tone={c.status === 'accepted' ? 'green' : c.status === 'rejected' ? 'red' : 'amber'} className="capitalize">{c.status}</Badge></div>
                      <div className="text-[11px] text-slate-500">{timeAgo(c.createdAt)}</div>
                      {c.conversationId && <Button size="sm" variant="ghost" className="mt-1.5 -ml-2" onClick={() => { setActive(c.conversationId); setTab('chats'); }}>Open conversation</Button>}
                    </div>); })}
                </div>
              </div>
            )}
          </div>
        </aside>
        <section className={`flex flex-col min-h-0 ${!conv || tab !== 'chats' ? 'hidden md:flex' : 'flex'}`}>
          {!conv ? <div className="m-auto"><EmptyState icon={<LuMessageSquare />} title="Select a conversation" body="Pick a thread on the left, or accept a pending connection request." /></div> : <>
            <header className="flex items-center gap-3 px-4 py-3 border-b border-ink-700/60">
              <button className="md:hidden text-slate-400 cursor-pointer" onClick={() => setActive(null)} aria-label="Back"><LuArrowLeft /></button>
              <div className="min-w-0 flex-1"><div className="text-white font-medium truncate">{other?.name}</div><div className="text-xs text-slate-400 truncate">{conv.subject}</div></div>
              <select className="input !w-auto !h-8 !py-0 !text-xs" value={conv.status} onChange={(e) => setStatus(e.target.value as Conversation['status'])} aria-label="Connection status">{STATUS.map((s) => <option key={s} value={s}>{statusLabel[s]}</option>)}</select>
            </header>
            <div className="flex-1 overflow-y-auto px-4 py-2">
              {msgs.map((m) => <Bubble key={m.id} m={m} mine={m.senderFacilityId === facility.id} facName={other?.name ?? ''} />)}
              {typing && <div className="text-xs text-slate-500 my-2 flex items-center gap-2"><span className="flex gap-1">{[0, 1, 2].map((i) => <span key={i} className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />)}</span>{other?.name} is typing (simulated)…</div>}
              <div ref={endRef} />
            </div>
            <div className="border-t border-ink-700/60 p-3">
              <div className="flex flex-wrap gap-1.5 mb-2">
                <Button size="sm" variant="ghost" onClick={shareFacility}><LuBuilding2 /> Share facility details</Button>
                <Button size="sm" variant="ghost" onClick={() => setInfoOpen(true)}><LuClipboardList /> Request technical info</Button>
                <Button size="sm" variant="ghost" onClick={() => setPropOpen(true)}><LuHandshake /> Propose exchange terms</Button>
              </div>
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; send('text', text.trim()); setText(''); }}>
                <input className="input flex-1" placeholder={`Message ${other?.name ?? ''}…`} value={text} onChange={(e) => setText(e.target.value)} />
                <Button type="submit" variant="primary" disabled={!text.trim()} aria-label="Send"><LuSend /></Button>
              </form>
            </div>
          </>}
        </section>
      </div>
      <Modal open={infoOpen} onClose={() => setInfoOpen(false)} title="Request additional technical information" footer={<><Button onClick={() => setInfoOpen(false)}>Cancel</Button><Button variant="cool" disabled={!items.length} onClick={() => { send('info-request', 'Requested additional technical information', { items, note }); setInfoOpen(false); setNote(''); toast('Information request sent'); }}>Send request</Button></>}>
        <div className="space-y-2">{INFO_ITEMS.map((i) => <label key={i} className="flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer"><input type="checkbox" className="accent-cyan-400" checked={items.includes(i)} onChange={(e) => setItems(e.target.checked ? [...items, i] : items.filter((x) => x !== i))} />{i}</label>)}</div>
        <Field label="Note (optional)" className="mt-4"><textarea className="input min-h-[60px]" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      </Modal>
      <Modal open={propOpen} onClose={() => setPropOpen(false)} title="Propose draft exchange terms" footer={<><Button onClick={() => setPropOpen(false)}>Cancel</Button><Button variant="primary" onClick={() => {
        const price = Number(prop.price), volume = Number(prop.volume), term = Number(prop.term);
        if (!(price > 0) || !(volume > 0) || !(term > 0)) { toast('Enter positive price, volume and term', 'err'); return; }
        send('proposal', 'Draft exchange terms', { ...prop, price, volume, term }); setPropOpen(false); toast('Draft terms shared');
      }}>Share draft terms</Button></>}>
        <Notice tone="amber" className="mb-4">Non-binding discussion draft. HEATBRIDGE does not broker, guarantee or enforce agreements.</Notice>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Heat price (₹/kWh)"><input className="input" value={prop.price} onChange={(e) => setProp({ ...prop, price: e.target.value })} /></Field>
          <Field label="Annual volume (MWh)"><input className="input" value={prop.volume} onChange={(e) => setProp({ ...prop, volume: e.target.value })} /></Field>
          <Field label="Term (years)"><input className="input" value={prop.term} onChange={(e) => setProp({ ...prop, term: e.target.value })} /></Field>
          <Field label="Target start"><input className="input" type="month" value={prop.start} onChange={(e) => setProp({ ...prop, start: e.target.value })} /></Field>
          <Field label="Note" className="col-span-2"><textarea className="input min-h-[60px]" value={prop.note} onChange={(e) => setProp({ ...prop, note: e.target.value })} /></Field>
        </div>
      </Modal>
    </>
  );
}
