import { OZ_G, REFERENCE } from '../data/reference'
import type { LiveFlags, Market, RawMarket } from '../types'

const KEY = 'ob_market_v1'
const FRESH_MS = 5 * 60 * 1000

async function getJson(url: string, ms = 6000) {
  const c = new AbortController()
  const id = setTimeout(() => c.abort(), ms)
  try {
    const res = await fetch(url, { signal: c.signal })
    if (!res.ok) throw new Error(String(res.status))
    return await res.json()
  } finally { clearTimeout(id) }
}

export function derive(raw: RawMarket, live: LiveFlags, updatedAt: number | null): Market {
  return {
    ...raw,
    live,
    updatedAt,
    goldInrPerG: (raw.xauUsd / OZ_G) * raw.fx,
    silverInrPerG: (raw.xagUsd / OZ_G) * raw.fx,
    pdInrPerG: (raw.pdUsd / OZ_G) * raw.fx,
    cuInrPerG: (raw.cuUsdKg * raw.fx) / 1000,
  }
}

export function referenceMarket() {
  return derive(REFERENCE, { fx: false, gold: false, silver: false, pd: false }, null)
}

export function cachedMarket(): { market: Market; fresh: boolean } {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (c?.raw) return { market: derive(c.raw, c.live, c.t), fresh: Date.now() - c.t < FRESH_MS }
  } catch { /* ignore */ }
  return { market: referenceMarket(), fresh: false }
}

/** Live: USD/INR (open.er-api.com) and gold / silver / palladium spot (gold-api.com, xaus.com as gold backup). */
export async function fetchMarket(): Promise<Market> {
  const raw: RawMarket = { ...REFERENCE }
  const live: LiveFlags = { fx: false, gold: false, silver: false, pd: false }

  const [fx, au, ag, pd] = await Promise.allSettled([
    getJson('https://open.er-api.com/v6/latest/USD'),
    getJson('https://api.gold-api.com/price/XAU'),
    getJson('https://api.gold-api.com/price/XAG'),
    getJson('https://api.gold-api.com/price/XPD'),
  ])
  const num = (x: unknown): x is number => typeof x === 'number' && isFinite(x) && x > 0

  if (fx.status === 'fulfilled' && num(fx.value?.rates?.INR)) { raw.fx = fx.value.rates.INR; live.fx = true }
  if (au.status === 'fulfilled' && num(au.value?.price)) { raw.xauUsd = au.value.price; live.gold = true }
  if (ag.status === 'fulfilled' && num(ag.value?.price)) { raw.xagUsd = ag.value.price; live.silver = true }
  if (pd.status === 'fulfilled' && num(pd.value?.price)) { raw.pdUsd = pd.value.price; live.pd = true }

  if (!live.gold) {
    try {
      const x = await getJson('https://xaus.com/api/v1/spot')
      if (num(x?.spot_usd_oz)) { raw.xauUsd = x.spot_usd_oz; live.gold = true }
    } catch { /* keep reference */ }
  }

  const t = Date.now()
  if (live.fx || live.gold) {
    try { localStorage.setItem(KEY, JSON.stringify({ raw, live, t })) } catch { /* ignore */ }
  }
  return derive(raw, live, t)
}
