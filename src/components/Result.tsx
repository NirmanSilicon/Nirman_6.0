import { useMemo, useRef, useState } from 'react'
import { useApp } from '../state'
import { ROUTES, NEXT_STEPS } from '../data/boards'
import { METAL_PAYOUT } from '../data/reference'
import { actionFor, priceAnalysis } from '../services/pricing'
import { gmapsFind } from '../services/places'
import { fmtDate, mid, range, rupee } from '../format'
import { haptic, useCountUp, useReveal } from '../lib/motion'
import { ChartCard, HBars, Legend, S1, SplitBar } from './Charts'
import MarketStrip from './MarketStrip'
import SoldSheet from './SoldSheet'
import Sheet from './Sheet'
import { Back, Camera, Check, Chip, Download, Edit, Pin, Shield, Warn } from './Icons'
import type { Analysis, Part } from '../types'

const ACTION_CLS = { resell: 'good', test: 'fair', recycle: 'poor' } as const
const METRICS = ['value', 'cost', 'energy', 'co2'] as const

function Dots({ n }: { n: number }) {
  return <span className="dots" aria-label={`${n}/5`}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= n ? 'on' : ''} style={{ ['--i' as string]: i }} />)}</span>
}

function Price({ lo, hi }: { lo: number; hi: number }) {
  const a = useCountUp(lo, 1300)
  const b = useCountUp(hi, 1500)
  return <span>{rupee(a)}<span className="dash"> – </span>{rupee(b)}</span>
}

interface Props { analysis: Analysis; imageUrl: string; onBack: () => void; onRescan: () => void }

export default function Result({ analysis: initial, imageUrl, onBack, onRescan }: Props) {
  const { t, tx, lang, market, data, fixPart, markRecycled, loc } = useApp()
  const [analysis, setAnalysis] = useState(initial)
  const [active, setActive] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [fixing, setFixing] = useState<Part | null>(null)
  const [draft, setDraft] = useState('')
  const [thanks, setThanks] = useState(false)
  const [selling, setSelling] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const scroller = useReveal<HTMLDivElement>([])
  const priced = useMemo(() => priceAnalysis(analysis, market), [analysis, market])
  const T = priced.totals
  const scan = data.scans.find((s) => s.id === analysis.scanId)
  const lowest = Math.min(...analysis.parts.map((p) => p.confidence))
  const fixClose = useRef<() => void>(() => setFixing(null))

  const back = () => { setLeaving(true); setTimeout(onBack, 320) }
  const rescan = () => { setLeaving(true); setTimeout(onRescan, 260) }

  const openFix = (p: Part) => { setFixing(p); setDraft(p.model); setThanks(false) }
  const saveFix = () => {
    const model = draft.trim()
    if (!model || !fixing) return
    setAnalysis((a) => ({ ...a, parts: a.parts.map((p) => (p.id === fixing.id ? { ...p, model, corrected: true, confidence: 100 } : p)) }))
    fixPart(analysis.scanId, fixing.id, model)
    setThanks(true); haptic([10, 40, 10])
    setTimeout(() => fixClose.current(), 1200)
  }

  const focusPart = (id: string) => {
    setActive(id); setOpen(id); haptic(8)
    document.getElementById('part-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  const downloadRecord = () => {
    const record = {
      scanId: analysis.scanId, scannedAt: analysis.scannedAt, boardType: tx(analysis.boardType),
      estimatedValueInr: { min: T.all[0], max: T.all[1] },
      market: { usdInr: market.fx, goldInrPerGram: Math.round(market.goldInrPerG), livePrices: market.live, at: market.updatedAt },
      recommendedRoute: 'Reuse',
      parts: priced.parts.map((p) => ({ kind: p.kind, model: p.model, maker: p.maker, qty: p.qty, condition: p.condition, confidence: p.confidence, priceInr: { min: p.price[0], max: p.price[1] } })),
      bareBoardMetalsInr: { min: T.metal[0], max: T.metal[1] },
      note: analysis.demo ? 'Generated from demo detection data' : undefined,
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(record, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a'); a.href = url; a.download = `${analysis.scanId}-record.json`; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const metalMax = Math.max(...priced.metal.rows.map((x) => x.value), 1)

  return (
    <div className={'result-layer' + (leaving ? ' leaving' : '')} role="dialog" aria-modal="true" aria-label={t('res.title')}>
      <div className="result" ref={scroller} onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 40)}>
        <header className={'res-top' + (scrolled ? ' scrolled' : '')}>
          <button className="glass-btn" onClick={back} aria-label={t('back')}><Back size={22} /></button>
          <h1>{t('res.title')}</h1>
          {analysis.demo ? <span className="pill amber">{t('res.demo')}</span> : <span className="pill live"><span className="live-dot on" />{t('res.live')}</span>}
          <button className="btn btn-primary btn-sm hide-sm" onClick={rescan}><Camera size={17} /> {t('res.again')}</button>
        </header>

        <div className="res-grid">
        <div className="res-col">

        {/* photo + detections */}
        <section className="res-photo">
          <div className="photo-wrap">
            <img src={imageUrl} alt={t('res.photoAlt')} />
            {analysis.parts.map((p, i) => (
              <button key={p.id} className={'bbox ' + p.condition + (active === p.id ? ' sel' : '')}
                style={{ left: p.box.x + '%', top: p.box.y + '%', width: p.box.w + '%', height: p.box.h + '%', ['--i' as string]: i }}
                onClick={() => focusPart(p.id)} aria-label={`${tx(p.name)} ${p.model}`}>
                <span className="tagbox">{i + 1} · {p.kind}</span>
              </button>
            ))}
            <span className="photo-fade" />
          </div>
          <p className="fine left">{analysis.demo ? t('res.boxesDemo') : t('res.boxes')}</p>
        </section>

        {/* value */}
        <section className="card value-card" data-reveal>
          <span className="eyebrow">{t('res.worth')}</span>
          <div className="big-price"><Price lo={T.all[0]} hi={T.all[1]} /></div>
          <p className="muted small">{t('res.range')}</p>
          <div className="split">
            <div><small>{t('res.chips')}</small><b>{range(T.chips)}</b></div>
            <div><small>{t('res.metals')}</small><b>{range(T.metal)}</b></div>
          </div>
          <SplitBar a={{ label: t('res.chips'), value: mid(T.chips) }} b={{ label: t('res.metals'), value: mid(T.metal) }} />
          <div className="conf">
            <div className="conf-head"><span>{t('res.confidence')}</span><b>{analysis.confidence}%</b></div>
            <div className="bar"><span style={{ width: analysis.confidence + '%' }} /></div>
            {lowest < 80 && <p className="hint"><Warn size={16} /> {t('res.lowConf')}</p>}
          </div>
        </section>

        <div data-reveal><MarketStrip compact /></div>
        </div>

        <div className="res-col">
        <section className="card verdict" data-reveal>
          <span className="verdict-ic"><Check size={22} /></span>
          <div><span className="eyebrow">{t('res.best')}</span><h2>{t('res.bestTitle')}</h2><p>{t('res.bestText')}</p></div>
        </section>

        {/* parts */}
        <section className="res-sec">
          <div className="sec-head" data-reveal><h2>{t('res.parts')} <span className="count">{analysis.parts.length}</span></h2><small>{tx(analysis.boardType)}</small></div>
          <ul className="parts">
            {priced.parts.map((p, i) => {
              const action = actionFor(p.condition)
              const isOpen = open === p.id
              return (
                <li key={p.id} id={'part-' + p.id} data-reveal style={{ ['--i' as string]: i }}
                  className={'card part' + (active === p.id ? ' sel' : '') + (isOpen ? ' open' : '')}>
                  <button className="part-head" onClick={() => { setActive(p.id); setOpen(isOpen ? null : p.id) }} aria-expanded={isOpen}>
                    <span className={'part-n ' + p.condition}>{i + 1}</span>
                    <span className="part-title">
                      <b>{tx(p.name)}{p.qty > 1 && <span className="qty"> ×{p.qty}</span>}</b>
                      <small><code>{p.model}</code> · {p.maker}</small>
                    </span>
                    <span className="part-price">{range(p.price)}</span>
                  </button>
                  <div className="tags">
                    <span className={'tag ' + p.condition}>{t('res.condition')}: {t('cond.' + p.condition)}</span>
                    <span className={'tag ' + ACTION_CLS[action]}>{t('action.' + action)}</span>
                    <span className={'tag neutral' + (p.confidence < 80 ? ' warn' : '')}>{p.corrected ? t('res.corrected') : t('res.sure', { n: p.confidence })}</span>
                    {p.src === 'estimate' && <span className="tag neutral">{t('res.est')}</span>}
                  </div>
                  <div className={'collapse' + (isOpen ? ' open' : '')}>
                    <div>
                      <ul className="notes">{p.notes.map((n, k) => <li key={k}>{tx(n)}</li>)}</ul>
                      <div className="basis">
                        <b>{t('res.how')}</b>
                        <p>{t('res.basis', { new: range(p.newInr), pct: Math.round(p.factor * 100), cond: t('cond.' + p.condition), qty: p.qty })}</p>
                        <small className="muted">{p.src === 'distributor' ? t('res.srcDist') : t('res.srcEst')}</small>
                      </div>
                      <button className="link" onClick={() => openFix(p)}><Edit size={15} /> {t('res.fix')}</button>
                    </div>
                  </div>
                </li>
              )
            })}
            <li className="card part metal open" data-reveal>
              <div className="part-head static">
                <span className="part-n metal"><Chip size={16} /></span>
                <span className="part-title"><b>{t('res.bare')}</b><small>{t('res.bareNote', { lo: METAL_PAYOUT[0] * 100, hi: METAL_PAYOUT[1] * 100 })}</small></span>
                <span className="part-price">{range(T.metal)}</span>
              </div>
              <div className="tags"><span className="tag poor">{t('action.recycle')}</span></div>
              <ul className="metal-rows">
                {priced.metal.rows.map((r, i) => (
                  <li key={r.key} style={{ ['--i' as string]: i }}>
                    <span className="m-name"><i className={'live-dot' + (r.live ? ' on' : '')} />{t('metal.' + r.key)}</span>
                    <span className="mbar"><i style={{ width: Math.max(3, (r.value / metalMax) * 100) + '%' }} /></span>
                    <span className="m-amt">{r.amount}</span>
                    <b>{rupee(r.value)}</b>
                  </li>
                ))}
                <li className="tot"><span>{t('res.metalTotal')}</span><b>{rupee(priced.metal.gross)}</b></li>
              </ul>
            </li>
          </ul>
        </section>
        </div>
        </div>

        <ChartCard
          title={t('chart.partsTitle')} sub={t('chart.partsSub')}
          legend={<Legend items={[{ color: S1, label: t('chart.low') }, { color: 'rgba(74,222,128,.35)', label: t('chart.high') }]} />}
          table={{ cols: [t('col.part'), t('col.low'), t('col.high')], rows: [...priced.parts.map((p) => [`${tx(p.name)}${p.qty > 1 ? ' ×' + p.qty : ''}`, rupee(p.price[0]), rupee(p.price[1])]), [t('res.bare'), rupee(T.metal[0]), rupee(T.metal[1])]] }}>
          <HBars aria={t('chart.partsTitle')}
            rows={[...priced.parts.map((p) => ({ label: `${tx(p.name)}${p.qty > 1 ? ' ×' + p.qty : ''}`, min: p.price[0], max: p.price[1], text: `${rupee(p.price[0])}–${rupee(p.price[1])}` })),
              { label: t('res.bare'), min: T.metal[0], max: T.metal[1], text: `${rupee(T.metal[0])}–${rupee(T.metal[1])}` }]} />
        </ChartCard>

        {/* routes */}
        <section className="res-sec">
          <div className="sec-head" data-reveal><h2>{t('res.routes')}</h2><small>{t('res.moreDots')}</small></div>
          <div className="routes" data-reveal>
            {ROUTES.map((r, i) => (
              <article key={r.id} className={'card route' + (r.id === 'reuse' ? ' best' : '')} style={{ ['--i' as string]: i }}>
                <div className="route-head"><h3>{tx(r.name)}</h3>{r.id === 'reuse' && <span className="pill accent">{t('res.recommended')}</span>}</div>
                <p>{tx(r.desc)}</p>
                <dl>{METRICS.map((k) => (<div key={k}><dt>{t('metric.' + k)}</dt><dd><Dots n={r.scores[k]} /></dd></div>))}</dl>
              </article>
            ))}
          </div>
        </section>

        <div className="res-grid bottom">
        {/* next steps */}
        <section className="card steps-card" data-reveal>
          <h2>{t('res.next')}</h2>
          <ol className="todo">
            {NEXT_STEPS.map((s, i) => (<li key={i} style={{ ['--i' as string]: i }}><span className="todo-n">{i + 1}</span><div><b>{tx(s.t)}</b><p>{tx(s.d)}</p></div></li>))}
          </ol>
          <a className="btn btn-primary btn-block" target="_blank" rel="noreferrer" href={gmapsFind(loc.city)}><Pin size={18} /> {t('res.findRecycler')}</a>
          {scan?.status === 'scanned' && (
            <div className="btn-pair">
              <button className="btn btn-ghost" onClick={() => setSelling(true)}>{t('act.sold')}</button>
              <button className="btn btn-ghost" onClick={() => { haptic(10); markRecycled(scan.id) }}>{t('act.recycled')}</button>
            </div>
          )}
          {scan && scan.status !== 'scanned' && <div className="done-badge"><Check size={16} /> {t('status.' + scan.status)}</div>}
          <p className="safety"><Warn size={16} /> {t('res.safety')}</p>
        </section>

        <section className="card report" data-reveal>
          <div className="report-top">
            <span className="icon-bubble"><Shield size={20} /></span>
            <div><h3>{t('res.record')}</h3><p className="muted small">{t('res.recordText')}</p></div>
          </div>
          <small className="mono muted">ID {analysis.scanId} · {fmtDate(analysis.scannedAt, lang)}</small>
          <button className="btn btn-ghost btn-block" onClick={downloadRecord}><Download size={18} /> {t('res.download')}</button>
        </section>
        </div>

        <div className="res-spacer" />
      </div>

      <div className="res-cta show-sm-block">
        <button className="btn btn-primary btn-xl btn-block shine" onClick={rescan}><Camera size={22} /> {t('res.again')}</button>
      </div>

      {fixing && (
        <Sheet onClose={() => setFixing(null)} label={t('fix.title')}>
          {(close) => { fixClose.current = close; return (
            thanks ? (
              <div className="thanks">
                <svg viewBox="0 0 52 52" className="check-draw" aria-hidden="true"><circle cx="26" cy="26" r="24" /><path d="M15 27l7 7 15-16" /></svg>
                <h3>{t('fix.thanks')}</h3><p className="muted">{t('fix.thanksText')}</p>
              </div>
            ) : (
              <div className="sheet-body">
                <h3>{t('fix.title')}</h3>
                <p className="muted">{tx(fixing.name)} – {t('fix.current')} <code>{fixing.model}</code></p>
                <label className="field">
                  <input value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus placeholder=" " className="mono" />
                  <span>{t('fix.ph')}</span>
                </label>
                <div className="sheet-actions"><button className="btn btn-ghost" onClick={close}>{t('cancel')}</button><button className="btn btn-primary" onClick={saveFix}>{t('save')}</button></div>
                <small className="muted">{t('fix.note')}</small>
              </div>
            )
          ) }}
        </Sheet>
      )}
      {selling && scan && <SoldSheet scan={scan} onClose={() => setSelling(false)} />}
    </div>
  )
}
