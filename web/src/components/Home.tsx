import { useEffect, useMemo, useRef, useState } from 'react'
import { useApp } from '../state'
import { RULES, MAX_LEVEL } from '../data/gamify'
import { priceAnalysis } from '../services/pricing'
import { fmtDate, range } from '../format'
import { useCountUp, useInView, useReveal } from '../lib/motion'
import MarketStrip from './MarketStrip'
import { HeroCircuit } from './Pcb'
import LoopRing from './LoopRing'
import { StoreRow, StoreSkeleton, useAddresses, useNearby } from './Stores'
import { Arrow, Camera, Check, Chip, Pin, Route, Rupee, Trophy, Upload } from './Icons'
import type { Page, Scan, ScanStatus } from '../types'

export function useCounts(scans: Scan[]) {
  return useMemo(() => ({
    scanned: scans.length,
    parts: scans.reduce((s, x) => s + x.parts.reduce((a, p) => a + p.qty, 0), 0),
    sold: scans.filter((s) => s.status === 'sold').length,
    recycled: scans.filter((s) => s.status === 'recycled').length,
  }), [scans])
}

function Donut({ pct = 43 }: { pct?: number }) {
  const { t } = useApp()
  const [ref, seen] = useInView<SVGSVGElement>(0.4)
  const n = useCountUp(pct, 1200, seen)
  return (
    <svg ref={ref} viewBox="0 0 140 140" className={'donut' + (seen ? ' seen' : '')} role="img" aria-label={`${pct}% ${t('problem.processed')}`}>
      <circle cx="70" cy="70" r="54" fill="none" stroke="#F2F2F3" strokeWidth="14" opacity=".12" />
      <circle cx="70" cy="70" r="54" fill="none" stroke="#F2F2F3" strokeWidth="14" strokeLinecap="round" pathLength={100}
        strokeDasharray="100 100" strokeDashoffset={seen ? 100 - pct : 100} transform="rotate(-90 70 70)" className="donut-arc" />
      <text x="70" y="70" textAnchor="middle" className="donut-n">{Math.round(n)}%</text>
      <text x="70" y="88" textAnchor="middle" className="donut-s">{t('problem.processed')}</text>
    </svg>
  )
}

export function StatusChip({ status }: { status: ScanStatus }) {
  const { t } = useApp()
  const cls = status === 'sold' ? 'good' : status === 'recycled' ? 'fair' : 'neutral'
  return <span className={'tag ' + cls}>{t('status.' + status)}</span>
}

export function RulesList() {
  const { tx } = useApp()
  return (
    <ul className="rules">
      {RULES.map((r) => (<li key={r.key}><b>+{r.pts}</b><span>{tx(r.label)}</span></li>))}
    </ul>
  )
}

/** Splits a headline into letters (words for Hindi, so conjuncts stay joined) for the outline → fill reveal. */
function Letters({ text, lang, start = 0, accent = false }: { text: string; lang: string; start?: number; accent?: boolean }) {
  const parts = lang === 'hi' ? text.split(/(\s+)/) : Array.from(text)
  return (
    <span className={'letters' + (accent ? ' accent' : '')} aria-label={text}>
      {parts.map((ch, i) => <span key={i} aria-hidden="true" className="ltr" style={{ ['--i' as string]: start + i }}>{ch === ' ' ? '\u00a0' : ch}</span>)}
    </span>
  )
}

interface Props { onScan: (o?: { x: number; y: number; rect?: DOMRect }) => void; onUpload: (f: Blob) => void; go: (p: Page) => void }

export default function Home({ onScan, onUpload, go }: Props) {
  const { t, tx, lang, user, setAuthOpen, data, level, points, market, loc } = useApp()
  const fileRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  // Enter opens the scanner (laptop demo shortcut) when nothing else has focus or is open
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.repeat) return
      const el = e.target as HTMLElement
      if (el.closest('input,textarea,select,button,a,[role="dialog"]') || document.querySelector('.sheet-layer,.camera,.analyzing,.result-layer')) return
      e.preventDefault(); scanFromPanel()
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onScan])
  const counts = useCounts(data.scans)
  const near = useNearby(loc)
  const addrOf = useAddresses(near.items.slice(0, 4), 4)
  const recent = data.scans.slice(0, 6)
  const STEPS: [typeof Camera, string][] = [[Camera, 'photo'], [Chip, 'parts'], [Rupee, 'value'], [Route, 'route']]
  const root = useReveal<HTMLElement>([recent.length, near.items.length, near.loading])
  const [lvRef, lvSeen] = useInView<HTMLDivElement>(0.3)
  const pts = useCountUp(points, 900, lvSeen)
  // the scanner panel morphs into the camera: pass its box so the camera can grow out of it
  const scanFromPanel = () => {
    const el = document.querySelector('.scanner')
    if (!el) { onScan(); return }
    const r = el.getBoundingClientRect()
    if (r.bottom < 0 || r.top > innerHeight) { onScan(); return }
    onScan({ x: r.left + r.width / 2, y: r.top + r.height / 2, rect: r })
  }
  const scanFrom = (e: React.MouseEvent) => {
    if ((e.currentTarget as HTMLElement).closest('.scanner')) { scanFromPanel(); return }
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); onScan({ x: r.left + r.width / 2, y: r.top + r.height / 2 })
  }

  return (
    <main className="page home" ref={root}>
      {/* HERO – centred; the scanner panel is the board's main chip */}
      <section className="hero">
        <div className="hero-board" aria-hidden="true"><HeroCircuit /></div>
        <div className="hero-copy">
          <span className="hero-brand">Ouro<b>Boros</b></span>
          <h1 className="hero-title">
            <Letters text={t('hero.title1')} lang={lang} />{' '}
            <Letters text={t('hero.title2')} lang={lang} start={t('hero.title1').length} accent />
          </h1>
          <p className="lead">{t('hero.lead')}</p>

          <div className={'scanner' + (dragging ? ' dragging' : '')}
            onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files?.[0]; if (f && f.type.startsWith('image/')) onUpload(f) }}>
            <span className="sc-corner tl" /><span className="sc-corner tr" /><span className="sc-corner bl" /><span className="sc-corner br" />
            <span className="sc-grid" aria-hidden="true" />
            <span className="sc-cross" aria-hidden="true" />
            <span className="sc-line" aria-hidden="true" />
            <span className="sc-tag" aria-hidden="true">U0 · SCANNER</span>
            <div className="sc-head">
              <span className="sc-icon"><Camera size={22} /></span>
              <div>
                <b>{dragging ? t('hero.dropActive') : t('hero.scanTitle')}</b>
                <small>{t('hero.scanSub')}</small>
              </div>
            </div>
            <button className="btn btn-primary btn-xl sc-cta" onClick={scanFrom}><Camera size={22} /> {t('scan.cta')}<kbd className="sc-kbd">↵</kbd></button>
            <p className="sc-alt"><Upload size={15} /> {t('hero.drop')} · <button type="button" className="link-btn" onClick={() => fileRef.current?.click()}>{t('hero.browse')}</button></p>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onUpload(f); e.target.value = '' }} />
          </div>

          <ul className="ticks">
            {['t1', 't2', 't3'].map((k, i) => <li key={k} style={{ ['--i' as string]: i }}><span className="tick"><Check size={13} /></span>{t('hero.' + k)}</li>)}
          </ul>
        </div>
      </section>

      <div data-reveal><MarketStrip /></div>

      {/* RECOVERY LOOP + LEVEL */}
      <section className="section">
        <div className="sec-head" data-reveal><h2>{t('loop.title')}</h2><small>{t('loop.sub')}</small></div>
        <div className="grid-2">
        <div className="card loop-card" data-reveal>
          <LoopRing counts={counts} />
          <p className="muted center-text">{t('loop.explain')}</p>
        </div>
        <div className="card level-card" data-reveal ref={lvRef}>
          <div className="lv-head">
            <span className="lv-badge"><Trophy size={22} /></span>
            <div className="lv-meta"><span className="eyebrow">{t('level')} {level.level} / {MAX_LEVEL}</span><h3>{tx(level.title)}</h3></div>
            <div className="lv-pts"><b>{Math.round(pts)}</b><small>{t('pts')}</small></div>
          </div>
          <div className="bar big"><span style={{ width: (lvSeen ? level.inLevel : 0) + '%' }} /></div>
          <p className="muted small">{level.done ? t('level.maxText') : t('level.toNext', { n: level.toNext, next: level.level + 1 })}</p>
          <div className="pips" aria-hidden="true">
            {Array.from({ length: MAX_LEVEL }, (_, i) => <i key={i} style={{ ['--i' as string]: i }} className={i + 1 < level.level || level.done ? 'done' : i + 1 === level.level ? 'now' : ''} />)}
          </div>
          <details className="disclose">
            <summary>{t('points.how')}<span className="chev" /></summary>
            <RulesList />
          </details>
          {!user && <button className="btn btn-soft btn-block" onClick={() => setAuthOpen('signup')}>{t('level.saveCta')}</button>}
        </div>
        </div>
      </section>

      {/* RECENT SCANS */}
      <section className="section">
        <div className="sec-head" data-reveal>
          <h2>{t('recent.title')}</h2>
          {recent.length > 0 && <a className="link" href="#impact" onClick={(e) => { e.preventDefault(); go('impact') }}>{t('recent.all')} <Arrow size={14} /></a>}
        </div>
        {recent.length === 0 ? (
          <div className="card empty" data-reveal>
            <div className="empty-art" aria-hidden="true"><Chip size={30} /></div>
            <p>{t('recent.empty')}</p>
            <button className="btn btn-primary" onClick={scanFrom}><Camera size={18} /> {t('scan.cta')}</button>
          </div>
        ) : (
          <div className="recent-grid" data-reveal>
            {recent.map((s, i) => {
              const now = priceAnalysis(s, market).totals.all
              return (
                <article className="recent-card" key={s.id} style={{ ['--i' as string]: i }}>
                  <div className="recent-img">{s.thumb ? <img src={s.thumb} alt="" /> : <Chip size={28} />}<StatusChip status={s.status} /></div>
                  <h4>{tx(s.boardType)}</h4>
                  <small className="muted">{fmtDate(s.at, lang)}</small>
                  <div className="recent-val">{range(now)}</div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {/* NEARBY STORES */}
      <section className="section">
        <div className="sec-head" data-reveal>
          <h2>{t('stores.title')}</h2>
          <small className="loc-chip"><Pin size={13} /> {loc.label}</small>
        </div>
        <div className="card stores-card" data-reveal>
          {near.loading && <StoreSkeleton n={3} />}
          {near.error && <div className="pad"><p>{t('stores.error')}</p><button className="btn btn-ghost btn-sm" onClick={near.retry}>{t('retry')}</button></div>}
          {!near.loading && !near.error && near.items.length === 0 && <p className="muted pad">{t('stores.none')}</p>}
          {!near.loading && <ul className="stores stagger">{near.items.slice(0, 4).map((p, i) => <StoreRow key={p.id} p={p} address={addrOf(p)} i={i} />)}</ul>}
          <button className="btn btn-primary btn-block" onClick={() => go('map')}><Pin size={18} /> {t('stores.seeMap')}</button>
          <small className="muted fine-left">{t('stores.verify')}</small>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="section" id="how">
        <div className="sec-head" data-reveal><h2>{t('how.title')}</h2><small>{t('how.sub')}</small></div>
        <ol className="steps">
          {STEPS.map(([Icon, k], i) => (
            <li key={k} className="card step" data-reveal style={{ ['--i' as string]: i }}>
              <span className="step-n">0{i + 1}</span>
              <span className="icon-bubble"><Icon size={20} /></span>
              <h3>{t('step.' + k)}</h3>
              <p>{t('step.' + k + '.d')}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* PROBLEM */}
      <section className="section">
        <div className="sec-head" data-reveal><h2>{t('problem.title')}</h2></div>
        <div className="card problem" data-reveal>
          <div className="problem-left"><div className="donut-wrap">
            <Donut />
            <ul className="legend">
              <li><i className="dot amber" />{t('problem.processed')} <b>43%</b></li>
              <li><i className="dot coral" />{t('problem.untreated')} <b>57%</b> <small>(~990,000 t)</small></li>
            </ul>
          </div>
          <small className="muted">{t('problem.note')}</small></div>
          <ul className="fixes">
            {[1, 2, 3, 4].map((i) => (
              <li key={i} data-reveal style={{ ['--i' as string]: i }}>
                <span className="prob">{t('prob.' + i)}</span>
                <span className="fix"><Check size={15} />{t('fix.' + i)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <footer className="footer" data-reveal>
        <p className="closing">“{t('footer.closing')}”</p>
        <small>{t('footer.by')}</small>
      </footer>
    </main>
  )
}
