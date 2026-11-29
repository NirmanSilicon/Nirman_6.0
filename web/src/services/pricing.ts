import { CONDITION_FACTOR, METAL_PAYOUT } from '../data/reference'
import type { Action, Condition, Market, Metals, PriceablePart, Range } from '../types'

const r = (n: number) => Math.round(n)
const add = (a: Range, b: Range): Range => [a[0] + b[0], a[1] + b[1]]

export type Priced<P> = P & { factor: number; newInr: Range; price: Range }
export interface MetalRow { key: 'Gold' | 'Silver' | 'Palladium' | 'Copper'; amount: string; value: number; live: boolean }
export interface PricedAnalysis<P> {
  parts: Priced<P>[]
  metal: { rows: MetalRow[]; gross: number; price: Range }
  totals: { chips: Range; metal: Range; all: Range }
}

/**
 * Price an analysis with the current market.
 *  chip price   = new distributor price (US$) × USD/INR × condition factor × quantity
 *  metals price = (Au, Ag, Pd, Cu content × live metal price) × recycler payout share
 */
export function priceAnalysis<P extends PriceablePart>(a: { parts: P[]; metals: Metals }, m: Market): PricedAnalysis<P> {
  const parts = a.parts.map((p) => {
    const f = CONDITION_FACTOR[p.condition] ?? CONDITION_FACTOR.fair
    const newInr: Range = [p.newUsd[0] * m.fx, p.newUsd[1] * m.fx]
    return {
      ...p,
      factor: f,
      newInr: [r(newInr[0]), r(newInr[1])] as Range,
      price: [r(newInr[0] * f * p.qty), r(newInr[1] * f * p.qty)] as Range,
    }
  })

  const mt = a.metals
  const rows: MetalRow[] = [
    { key: 'Gold', amount: `${mt.auMg} mg`, value: (mt.auMg / 1000) * m.goldInrPerG, live: m.live.gold },
    { key: 'Silver', amount: `${mt.agMg} mg`, value: (mt.agMg / 1000) * m.silverInrPerG, live: m.live.silver },
    { key: 'Palladium', amount: `${mt.pdMg} mg`, value: (mt.pdMg / 1000) * m.pdInrPerG, live: m.live.pd },
    { key: 'Copper', amount: `${mt.cuG} g`, value: mt.cuG * m.cuInrPerG, live: false },
  ]
  const gross = rows.reduce((s, x) => s + x.value, 0)
  const metal = {
    rows: rows.map((x) => ({ ...x, value: r(x.value) })),
    gross: r(gross),
    price: [r(gross * METAL_PAYOUT[0]), r(gross * METAL_PAYOUT[1])] as Range,
  }

  const chips = parts.reduce<Range>((s, p) => add(s, p.price), [0, 0])
  return { parts, metal, totals: { chips, metal: metal.price, all: add(chips, metal.price) } }
}

export function actionFor(condition: Condition): Action {
  return condition === 'good' ? 'resell' : condition === 'fair' ? 'test' : 'recycle'
}
