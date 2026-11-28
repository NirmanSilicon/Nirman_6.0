import { useState } from 'react'
import { useApp } from '../state'
import { LEVEL_TITLES } from '../data/gamify'
import { priceAnalysis } from '../services/pricing'
import { fmtDate, mid, range, rupee } from '../format'
import { useCountUp, useInView, useReveal } from '../lib/motion'
import { RulesList, StatusChip, useCounts } from './Home'
import SoldSheet from './SoldSheet'
import { ChartCard, Legend, PointsBySource, PointsLine, S1, S2, ValueColumns } from './Charts'
import { Camera, Check, Chip, Leaf, Rupee, Shield, Trophy, type IconProps } from './Icons'
import type { Scan } from '../types'

function Stat({ Icon, label, value, fmt = (n) => String(Math.round(n)), suffix = '', i }: { Icon: (p: IconProps) => JSX.Element; label: string; value: number; fmt?: (n: number) => string; suffix?: string; i: number }) {
  const [ref, seen] = useInView<HTMLDivElement>(0.3)
  const v = useCountUp(value, 1000, seen)
  return (
    <div className="card stat" ref={ref} data-reveal style={{ ['--i' as string]: i }}>
      <span className="icon-bubble"><Icon size={18} /></span>
      <small>{label}</small>
      <b>{fmt(v)}{suffix}</b>
    </div>
  )
}

export default function Impact({ onScan }: { onScan: (o?: { x: number; y: number }) => void }) {
  const { t, tx, lang, data, market, user, setAuthOpen, points, level, markRecycled } = useApp()
  const [sellFor, setSellFor] = useState<Scan | null>(null)
  const c = useCounts(data.scans)
  const found = data.scans.reduce((s, x) => s + mid(x.valueAtScan), 0)
  const earned = data.scans.reduce((s, x) => s + (x.soldPrice || 0), 0)
  const root = useReveal<HTMLElement>([data.scans.length, data.events.length])

  return (
    <main className="page impactpage" ref={root}>
      <header className="page-head" data-reveal>
        <span className="eyebrow">{t('nav.impact')}</span>
        <h1>{t('impact.title')}</h1>
        <p className="muted">{t('impact.sub')}</p>
      </header>

      {!user && (
        <div className="card banner" data-reveal>
          <span className="icon-bubble"><Shield size={20} /></span>
          <p>{t('impact.guest')}</p>
          <button className="btn btn-primary btn-sm" onClick={() => setAuthOpen('signup')}>{t('auth.signup')}</button>
        </div>
      )}

      <div className="stat-grid">
        <Stat i={0} Icon={Camera} label={t('impact.scanned')} value={c.scanned} />
        <Stat i={1} Icon={Rupee} label={t('impact.found')} value={found} fmt={rupee} />
        <Stat i={2} Icon={Check} label={t('impact.earned')} value={earned} fmt={rupee} />
        <Stat i={3} Icon={Leaf} label={t('impact.recycled')} value={c.recycled} />
        <Stat i={4} Icon={Chip} label={t('impact.chips')} value={c.parts} />
        <Stat i={5} Icon={Trophy} label={t('impact.level')} value={points} fmt={(n) => `${level.level} · ${Math.round(n)}`} suffix={' ' + t('pts')} />
      </div>

      <section className="section">
        <div className="sec-head" data-reveal><h2>{t('chart.section')}</h2></div>
        <div className="chart-stack">
          <ChartCard title={t('chart.pointsTime')} sub={t('chart.pointsTimeSub')}
            table={{ cols: [t('col.when'), t('col.event'), t('col.points'), t('col.total')], rows: (() => { let run = 0; return [...data.events].filter((e) => e.pts > 0).sort((a, b) => +new Date(a.at) - +new Date(b.at)).map((e) => [fmtDate(e.at, lang), t('event.' + e.type), '+' + e.pts, (run += e.pts)]) })() }}>
            <PointsLine events={data.events} />
          </ChartCard>
          <ChartCard title={t('chart.pointsSrc')} sub={t('chart.pointsSrcSub')}>
            <PointsBySource events={data.events} />
          </ChartCard>
          <ChartCard title={t('chart.valueCmp')} sub={t('chart.valueCmpSub')}
            legend={<Legend items={[{ color: S1, label: t('chart.atScan') }, { color: S2, label: t('chart.now') }]} />}
            table={{ cols: [t('col.board'), t('chart.atScan'), t('chart.now')], rows: data.scans.slice(0, 8).map((s) => [tx(s.boardType), range(s.valueAtScan), range(priceAnalysis(s, market).totals.all)]) }}>
            <ValueColumns scans={data.scans} now={(s) => priceAnalysis(s, market).totals.all} />
          </ChartCard>
        </div>
      </section>

      <section className="section">
        <div className="sec-head" data-reveal><h2>{t('impact.boards')}</h2><small>{t('impact.nowNote')}</small></div>
        {data.scans.length === 0 ? (
          <div className="card empty" data-reveal>
            <div className="empty-art" aria-hidden="true"><Chip size={30} /></div>
            <p>{t('recent.empty')}</p>
            <button className="btn btn-primary" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); onScan({ x: r.left + r.width / 2, y: r.top + r.height / 2 }) }}><Camera size={18} /> {t('scan.cta')}</button>
          </div>
        ) : (
          <ul className="board-list">
            {data.scans.map((s, i) => {
              const now = priceAnalysis(s, market).totals.all
              const delta = mid(now) - mid(s.valueAtScan)
              return (
                <li key={s.id} className="card board-item" data-reveal style={{ ['--i' as string]: Math.min(i, 6) }}>
                  <div className="bi-top">
                    {s.thumb ? <img src={s.thumb} alt="" /> : <span className="thumb-ph"><Chip size={18} /></span>}
                    <div className="bi-title"><b>{tx(s.boardType)}</b><small className="muted">{fmtDate(s.at, lang)} · {s.parts.length} {t('parts')}</small></div>
                    <StatusChip status={s.status} />
                  </div>
                  <dl className="bi-vals">
                    <div><dt>{t('col.atScan')}</dt><dd>{range(s.valueAtScan)}</dd></div>
                    <div><dt>{t('col.now')}</dt><dd>{range(now)} <small className={'delta ' + (delta >= 0 ? 'up' : 'down')}>{delta >= 0 ? '▲' : '▼'} {rupee(Math.abs(delta))}</small></dd></div>
                    <div><dt>{t('col.sold')}</dt><dd>{s.soldPrice ? <><b>{rupee(s.soldPrice)}</b>{s.soldAtMarket && <small className="delta up"> {t('col.atMarket')}</small>}</> : '—'}</dd></div>
                  </dl>
                  {(s.status === 'scanned' || s.status === 'recycled') && (
                    <div className="bi-acts">
                      <button className="btn btn-soft btn-sm" onClick={() => setSellFor(s)}>{t('act.sold')}</button>
                      {s.status === 'scanned' && <button className="btn btn-ghost btn-sm" onClick={() => markRecycled(s.id)}>{t('act.recycled')}</button>}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="section grid-2">
        <div className="card" data-reveal>
          <h3>{t('points.how')}</h3>
          <RulesList />
          <small className="muted">{t('points.note')}</small>
        </div>
        <div className="card" data-reveal>
          <h3>{t('levels.title')}</h3><small className="muted">{t('levels.progress')}</small>
          <ol className="levels">
            {LEVEL_TITLES.map((title, i) => {
              const fill = Math.max(0, Math.min(100, points - i * 100))
              return (
                <li key={i} className={i + 1 < level.level || level.done ? 'done' : i + 1 === level.level ? 'now' : ''}>
                  <span className="lv-num">{i + 1}</span>
                  <div className="lv-info"><b>{tx(title)}</b><div className="lv-bar" role="progressbar" aria-valuenow={fill} aria-valuemin={0} aria-valuemax={100}><i style={{ width: fill + '%' }} /></div></div>
                  <small>{i * 100}–{(i + 1) * 100 - 1}</small>
                </li>
              )
            })}
          </ol>
        </div>
      </section>

      <section className="section">
        <div className="sec-head" data-reveal><h2>{t('activity.title')}</h2></div>
        <div className="card" data-reveal>
          {data.events.length === 0 ? <p className="muted">{t('activity.empty')}</p> : (
            <ul className="activity">
              {data.events.filter((e) => e.pts > 0).slice(0, 12).map((e) => (
                <li key={e.id}><b>+{e.pts}</b><span>{t('event.' + e.type)}</span><small className="muted">{fmtDate(e.at, lang)}</small></li>
              ))}
            </ul>
          )}
        </div>
      </section>
      {sellFor && <SoldSheet scan={sellFor} onClose={() => setSellFor(null)} />}
    </main>
  )
}
