import type { Lang } from './i18n'
import type { Range } from './types'

export const rupee = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN')
export const range = ([a, b]: Range) => `${rupee(a)} – ${rupee(b)}`
export const mid = ([a, b]: Range) => (a + b) / 2
export const fmtDate = (iso: string, lang: Lang) =>
  new Date(iso).toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short' })
export const fmtTime = (ts: number) => new Date(ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
export const fmtKm = (km: number) => (km < 1 ? Math.round(km * 1000) + ' m' : km.toFixed(1) + ' km')
