import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  LuLayoutDashboard, LuFlame, LuFactory, LuRadar, LuSatellite, LuNetwork, LuCalculator, LuLeaf, LuMessageSquare, LuCreditCard, LuStar,
  LuSettings, LuActivity, LuRoute, LuThermometerSnowflake, LuWrench, LuShieldCheck, LuLifeBuoy, LuFlaskConical, LuWaypoints, LuBell, LuLogOut, LuMenu, LuX, LuSearch, LuChevronDown, LuFileText, LuPlay, LuArrowRightLeft, LuCheck,
} from 'react-icons/lu';
import { useApp, roleLabel, type AppRoute } from '../lib/store';
import { Badge, Logo, Notice } from './ui';
import { timeAgo } from '../lib/util';
import { Tour } from './Tour';

export interface NavItem { id: AppRoute; label: string; icon: ReactNode }
export interface Module { id: string; label: string; blurb: string; icon: ReactNode; items: NavItem[] }

/** The app is organised as five modules. Each page belongs to exactly one. */
export const MODULES: Module[] = [
  { id: 'discover', label: 'Discover', blurb: 'Find heat & who needs it', icon: <LuSatellite />, items: [
    { id: 'sources', label: 'Heat Sources', icon: <LuFlame /> },
    { id: 'consumers', label: 'Heat Consumers', icon: <LuFactory /> },
    { id: 'map', label: 'Industrial Network Map', icon: <LuNetwork /> },
    { id: 'satellite', label: 'Satellite Intelligence', icon: <LuSatellite /> },
  ] },
  { id: 'plan', label: 'Match & Plan', blurb: 'Pair them and check it works', icon: <LuRadar />, items: [
    { id: 'matching', label: 'Smart Matching', icon: <LuRadar /> },
    { id: 'engineering', label: 'Engineering Feasibility', icon: <LuFlaskConical /> },
    { id: 'network', label: 'Shared Network', icon: <LuWaypoints /> },
    { id: 'infrastructure', label: 'Infrastructure Feasibility', icon: <LuRoute /> },
    { id: 'heatloss', label: 'Heat Loss Predictor', icon: <LuThermometerSnowflake /> },
    { id: 'feasibility', label: 'Financial Calculator', icon: <LuCalculator /> },
  ] },
  { id: 'operate', label: 'Operate', blurb: 'Keep the heat flowing', icon: <LuActivity />, items: [
    { id: 'availability', label: 'Heat Availability · Live', icon: <LuActivity /> },
    { id: 'continuity', label: 'Supply Continuity', icon: <LuLifeBuoy /> },
    { id: 'maintenance', label: 'Maintenance Tracker', icon: <LuWrench /> },
  ] },
  { id: 'trust', label: 'Trust & Deals', blurb: 'Verify, talk, review', icon: <LuShieldCheck />, items: [
    { id: 'verify', label: 'Registration Check', icon: <LuShieldCheck /> },
    { id: 'messages', label: 'Messages', icon: <LuMessageSquare /> },
    { id: 'reviews', label: 'Reviews', icon: <LuStar /> },
  ] },
  { id: 'reports', label: 'Reports', blurb: 'Share the results', icon: <LuFileText />, items: [
    { id: 'reports', label: 'Feasibility Reports', icon: <LuFileText /> },
    { id: 'sustainability', label: 'Sustainability Reports', icon: <LuLeaf /> },
  ] },
];
/** Routes that show inside another page (tabs) map to that page's module item. */
const ALIAS: Partial<Record<AppRoute, AppRoute>> = { shutdowns: 'continuity' };
export const moduleOf = (r: AppRoute) => MODULES.find((m) => m.items.some((i) => i.id === (ALIAS[r] ?? r)));

export const NAV: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: <LuLayoutDashboard /> },
  ...MODULES.flatMap((m) => m.items),
  { id: 'settings', label: 'Profile & Settings', icon: <LuSettings /> },
];

function useOutside(ref: { current: HTMLElement | null }, fn: () => void) {
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) fn(); };
    document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h);
  }, [ref, fn]);
}

export function AppLayout({ children }: { children: ReactNode }) {
  const { state, user, facility, route, go, update, toast, storageOk } = useApp();
  const [drawer, setDrawer] = useState(false);
  const [bell, setBell] = useState(false);
  const [acct, setAcct] = useState(false);
  const [q, setQ] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null), acctRef = useRef<HTMLDivElement>(null), searchRef = useRef<HTMLDivElement>(null);
  useOutside(bellRef, () => setBell(false)); useOutside(acctRef, () => setAcct(false)); useOutside(searchRef, () => setSearchOpen(false));

  const myNotes = state.notifications.filter((n) => n.userId === user?.id || n.userId === 'all');
  const unread = myNotes.filter((n) => !n.read).length;
  const unreadMsgs = state.conversations.filter((c) => facility && c.facilityIds.includes(facility.id) && c.unreadFor.includes(facility.id)).length
    + state.connections.filter((c) => c.status === 'pending' && c.toFacilityId === facility?.id).length;

  const results = useMemo(() => {
    const t = q.trim().toLowerCase(); if (t.length < 2) return [];
    const fac = state.facilities.filter((f) => f.name.toLowerCase().includes(t) || f.industry.toLowerCase().includes(t)).map((f) => ({ id: f.id, label: f.name, sub: `${f.industry} · facility`, go: () => go('map', { mapFocus: f.id }) }));
    const hs = state.hotspots.filter((h) => h.name.toLowerCase().includes(t)).map((h) => ({ id: h.id, label: h.name, sub: 'Thermal hotspot (simulated)', go: () => go('satellite', { hotspotId: h.id }) }));
    const pages = NAV.filter((n) => n.label.toLowerCase().includes(t)).map((n) => ({ id: n.id, label: n.label, sub: 'Page', go: () => go(n.id) }));
    return [...pages, ...fac, ...hs].slice(0, 8);
  }, [q, state.facilities, state.hotspots, go]);

  const markAll = () => update((s) => ({ ...s, notifications: s.notifications.map((n) => (n.userId === user?.id || n.userId === 'all' ? { ...n, read: true } : n)) }));
  const openNote = (id: string, r: string) => { update((s) => ({ ...s, notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })); setBell(false); go(r as AppRoute); };
  const switchTo = (id: string) => { const u = state.users.find((x) => x.id === id)!; update((s) => ({ ...s, currentUserId: id })); setAcct(false); toast(`Switched to ${u.name} (${roleLabel[u.role]})`, 'info'); go('overview'); };
  const logout = () => { update((s) => ({ ...s, currentUserId: null })); toast('Logged out', 'info'); go('home'); };
  const startTour = () => { try { sessionStorage.setItem('hb-tour', '0'); } catch { /* ignore */ } if (user?.id !== 'u-arjun') update((s) => ({ ...s, currentUserId: 'u-arjun' })); go('overview'); window.dispatchEvent(new Event('hb-tour')); };

  const curMod = moduleOf(route);
  const [open, setOpen] = useState<Record<string, boolean>>(() => {
    try { return JSON.parse(localStorage.getItem('hb-nav') || '{}'); } catch { return {}; }
  });
  const isOpen = (id: string) => open[id] ?? curMod?.id === id;
  const toggle = (id: string) => setOpen((o) => { const n = { ...o, [id]: !isOpen(id) }; try { localStorage.setItem('hb-nav', JSON.stringify(n)); } catch { /* ignore */ } return n; });
  const current = (id: AppRoute) => route === id || ALIAS[route] === id;
  const item = (n: NavItem, child = false) => (
    <button key={n.id} onClick={() => { go(n.id); setDrawer(false); }} aria-current={current(n.id) ? 'page' : undefined}
      className={`w-full flex items-center gap-3 ${child ? 'pl-6 pr-2 h-10' : 'px-3 h-11'} rounded-lg text-sm transition cursor-pointer ${current(n.id) ? 'bg-heat-500/15 text-white font-medium' : 'text-slate-300 hover:text-white hover:bg-ink-800'}`}>
      <span className={`text-[17px] shrink-0 ${current(n.id) ? 'text-heat-400' : 'text-slate-400'}`}>{n.icon}</span>
      <span className="truncate">{n.label}</span>
      {n.id === 'messages' && unreadMsgs > 0 && <span className="ml-auto text-[11px] bg-cool-400 text-ink-950 font-bold rounded-full px-1.5 min-w-[20px] text-center" aria-label={`${unreadMsgs} unread`}>{unreadMsgs}</span>}
    </button>
  );

  const nav = (
    <nav className="flex flex-col gap-1 p-3" aria-label="Main">
      {item(NAV[0])}
      <div className="px-3 pt-3 pb-1 text-[11px] uppercase tracking-[.14em] text-slate-500 font-semibold">Modules</div>
      {MODULES.map((m, mi) => {
        const o = isOpen(m.id), active = curMod?.id === m.id;
        return (
          <div key={m.id} className={`rounded-xl ${active ? 'bg-ink-800/60' : ''}`}>
            <button onClick={() => toggle(m.id)} aria-expanded={o} aria-controls={`nav-${m.id}`}
              className="w-full flex items-center gap-3 px-3 h-12 rounded-xl text-left cursor-pointer hover:bg-ink-800 transition">
              <span className={`w-7 h-7 rounded-lg grid place-items-center text-[15px] shrink-0 ${active ? 'bg-heat-400 text-ink-950' : 'bg-ink-700 text-slate-300'}`}>{m.icon}</span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className={`block text-sm ${active ? 'text-white font-semibold' : 'text-slate-200'}`}><span className="text-slate-500 mr-1">{mi + 1}</span>{m.label}</span>
                <span className="block text-[11px] text-slate-500 truncate">{m.blurb}</span>
              </span>
              <LuChevronDown className={`text-slate-500 shrink-0 transition-transform ${o ? 'rotate-180' : ''}`} />
            </button>
            {o && <div id={`nav-${m.id}`} className="pb-1.5 space-y-0.5">{m.items.map((n) => item(n, true))}</div>}
          </div>
        );
      })}
      <div className="border-t border-ink-800 mt-2 pt-2">{item(NAV[NAV.length - 1])}</div>
    </nav>
  );

  /** Pages of the current module, as tabs above the page content. */
  const moduleBar = curMod && (
    <div className="mb-5 -mt-1 flex items-center gap-2 overflow-x-auto pb-1" role="navigation" aria-label={`${curMod.label} pages`}>
      <button onClick={() => go('overview')} className="shrink-0 h-10 px-3 rounded-lg text-xs text-slate-400 hover:text-white hover:bg-ink-800 cursor-pointer">Overview</button>
      <span className="text-slate-600 shrink-0" aria-hidden>/</span>
      <span className="shrink-0 text-xs font-semibold text-heat-300 uppercase tracking-wider mr-1">{curMod.label}</span>
      {curMod.items.map((n) => (
        <button key={n.id} onClick={() => go(n.id)} aria-current={current(n.id) ? 'page' : undefined}
          className={`shrink-0 h-10 px-3.5 rounded-lg text-[13px] flex items-center gap-2 border transition cursor-pointer ${current(n.id) ? 'bg-ink-700 border-heat-400/50 text-white' : 'border-ink-700 text-slate-300 hover:text-white hover:border-ink-500'}`}>
          <span className="text-[15px]">{n.icon}</span>{n.label}
        </button>
      ))}
    </div>
  );

  return (
    <div className="h-full flex bg-ink-950">
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-ink-800 bg-ink-900/70">
        <button onClick={() => go('home')} className="h-16 flex items-center gap-2.5 px-5 border-b border-ink-800 cursor-pointer"><Logo /><span className="font-display font-bold tracking-wide text-white">HEATBRIDGE</span></button>
        <div className="flex-1 overflow-y-auto">{nav}</div>
        <div className="p-3 border-t border-ink-800">
          <button onClick={startTour} className="w-full flex items-center gap-2 justify-center h-11 rounded-lg text-sm font-medium text-cool-300 border border-cool-400/30 bg-cool-400/[.06] hover:bg-cool-400/10 cursor-pointer"><LuPlay /> Guided demo for judges</button>
          <p className="text-[10px] text-slate-500 mt-2.5 text-center leading-snug">Fictional demo data · simulated satellite layers</p>
        </div>
      </aside>

      {drawer && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-ink-950/80" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-ink-900 border-r border-ink-700 flex flex-col rise">
            <div className="h-16 flex items-center justify-between px-5 border-b border-ink-800"><span className="flex items-center gap-2.5"><Logo /><span className="font-display font-bold text-white">HEATBRIDGE</span></span><button onClick={() => setDrawer(false)} className="w-11 h-11 -mr-2 grid place-items-center rounded-lg text-slate-400 hover:bg-ink-800 cursor-pointer" aria-label="Close menu"><LuX size={20} /></button></div>
            <div className="flex-1 overflow-y-auto">{nav}</div>
            <div className="p-3 border-t border-ink-800"><button onClick={() => { setDrawer(false); startTour(); }} className="w-full flex items-center gap-2 justify-center h-11 rounded-lg text-sm text-cool-300 border border-cool-400/30 cursor-pointer"><LuPlay /> Guided demo</button></div>
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 shrink-0 flex items-center gap-3 px-4 sm:px-6 border-b border-ink-800 bg-ink-950/80 backdrop-blur z-30">
          <button className="lg:hidden w-11 h-11 -ml-2 grid place-items-center rounded-lg text-slate-300 hover:bg-ink-800 cursor-pointer" onClick={() => setDrawer(true)} aria-label="Open menu" aria-expanded={drawer}><LuMenu size={22} /></button>
          <div ref={searchRef} className="relative flex-1 max-w-md">
            <LuSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input aria-label="Search" className="input !pl-9 !h-10 !py-0" placeholder="Search facilities, hotspots, pages…" value={q} onChange={(e) => { setQ(e.target.value); setSearchOpen(true); }} onFocus={() => setSearchOpen(true)}
              onKeyDown={(e) => { if (e.key === 'Enter' && results[0]) { results[0].go(); setQ(''); setSearchOpen(false); } }} />
            {searchOpen && q.trim().length >= 2 && (
              <div className="absolute top-11 left-0 right-0 panel !bg-ink-800 shadow-2xl p-1.5 z-50">
                {results.length === 0 ? <div className="px-3 py-3 text-sm text-slate-400">No results for “{q}”.</div> : results.map((r) => (
                  <button key={r.id} onClick={() => { r.go(); setQ(''); setSearchOpen(false); }} className="w-full text-left px-3 py-2 rounded-lg hover:bg-ink-700 cursor-pointer">
                    <div className="text-sm text-white">{r.label}</div><div className="text-[11px] text-slate-400">{r.sub}</div>
                  </button>))}
              </div>
            )}
          </div>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <div ref={bellRef} className="relative">
              <button onClick={() => setBell(!bell)} className="relative w-11 h-11 grid place-items-center rounded-lg text-slate-300 hover:bg-ink-800 cursor-pointer" aria-label={`Notifications (${unread} unread)`} aria-expanded={bell}>
                <LuBell size={18} />{unread > 0 && <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-ember-500 text-[10px] font-bold text-white grid place-items-center">{unread}</span>}
              </button>
              {bell && (
                <div className="absolute right-0 top-11 w-[340px] max-w-[calc(100vw-2rem)] panel !bg-ink-800 shadow-2xl z-50">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-ink-600/60">
                    <span className="font-display text-sm font-semibold text-white">Notifications</span>
                    <button onClick={markAll} className="text-xs text-heat-300 hover:underline cursor-pointer h-9 px-2">Mark all read</button>
                  </div>
                  <div className="max-h-[360px] overflow-y-auto">
                    {myNotes.length === 0 ? <p className="p-4 text-sm text-slate-400">You're all caught up.</p> : myNotes.slice(0, 8).map((n) => (
                      <button key={n.id} onClick={() => openNote(n.id, n.route)} className={`w-full text-left px-4 py-3 border-b border-ink-700/60 hover:bg-ink-700/50 cursor-pointer flex gap-3 ${n.read ? 'opacity-60' : ''}`}>
                        <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${n.read ? 'bg-transparent' : 'bg-heat-400'}`} />
                        <span className="min-w-0"><span className="block text-sm text-white">{n.title}</span><span className="block text-xs text-slate-400 mt-0.5 line-clamp-2">{n.body}</span><span className="block text-[10px] text-slate-500 mt-1">{timeAgo(n.createdAt)}</span></span>
                      </button>))}
                  </div>
                  <button onClick={() => { setBell(false); go('notifications'); }} className="w-full py-3 text-sm text-slate-300 hover:text-white cursor-pointer">View notification centre</button>
                </div>
              )}
            </div>
            <div ref={acctRef} className="relative">
              <button onClick={() => setAcct(!acct)} aria-label="Account menu" aria-expanded={acct} className="flex items-center gap-2 pl-1 pr-2 h-11 rounded-lg hover:bg-ink-800 cursor-pointer">
                <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-ember-500 to-heat-400 grid place-items-center text-[11px] font-bold text-ink-950">{user?.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}</span>
                <span className="hidden md:block text-left leading-tight"><span className="block text-xs text-white">{user?.name}</span><span className="block text-[10px] text-slate-400">{facility?.name ?? roleLabel[user!.role]}</span></span>
                <LuChevronDown className="text-slate-500 hidden sm:block" />
              </button>
              {acct && (
                <div className="absolute right-0 top-11 w-72 panel !bg-ink-800 shadow-2xl z-50 p-1.5">
                  <div className="px-3 py-2.5 border-b border-ink-600/60 mb-1">
                    <div className="text-sm text-white">{user?.name}</div><div className="text-xs text-slate-400">{user?.email}</div>
                    <Badge tone="heat" className="mt-1.5">{roleLabel[user!.role]}</Badge>
                  </div>
                  <button onClick={() => { setAcct(false); go('settings'); }} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-ink-700 cursor-pointer"><LuSettings /> Profile & settings</button>
                  <div className="px-3 pt-3 pb-1 text-[10px] uppercase tracking-wider text-slate-500 flex items-center gap-1.5"><LuArrowRightLeft /> Switch demo account</div>
                  {state.users.filter((u) => u.demo && !u.teamOnly).map((u) => (
                    <button key={u.id} onClick={() => switchTo(u.id)} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-slate-300 hover:bg-ink-700 cursor-pointer">
                      <span className="w-4">{u.id === user?.id && <LuCheck className="text-heat-400" />}</span>
                      <span className="min-w-0 text-left"><span className="block truncate">{u.name}</span><span className="block text-[10px] text-slate-500">{roleLabel[u.role]}</span></span>
                    </button>))}
                  <div className="border-t border-ink-600/60 mt-1 pt-1"><button onClick={logout} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-red-300 hover:bg-ink-700 cursor-pointer"><LuLogOut /> Log out</button></div>
                </div>
              )}
            </div>
          </div>
        </header>
        <main id="main-scroll" className="flex-1 overflow-y-auto">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
            {!storageOk && <Notice tone="amber" className="mb-4">Browser storage is unavailable here, so changes will be lost on reload.</Notice>}
            {facility?.org?.kyc === 'pending' && route !== 'settings' && <Notice tone="violet" className="mb-4">Organisation verification for <b>{facility.org.legalName}</b> is pending (simulated review). Your streams show as self-reported until approved. <button className="underline cursor-pointer" onClick={() => go('settings')}>View status</button></Notice>}
            {moduleBar}
            {children}
          </div>
        </main>
      </div>
      <Tour />
    </div>
  );
}
