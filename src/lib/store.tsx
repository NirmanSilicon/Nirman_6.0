// App state: a single store persisted to localStorage (mock backend).
// Every mutation goes through `update`, so swapping in a real API later means replacing these actions.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AppState, Facility, Notification, User } from '../types';
import { createSeed } from '../data/seed';
import { nowISO, uid } from './util';
import type { FeasibilityInputsExt } from './feasibility';

const KEY = 'heatbridge:v11';

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const s = JSON.parse(raw) as AppState; if (s.version === 11) return s; }
  } catch { /* storage unavailable — fall back to in-memory seed */ }
  return createSeed();
}

export const APP_ROUTES = ['overview', 'sources', 'availability', 'consumers', 'matching', 'satellite', 'map', 'infrastructure', 'feasibility', 'sustainability', 'messages', 'reviews', 'settings', 'notifications', 'reports', 'shutdowns', 'heatloss', 'maintenance', 'verify', 'continuity', 'engineering', 'network'] as const;
export type AppRoute = (typeof APP_ROUTES)[number];
export type Route = 'home' | 'login' | 'signup' | 'forgot' | AppRoute;
const ALL: Route[] = ['home', 'login', 'signup', 'forgot', ...APP_ROUTES];

export interface Intent {
  matchSourceId?: string; matchDemandId?: string; autoRun?: boolean; matchMode?: 'source' | 'demand';
  feasibility?: { inputs: FeasibilityInputsExt; sourceId: string; demandId: string };
  report?: { sourceId: string; demandId: string; inputs?: FeasibilityInputsExt };
  infra?: { sourceId: string; demandId: string };
  heatloss?: { sourceId: string; demandId: string; system?: 'buried' | 'overhead' };
  shutdownSourceId?: string;
  continuity?: { sourceId: string; demandId: string };
  verifyId?: string;
  eng?: { sourceId: string; demandId: string } | { reference: true };
  availabilitySourceId?: string;
  conversationId?: string; awaitConnectionId?: string; mapFocus?: string; hotspotId?: string; register?: boolean; openDetail?: boolean;
}
export interface Toast { id: string; text: string; tone: 'ok' | 'warn' | 'err' | 'info' }

interface Ctx {
  state: AppState;
  update: (fn: (s: AppState) => AppState) => void;
  user: User | null;
  facility: Facility | null;
  route: Route;
  navId: number;
  go: (r: Route, intent?: Intent) => void;
  intent: Intent;
  clearIntent: () => void;
  toast: (text: string, tone?: Toast['tone']) => void;
  toasts: Toast[];
  notify: (n: Omit<Notification, 'id' | 'createdAt' | 'read'>) => void;
  resetDemo: () => void;
  storageOk: boolean;
}
const AppCtx = createContext<Ctx | null>(null);

// claude.ai reserves #settings, so that route is exposed as #account in the URL
const toHash = (r: Route) => (r === 'settings' ? 'account' : r);
function readHash(): Route {
  let h = typeof location !== 'undefined' ? location.hash.slice(1) : '';
  if (h === 'account') h = 'settings';
  return ALL.includes(h as Route) ? (h as Route) : 'home';
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(load);
  const [route, setRoute] = useState<Route>(readHash);
  const [intent, setIntent] = useState<Intent>({});
  const [navId, setNavId] = useState(0);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [storageOk, setStorageOk] = useState(true);
  const saveTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      try { localStorage.setItem(KEY, JSON.stringify(state)); setStorageOk(true); } catch { setStorageOk(false); }
    }, 150);
  }, [state]);

  useEffect(() => {
    const onHash = () => { setRoute(readHash()); setNavId((n) => n + 1); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const update = useCallback((fn: (s: AppState) => AppState) => setState((s) => fn(s)), []);
  const user = state.users.find((u) => u.id === state.currentUserId) ?? null;
  const facility = state.facilities.find((f) => f.id === user?.facilityId) ?? null;

  const go = useCallback((r: Route, i?: Intent) => {
    setIntent(i ?? {});
    setRoute(r);
    setNavId((n) => n + 1);
    try { if (location.hash.slice(1) !== toHash(r)) history.replaceState(null, '', '#' + toHash(r)); } catch { /* sandboxed */ }
    window.scrollTo?.({ top: 0 });
    document.getElementById('main-scroll')?.scrollTo?.({ top: 0 });
  }, []);

  const toast = useCallback((text: string, tone: Toast['tone'] = 'ok') => {
    const id = uid('t');
    setToasts((t) => [...t.slice(-3), { id, text, tone }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);

  const notify = useCallback((n: Omit<Notification, 'id' | 'createdAt' | 'read'>) => {
    setState((s) => ({ ...s, notifications: [{ ...n, id: uid('n'), createdAt: nowISO(), read: false }, ...s.notifications] }));
  }, []);

  const resetDemo = useCallback(() => {
    const keepUser = state.currentUserId;
    const seed = createSeed();
    setState({ ...seed, currentUserId: seed.users.some((u) => u.id === keepUser) ? keepUser : null });
  }, [state.currentUserId]);

  const value = useMemo<Ctx>(() => ({
    state, update, user, facility, route, navId, go, intent, clearIntent: () => setIntent({}), toast, toasts, notify, resetDemo, storageOk,
  }), [state, update, user, facility, route, navId, go, intent, toast, toasts, notify, resetDemo, storageOk]);
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error('useApp outside provider');
  return c;
}

export const canSupply = (u: User | null) => !!u && u.orgRole !== 'viewer' && (u.role === 'supplier' || u.role === 'both');
export const canConsume = (u: User | null) => !!u && u.orgRole !== 'viewer' && (u.role === 'consumer' || u.role === 'both');
export const orgRoleLabel = { admin: 'Organisation admin', engineer: 'Energy / process engineer', viewer: 'Viewer (read-only)' } as const;
export const roleLabel: Record<User['role'], string> = {
  supplier: 'Heat Supplier', consumer: 'Heat Consumer', both: 'Supplier & Consumer', analyst: 'Industry / Research Analyst',
};
