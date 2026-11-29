// Mock-service actions. Each one maps to a future API call (POST /connections, POST /messages, ...).
import type { AppState, Conversation, Message, Notification } from '../types';
import { nowISO, uid } from './util';

type Update = (fn: (s: AppState) => AppState) => void;

const note = (userId: string, n: Omit<Notification, 'id' | 'createdAt' | 'read' | 'userId'>): Notification =>
  ({ ...n, userId, id: uid('n'), createdAt: nowISO(), read: false });

/** Users who should be notified for a facility (its owner, if it has an account). */
const ownersOf = (s: AppState, facilityId: string) => s.users.filter((u) => u.facilityId === facilityId).map((u) => u.id);

export function sendConnectionRequest(update: Update, opts: { fromUserId: string; fromFacilityId: string | null; toFacilityId: string; sourceId: string | null; demandId: string | null; score: number | null; message: string }): string {
  const id = uid('cn');
  update((s) => {
    const to = s.facilities.find((f) => f.id === opts.toFacilityId);
    const from = s.facilities.find((f) => f.id === opts.fromFacilityId);
    return {
      ...s,
      connections: [{ id, ...opts, status: 'pending', createdAt: nowISO(), conversationId: null }, ...s.connections],
      notifications: [
        ...ownersOf(s, opts.toFacilityId).map((u) => note(u, { kind: 'connection', title: 'New connection request', body: `${from?.name ?? 'An analyst'} wants to discuss a potential heat exchange.`, route: 'messages' })),
        note(opts.fromUserId, { kind: 'connection', title: 'Connection request sent', body: `Waiting for ${to?.name} to respond.`, route: 'messages' }),
        ...s.notifications,
      ],
    };
  });
  return id;
}

export function respondToConnection(update: Update, connectionId: string, accept: boolean, simulated = false): string | null {
  const convId = uid('cv');
  let created: string | null = null;
  update((s) => {
    const c = s.connections.find((x) => x.id === connectionId);
    if (!c || c.status !== 'pending') return s;
    const to = s.facilities.find((f) => f.id === c.toFacilityId);
    const from = s.facilities.find((f) => f.id === c.fromFacilityId);
    if (!accept) {
      return {
        ...s, connections: s.connections.map((x) => (x.id === connectionId ? { ...x, status: 'rejected' } : x)),
        notifications: [note(c.fromUserId, { kind: 'connection', title: 'Connection request declined', body: `${to?.name} declined the request${simulated ? ' (simulated response)' : ''}.`, route: 'messages' }), ...s.notifications],
      };
    }
    created = convId;
    const src = s.sources.find((x) => x.id === c.sourceId), dem = s.demands.find((x) => x.id === c.demandId);
    const conv: Conversation = {
      id: convId, facilityIds: [c.fromFacilityId ?? c.toFacilityId, c.toFacilityId], subject: src && dem ? `${src.type} → ${dem.process.split('(')[0].trim()}` : 'Heat-exchange exploration',
      status: 'exploring', updatedAt: nowISO(), unreadFor: c.fromFacilityId ? [c.fromFacilityId] : [],
    };
    const msgs: Message[] = [
      { id: uid('m'), conversationId: convId, senderFacilityId: null, kind: 'system', text: `Connection accepted${simulated ? ' (simulated response from a fictional demo facility)' : ''}.${c.score != null ? ` Match score at time of request: ${c.score}/100 (simulated demo result).` : ''}`, createdAt: nowISO() },
      ...(c.message ? [{ id: uid('m'), conversationId: convId, senderFacilityId: c.fromFacilityId, kind: 'text' as const, text: c.message, createdAt: nowISO() }] : []),
    ];
    return {
      ...s,
      connections: s.connections.map((x) => (x.id === connectionId ? { ...x, status: 'accepted', conversationId: convId } : x)),
      conversations: [conv, ...s.conversations], messages: [...s.messages, ...msgs],
      notifications: [note(c.fromUserId, { kind: 'accepted', title: 'Connection accepted', body: `${to?.name} accepted your request${simulated ? ' (simulated)' : ''}. You can now message ${from ? 'them' : 'the facility'}.`, route: 'messages' }), ...s.notifications],
    };
  });
  return created;
}

/** If nobody real operates the target facility, simulate the counterpart accepting after a short delay. */
export function maybeAutoAccept(update: Update, state: AppState, connectionId: string, toFacilityId: string, delay = 2600) {
  const owner = state.users.find((u) => u.facilityId === toFacilityId);
  if (owner && !owner.demo) return;
  window.setTimeout(() => respondToConnection(update, connectionId, true, true), delay);
}

export function postMessage(update: Update, conversationId: string, senderFacilityId: string | null, kind: Message['kind'], text: string, payload?: Record<string, unknown>, simulated = false) {
  update((s) => {
    const conv = s.conversations.find((c) => c.id === conversationId);
    if (!conv) return s;
    const other = conv.facilityIds.find((f) => f !== senderFacilityId)!;
    const sender = s.facilities.find((f) => f.id === senderFacilityId);
    return {
      ...s,
      messages: [...s.messages, { id: uid('m'), conversationId, senderFacilityId, kind, text, payload, createdAt: nowISO(), simulated }],
      conversations: s.conversations.map((c) => (c.id === conversationId ? { ...c, updatedAt: nowISO(), unreadFor: [...new Set([...c.unreadFor, other])], status: kind === 'proposal' && c.status !== 'completed' ? 'negotiating' : kind === 'info-request' && c.status === 'exploring' ? 'technical-review' : c.status } : c)),
      notifications: [...ownersOf(s, other).map((u) => note(u, { kind: 'message', title: `New message from ${sender?.name ?? 'HEATBRIDGE'}`, body: text.slice(0, 90), route: 'messages' })), ...s.notifications],
    };
  });
}

const REPLIES: Record<string, string[]> = {
  text: ['Thanks — our engineering team will review this and come back within a few days.', 'That works for us. Could we schedule a site walk-down next week?', 'Noted. We will need internal approval before sharing detailed drawings.'],
  'info-request': ['We will compile the requested data. Measured flow logs may take about two weeks.', 'Our hourly profile is available; the composition analysis is from last year — is that acceptable?'],
  facility: ['Thanks for sharing the facility details. Our nearest pipe-entry point is on the east boundary.'],
  proposal: ['We have received the draft terms. Our finance team wants to see a sensitivity on fuel prices before we comment.', 'The indicative price looks reasonable. We would prefer a 7-year initial term with an exit clause.'],
};

/** Simulated reply from a fictional counterpart that has no live user. */
export function simulateReply(update: Update, state: AppState, conversationId: string, fromFacilityId: string, kind: Message['kind'], setTyping: (v: boolean) => void) {
  const conv = state.conversations.find((c) => c.id === conversationId);
  if (!conv) return;
  const other = conv.facilityIds.find((f) => f !== fromFacilityId);
  if (!other || state.users.some((u) => u.facilityId === other && !u.demo)) return;
  const pool = REPLIES[kind] ?? REPLIES.text;
  setTyping(true);
  window.setTimeout(() => {
    setTyping(false);
    postMessage(update, conversationId, other, 'text', pool[Math.floor(Math.random() * pool.length)], undefined, true);
  }, 1800 + Math.random() * 1200);
}

/** Facilities with an accepted connection to this heat source (the buyers to alert). */
export function connectedBuyers(s: AppState, sourceId: string): Set<string> {
  const src = s.sources.find((x) => x.id === sourceId);
  const buyers = new Set<string>();
  if (!src) return buyers;
  for (const c of s.connections) {
    if (c.status !== 'accepted' || (c.sourceId && c.sourceId !== sourceId)) continue;
    if (c.fromFacilityId === src.facilityId) buyers.add(c.toFacilityId);
    else if (c.toFacilityId === src.facilityId && c.fromFacilityId) buyers.add(c.fromFacilityId);
  }
  return buyers;
}

/** Supplier reports a shutdown (or announces a planned one): log it and alert every connected buyer. */
export function reportOutage(update: Update, o: Omit<import('../types').Outage, 'id'>) {
  update((s) => {
    const src = s.sources.find((x) => x.id === o.sourceId);
    if (!src) return s;
    const supplier = s.facilities.find((f) => f.id === src.facilityId);
    const buyers = connectedBuyers(s, o.sourceId);
    const future = new Date(o.start).getTime() > Date.now();
    const when = new Date(o.start).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const title = o.planned ? (future ? 'Planned shutdown announced' : 'Planned shutdown logged') : 'Unplanned shutdown reported';
    const body = `${supplier?.name ?? 'Supplier'} · ${src.label}: ${o.planned ? 'planned' : 'unplanned'} stop from ${when}, about ${o.hours} h (${o.cause.toLowerCase()}). Keep back-up heat ready.`;
    const users = s.users.filter((u) => u.facilityId && buyers.has(u.facilityId)).map((u) => u.id);
    const convs = s.conversations.filter((cv) => cv.facilityIds.includes(src.facilityId) && cv.facilityIds.some((f) => buyers.has(f)));
    const msgs: Message[] = convs.map((cv) => ({ id: uid('m'), conversationId: cv.id, senderFacilityId: null, kind: 'system', text: `⚠ ${title}: ${body}`, createdAt: nowISO() }));
    return {
      ...s,
      outages: [{ ...o, id: uid('o') }, ...s.outages],
      messages: [...s.messages, ...msgs],
      conversations: s.conversations.map((cv) => convs.includes(cv) ? { ...cv, updatedAt: nowISO(), unreadFor: [...new Set([...cv.unreadFor, ...cv.facilityIds.filter((f) => f !== src.facilityId)])] } : cv),
      notifications: [...users.map((u) => note(u, { kind: 'system', title, body, route: 'shutdowns' })), ...(o.reportedBy ? [note(o.reportedBy, { kind: 'system', title: `${title} — ${buyers.size} buyer${buyers.size === 1 ? '' : 's'} alerted`, body, route: 'shutdowns' })] : []), ...s.notifications],
    };
  });
}
