import { useMemo } from 'react'
import { useApp } from '../state'
import { fmtTime, rupee } from '../format'
import { useCountUp } from '../lib/motion'
import { BOARDS } from '../data/boards'
import { CONDITION_FACTOR, METAL_PAYOUT } from '../data/reference'
import type { Market, Range } from '../types'

interface Row { code: string; label: string; sub: string; range: Range; live: boolean }

/** Resale range per chip for one part type, from the sample-board price list. */
function chipRange(m: Market, kind: 'RAM' | 'IC'): Range {
  const parts = BOARDS.flatMap((b) => b.parts).filter((p) => p.kind === kind)
  const lo = Math.min(...parts.map((p) => p.newUsd[0])) * m.fx * CONDITION_FACTOR.fair
  const hi = Math.max(...parts.map((p) => p.newUsd[1])) * m.fx * CONDITION_FACTOR.good
  return [Math.round(lo), Math.round(hi)]
}
/** Recycler payout per kg of bare board, averaged over the sample boards. */
function metalPerKg(m: Market): Range {
  const perKg = BOARDS.map(({ metals: x }) => {
    const gross = (x.auMg / 1000) * m.goldInrPerG + (x.agMg / 1000) * m.silverInrPerG + (x.pdMg / 1000) * m.pdInrPerG + x.cuG * m.cuInrPerG
    return (gross / x.massG) * 1000
  })
  const avg = perKg.reduce((a, b) => a + b, 0) / perKg.length
  return [Math.round(avg * METAL_PAYOUT[0]), Math.round(avg * METAL_PAYOUT[1])]
}

function Cell({ r, i }: { r: Row; i: number }) {
  const { t } = useApp()
  const lo = useCountUp(r.range[0], 1000)
  const hi = useCountUp(r.range[1], 1200)
  return (
    <li className="mk-cell" style={{ ['--i' as string]: i }}>
      <div className="mk-top">
        <span className="mk-code">{r.code}</span>
        <span className={'mk-state' + (r.live ? ' on' : '')}><i />{r.live ? t('mk.live') : t('mk.ref')}</span>
      </div>
      <b className="mk-val">{rupee(lo)}<span className="mk-dash">–</span>{rupee(hi)}</b>
      <span className="mk-sub"><b>{r.label}</b> · {r.sub}</span>
    </li>
  )
}

/** Market readout: what chips, ICs and bare-board metals are worth right now. */
export default function MarketStrip({ compact = false }: { compact?: boolean }) {
  const { t, market: m } = useApp()
  const rows: Row[] = useMemo(() => [
    { code: 'MEM', label: t('mk.chip'), sub: t('mk.chipSub'), range: chipRange(m, 'RAM'), live: m.live.fx },
    { code: 'IC', label: t('mk.ic'), sub: t('mk.icSub'), range: chipRange(m, 'IC'), live: m.live.fx },
    { code: 'PCB', label: t('mk.metal'), sub: t('mk.metalSub'), range: metalPerKg(m), live: m.live.gold },
  ], [m, t])
  const anyLive = rows.some((r) => r.live)
  return (
    <section className={'market' + (compact ? ' compact' : '')}>
      <div className="mk-panel">
        <header className="mk-head">
          <span className="mk-title"><span className={'mk-led' + (anyLive ? ' on' : '')} />{t('market.title')}</span>
          <span className="mk-meta">
            <span>{m.updatedAt ? t('market.updated', { time: fmtTime(m.updatedAt) }) : t('market.reference')}</span>
            {!compact && <span className="mk-dim"> · {t('mk.refresh')}</span>}
          </span>
        </header>
        <ul className="mk-grid three">{rows.map((r, i) => <Cell key={r.code} r={r} i={i} />)}</ul>
      </div>
      {!compact && <p className="mk-note">{t('mk.basis')}</p>}
    </section>
  )
}
