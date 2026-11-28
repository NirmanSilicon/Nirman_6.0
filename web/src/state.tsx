import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { dict, type Lang } from './i18n'
import { cachedMarket, fetchMarket } from './services/market'
import * as api from './services/api'
import { levelInfo } from './data/gamify'
import { priceAnalysis } from './services/pricing'
import { DEFAULT_LOC } from './data/places'
import type { Analysis, LevelInfo, Loc, Market, PointEvent, Scan, Text, User, UserData } from './types'

type AuthMode = false | 'login' | 'signup'
type Vars = Record<string, string | number>

export interface AppCtx {
  lang: Lang
  setLang: (l: Lang) => void
  t: (key: string, vars?: Vars) => string
  tx: (o: Text | undefined) => string
  token: string | null
  user: User | null
  login: (email: string, password: string) => Promise<void>
  signup: (name: string, email: string, password: string) => Promise<void>
  logout: () => void
  authOpen: AuthMode
  setAuthOpen: (m: AuthMode) => void
  data: UserData
  points: number
  level: LevelInfo
  market: Market
  loc: Loc
  setLoc: (l: Loc) => void
  toast: (msg: string) => void
  toastMsg: { id: number; msg: string } | null
  recordScan: (a: Analysis, thumb: string) => void
  markSold: (scanId: string, price: number) => void
  markRecycled: (scanId: string) => void
  fixPart: (scanId: string, partId: string, model: string) => void
}

const Ctx = createContext<AppCtx | null>(null)
export const useApp = () => {
  const c = useContext(Ctx)
  if (!c) throw new Error('useApp outside provider')
  return c
}

const EMPTY: UserData = { scans: [], events: [] }
function rd<T>(k: string, d: T): T { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : d } catch { return d } }
const wr = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* storage unavailable */ } }
const dataKey = (u: User | null) => 'ob_data_' + (u?.id || 'guest')
const time = (s: string) => new Date(s).getTime()

function merge(a: UserData | undefined, b: UserData | undefined): UserData {
  const scans = new Map<string, Scan>(); const events = new Map<string, PointEvent>()
  ;[b, a].forEach((s) => { s?.scans?.forEach((x) => scans.set(x.id, x)); s?.events?.forEach((x) => events.set(x.id, x)) })
  return {
    scans: [...scans.values()].sort((x, y) => time(y.at) - time(x.at)),
    events: [...events.values()].sort((x, y) => time(y.at) - time(x.at)),
  }
}
const sum = (events: PointEvent[]) => events.reduce((s, e) => s + e.pts, 0)

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => rd<Lang>('ob_lang', (navigator.language || '').startsWith('hi') ? 'hi' : 'en'))
  const [token, setToken] = useState<string | null>(() => rd('ob_token', null))
  const [user, setUser] = useState<User | null>(() => rd('ob_user', null))
  const [data, setData] = useState<UserData>(() => rd(dataKey(rd<User | null>('ob_user', null)), EMPTY))
  const [market, setMarket] = useState<Market>(() => cachedMarket().market)
  const [loc, setLocState] = useState<Loc>(() => rd('ob_loc', DEFAULT_LOC))
  const [authOpen, setAuthOpen] = useState<AuthMode>(false)
  const [toastMsg, setToastMsg] = useState<{ id: number; msg: string } | null>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout>>()

  useEffect(() => { document.documentElement.lang = lang; wr('ob_lang', lang) }, [lang])
  const setLang = (l: Lang) => setLangState(l)

  const t = useCallback((key: string, vars?: Vars) => {
    let s = dict[lang]?.[key] ?? dict.en[key] ?? key
    if (vars) Object.keys(vars).forEach((k) => { s = s.split('{' + k + '}').join(String(vars[k])) })
    return s
  }, [lang])
  const tx = useCallback((o: Text | undefined) => (o && typeof o === 'object' ? o[lang] ?? o.en : o ?? ''), [lang])

  const toast = useCallback((msg: string) => {
    setToastMsg({ id: Date.now(), msg })
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToastMsg(null), 3600)
  }, [])

  // ---- live market ----
  useEffect(() => {
    let alive = true
    const load = () => fetchMarket().then((m) => { if (alive) setMarket(m) }).catch(() => {})
    const c = cachedMarket()
    if (!c.fresh) load()
    const id = setInterval(load, 5 * 60 * 1000)
    return () => { alive = false; clearInterval(id) }
  }, [])

  // ---- persist data locally; sync to server when logged in ----
  useEffect(() => { wr(dataKey(user), data) }, [data, user])
  const syncTimer = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => {
    if (!token) return
    clearTimeout(syncTimer.current)
    syncTimer.current = setTimeout(() => { api.saveState(token, data).catch(() => {}) }, 900)
    return () => clearTimeout(syncTimer.current)
  }, [data, token])

  // restore session
  useEffect(() => {
    if (!token) return
    api.me(token)
      .then((r) => { setUser(r.user); wr('ob_user', r.user); setData((d) => merge(r.state, d)) })
      .catch((e) => {
        if ((e as api.ApiError).status === 401) {
          setToken(null); setUser(null); wr('ob_token', null); wr('ob_user', null); setData(rd(dataKey(null), EMPTY))
        }
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const finishAuth = (r: { token: string; user: User; state: UserData }) => {
    const guest = rd(dataKey(null), EMPTY)
    const merged = merge(r.state, guest)
    wr(dataKey(null), EMPTY)
    setToken(r.token); setUser(r.user); setData(merged)
    wr('ob_token', r.token); wr('ob_user', r.user)
    setAuthOpen(false)
    toast(t('auth.welcome', { name: r.user.name.split(' ')[0] }))
  }
  const login = async (email: string, password: string) => finishAuth(await api.login(email, password))
  const signup = async (name: string, email: string, password: string) => finishAuth(await api.signup(name, email, password))
  const logout = () => {
    if (token) api.logout(token).catch(() => {})
    setToken(null); setUser(null); wr('ob_token', null); wr('ob_user', null)
    setData(rd(dataKey(null), EMPTY))
  }

  // ---- derived ----
  const points = useMemo(() => sum(data.events), [data.events])
  const level = useMemo(() => levelInfo(points), [points])

  const award = (events: PointEvent[], scanId: string, type: string, pts: number, at = new Date().toISOString(), extra = '') => {
    const id = `${type}:${scanId}${extra}`
    return events.some((e) => e.id === id) ? events : [{ id, type, pts, at, scanId }, ...events]
  }
  const announce = (before: number, gained: number) => {
    const after = levelInfo(before + gained)
    const prev = levelInfo(before)
    toast(after.level > prev.level ? t('toast.levelUp', { pts: gained, level: after.level }) : t('toast.points', { pts: gained }))
  }

  const recordScan = useCallback((analysis: Analysis, thumb: string) => {
    const scan: Scan = {
      id: analysis.scanId, at: analysis.scannedAt, boardId: analysis.boardId, boardType: analysis.boardType,
      confidence: analysis.confidence, thumb, status: 'scanned', demo: analysis.demo,
      parts: analysis.parts.map((p) => ({ id: p.id, kind: p.kind, name: p.name, model: p.model, qty: p.qty, condition: p.condition, newUsd: p.newUsd })),
      metals: analysis.metals,
      valueAtScan: priceAnalysis(analysis, market).totals.all,
    }
    let gained = 0
    setData((d) => {
      if (d.scans.some((s) => s.id === scan.id)) return d
      let ev = award(d.events, scan.id, 'scan', 10, scan.at); gained += 10
      if (scan.confidence >= 85) { ev = award(ev, scan.id, 'clear', 5, scan.at); gained += 5 }
      return { scans: [scan, ...d.scans], events: ev }
    })
    setTimeout(() => announce(points, gained || 10), 0)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [market, points])

  const markSold = (scanId: string, price: number) => {
    const scan = data.scans.find((s) => s.id === scanId)
    if (!scan) return
    const now = priceAnalysis(scan, market).totals.all
    const atMarket = price >= now[0]
    const gained = 20 + (atMarket ? 10 : 0)
    setData((d) => ({
      scans: d.scans.map((s) => (s.id === scanId ? { ...s, status: 'sold', soldPrice: price, soldAt: new Date().toISOString(), soldAtMarket: atMarket } : s)),
      events: award(award(d.events, scanId, 'sold', 20), scanId, 'soldMarket', atMarket ? 10 : 0),
    }))
    announce(points, gained)
  }
  const markRecycled = (scanId: string) => {
    setData((d) => ({
      scans: d.scans.map((s) => (s.id === scanId ? { ...s, status: s.status === 'sold' ? 'sold' : 'recycled', recycledAt: new Date().toISOString() } : s)),
      events: award(d.events, scanId, 'recycled', 15),
    }))
    announce(points, 15)
  }
  const fixPart = (scanId: string, partId: string, model: string) => {
    setData((d) => ({
      scans: d.scans.map((s) => (s.id === scanId ? { ...s, parts: s.parts.map((p) => (p.id === partId ? { ...p, model, corrected: true } : p)) } : s)),
      events: award(d.events, scanId, 'fix', 3, undefined, ':' + partId),
    }))
    if (!data.events.some((e) => e.id === `fix:${scanId}:${partId}`)) announce(points, 3)
  }

  const setLoc = (l: Loc) => { setLocState(l); wr('ob_loc', l) }

  const value: AppCtx = {
    lang, setLang, t, tx, token, user, login, signup, logout, authOpen, setAuthOpen,
    data, points, level, market, loc, setLoc, toast, toastMsg,
    recordScan, markSold, markRecycled, fixPart,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
