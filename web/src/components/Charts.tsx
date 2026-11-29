import { useRef, useState, type ReactNode } from 'react'
import { useApp } from '../state'
import { RULES } from '../data/gamify'
import { fmtDate, mid, range, rupee } from '../format'
import { useInView } from '../lib/motion'
import type { PointEvent, Range, Scan } from '../types'

// Chart colours – checked on the warm dark surface (distinct hue + lightness, contrast ≥ 3:1)
export const S1 = '#4ADE80'
export const S2 = '#7A857F'
const GRID = 'rgba(255,255,255,0.08)'
const AXIS = 'rgba(255,255,255,0.26)'

function niceScale(max: number) {
  const steps = [10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000]
  const step = steps.find((s) => max / s <= 5) || 20000
  return { max: Math.max(step, Math.ceil(max / step) * step), step }
}
const hbar = (x: number, y: number, w: number, h: number, r = 4) => { r = Math.min(r, w / 2, h / 2); return `M${x} ${y}h${Math.max(0, w - r)}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-Math.max(0, w - r)}z` }
const vbar = (x: number, y: number, w: number, h: number, r = 4) => { r = Math.min(r, h, w / 2); return `M${x} ${y + h}V${y + r}a${r} ${r} 0 0 1 ${r} ${-r}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}V${y + h}z` }
const cut = (s: string, n = 18) => (s.length > n ? s.slice(0, n - 1) + '…' : s)
const ticksOf = (max: number, step: number) => { const a: number[] = []; for (let v = 0; v <= max; v += step) a.push(v); return a }

function useTip() {
  const ref = useRef<HTMLDivElement>(null)
  const [tip, set] = useState<{ x: number; y: number; node: ReactNode } | null>(null)
  const show = (e: React.PointerEvent, node: ReactNode) => {
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    set({ x: Math.min(Math.max(e.clientX - r.left, 70), r.width - 70), y: e.clientY - r.top, node })
  }
  const hide = () => set(null)
  const el = tip && <div className="tip" style={{ left: tip.x, top: tip.y }}>{tip.node}</div>
  return { ref, show, hide, el }
}

export function Legend({ items }: { items: { color: string; label: string }[] }) {
  return <ul className="chart-legend">{items.map((i) => <li key={i.label}><i style={{ background: i.color }} />{i.label}</li>)}</ul>
}

export function ChartCard({ title, sub, legend, table, children }: { title: string; sub?: string; legend?: ReactNode; table?: { cols: string[]; rows: (string | number)[][] }; children: ReactNode }) {
  const { t } = useApp()
  const [asTable, setAsTable] = useState(false)
  return (
    <section className="card chart-card" data-reveal>
      <div className="chart-head">
        <div><h3>{title}</h3>{sub && <small className="muted">{sub}</small>}</div>
        {table && (
          <div className="seg mini" data-on={asTable ? 'b' : 'a'}>
            <i className="seg-pill" />
            <button className={!asTable ? 'on' : ''} onClick={() => setAsTable(false)}>{t('chart.chart')}</button>
            <button className={asTable ? 'on' : ''} onClick={() => setAsTable(true)}>{t('chart.table')}</button>
          </div>
        )}
      </div>
      {legend}
      <div className="chart-body" key={asTable ? 't' : 'c'}>
        {asTable && table ? (
          <div className="table-scroll">
            <table className="chart-table">
              <thead><tr>{table.cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
              <tbody>{table.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
            </table>
          </div>
        ) : children}
      </div>
    </section>
  )
}

interface HRow { label: string; max: number; min?: number; text: string }

/** Horizontal bars. With `min` the bar shows a low (solid) → high (light) range. */
export function HBars({ rows, fmt = rupee, aria }: { rows: HRow[]; fmt?: (n: number) => string; aria: string }) {
  const { ref, show, hide, el } = useTip()
  const [vref, seen] = useInView<SVGSVGElement>(0.2)
  const W = 360, labelW = 112, valueW = 92, rowH = 34, top = 4, axisH = 22
  const plotW = W - labelW - valueW
  const { max, step } = niceScale(Math.max(...rows.map((r) => r.max), 1))
  const H = top + rows.length * rowH + axisH
  const x = (v: number) => labelW + (v / max) * plotW
  return (
    <div className="chart-wrap" ref={ref}>
      <svg ref={vref} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={aria} className={seen ? 'seen' : ''}>
        {ticksOf(max, step).map((v) => (
          <g key={v}><line x1={x(v)} x2={x(v)} y1={top} y2={H - axisH} stroke={GRID} /><text x={x(v)} y={H - 6} textAnchor="middle" className="ch-m">{fmt(v)}</text></g>
        ))}
        {rows.map((r, i) => {
          const y = top + i * rowH + (rowH - 14) / 2
          return (
            <g key={r.label + i} onPointerMove={(e) => show(e, <><b>{r.text}</b><span>{r.label}</span></>)} onPointerLeave={hide} style={{ ['--d' as string]: i * 70 + 'ms' }}>
              <rect x="0" y={top + i * rowH} width={W} height={rowH} fill="transparent" />
              <text x="0" y={y + 11} className="ch-t">{cut(r.label)}</text>
              {r.min != null && <path className="grow-x" d={hbar(labelW, y, Math.max(2, x(r.max) - labelW), 14)} fill={S1} opacity="0.32" />}
              <path className="grow-x" d={hbar(labelW, y, Math.max(2, x(r.min ?? r.max) - labelW), 14)} fill={S1} />
              <text x={x(r.max) + 6} y={y + 11} className="ch-t ch-v">{r.text}</text>
            </g>
          )
        })}
        <line x1={labelW} x2={labelW} y1={top} y2={H - axisH} stroke={AXIS} />
      </svg>
      {el}
    </div>
  )
}

/** One whole split into two parts. */
export function SplitBar({ a, b }: { a: { label: string; value: number }; b: { label: string; value: number } }) {
  const total = a.value + b.value || 1
  const pa = Math.round((a.value / total) * 100)
  return (
    <div className="split-bar">
      <div className="split-track" role="img" aria-label={`${a.label} ${pa}%, ${b.label} ${100 - pa}%`}>
        <span style={{ flexGrow: a.value, background: S1 }} />
        <span style={{ flexGrow: b.value, background: S2 }} />
      </div>
      <ul className="chart-legend">
        <li><i style={{ background: S1 }} />{a.label} <b>{pa}%</b></li>
        <li><i style={{ background: S2 }} />{b.label} <b>{100 - pa}%</b></li>
      </ul>
    </div>
  )
}

/** Cumulative points over time (single series, crosshair + tooltip). */
export function PointsLine({ events }: { events: PointEvent[] }) {
  const { t, lang } = useApp()
  const { ref, show, hide, el } = useTip()
  const [vref, seen] = useInView<SVGSVGElement>(0.2)
  const [hover, setHover] = useState<number | null>(null)
  const evs = [...events].filter((e) => e.pts > 0).sort((a, b) => +new Date(a.at) - +new Date(b.at))
  if (!evs.length) return <p className="muted pad">{t('chart.noData')}</p>
  let run = 0
  const pts = [{ total: 0, label: t('chart.start'), at: evs[0].at }, ...evs.map((e) => ({ total: (run += e.pts), label: `+${e.pts} · ${t('event.' + e.type)}`, at: e.at }))]
  const W = 360, H = 190, l = 34, r = 54, tp = 12, b = 20
  const iw = W - l - r, ih = H - tp - b
  const { max, step } = niceScale(Math.max(...pts.map((p) => p.total), 100))
  const X = (i: number) => l + (i * iw) / (pts.length - 1)
  const Y = (v: number) => tp + ih * (1 - v / max)
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(p.total)}`).join('')
  const area = `${line}L${X(pts.length - 1)} ${Y(0)}L${X(0)} ${Y(0)}Z`
  const last = pts[pts.length - 1]
  const move = (e: React.PointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.ownerSVGElement!.getBoundingClientRect()
    const px = ((e.clientX - box.left) / box.width) * W
    const i = Math.max(0, Math.min(pts.length - 1, Math.round(((px - l) / iw) * (pts.length - 1))))
    setHover(i)
    show(e, <><b>{pts[i].total} {t('pts')}</b><span>{pts[i].label}</span><span>{fmtDate(pts[i].at, lang)}</span></>)
  }
  return (
    <div className="chart-wrap" ref={ref}>
      <svg ref={vref} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${t('chart.pointsTime')}: ${last.total} ${t('pts')}`} className={seen ? 'seen' : ''}>
        <defs><linearGradient id="plg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={S1} stopOpacity=".35" /><stop offset="1" stopColor={S1} stopOpacity="0" /></linearGradient></defs>
        {ticksOf(max, step).map((v) => (<g key={v}><line x1={l} x2={W - r} y1={Y(v)} y2={Y(v)} stroke={GRID} /><text x={l - 6} y={Y(v) + 4} textAnchor="end" className="ch-m">{v}</text></g>))}
        <path d={area} fill="url(#plg)" className="fade-in" />
        <path d={line} fill="none" stroke={S1} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" pathLength={1} className="draw" />
        {hover != null && <line x1={X(hover)} x2={X(hover)} y1={tp} y2={H - b} stroke="rgba(255,255,255,.35)" />}
        {hover != null && <circle cx={X(hover)} cy={Y(pts[hover].total)} r="5" fill={S1} stroke="#121315" strokeWidth="2" />}
        <circle cx={X(pts.length - 1)} cy={Y(last.total)} r="5" fill={S1} stroke="#121315" strokeWidth="2" className="pop" />
        <text x={X(pts.length - 1) + 9} y={Y(last.total) + 4} className="ch-t ch-v">{last.total}</text>
        <rect x={l} y={tp} width={iw} height={ih} fill="transparent" onPointerMove={move} onPointerLeave={() => { hide(); setHover(null) }} />
      </svg>
      {el}
    </div>
  )
}

/** Points earned per action type. */
export function PointsBySource({ events }: { events: PointEvent[] }) {
  const { t } = useApp()
  const sums: Record<string, number> = {}
  events.forEach((e) => { if (e.pts > 0) sums[e.type] = (sums[e.type] || 0) + e.pts })
  const rows = RULES.filter((r) => sums[r.key]).map((r) => ({ label: t('event.' + r.key), max: sums[r.key], text: `${sums[r.key]} ${t('pts')}` }))
  if (!rows.length) return <p className="muted pad">{t('chart.noData')}</p>
  return <HBars rows={rows} fmt={(v) => String(v)} aria={t('chart.pointsSrc')} />
}

/** Grouped columns: each board's value at scan vs now. */
export function ValueColumns({ scans, now }: { scans: Scan[]; now: (s: Scan) => Range }) {
  const { t } = useApp()
  const { ref, show, hide, el } = useTip()
  const [vref, seen] = useInView<SVGSVGElement>(0.2)
  const list = scans.slice(0, 8).reverse()
  if (!list.length) return <p className="muted pad">{t('chart.noData')}</p>
  const W = 360, H = 200, l = 50, r = 6, tp = 10, b = 24
  const iw = W - l - r, ih = H - tp - b
  const vals = list.map((s) => ({ s, a: mid(s.valueAtScan), n: mid(now(s)) }))
  const { max, step } = niceScale(Math.max(...vals.flatMap((v) => [v.a, v.n]), 10))
  const Y = (v: number) => tp + ih * (1 - v / max)
  const band = iw / list.length, cw = Math.min(18, band / 3)
  return (
    <div className="chart-wrap" ref={ref}>
      <svg ref={vref} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t('chart.valueCmp')} className={seen ? 'seen' : ''}>
        {ticksOf(max, step).map((v) => (<g key={v}><line x1={l} x2={W - r} y1={Y(v)} y2={Y(v)} stroke={GRID} /><text x={l - 6} y={Y(v) + 4} textAnchor="end" className="ch-m">{rupee(v)}</text></g>))}
        {vals.map((v, i) => {
          const cx = l + band * i + band / 2
          const d = new Date(v.s.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
          return (
            <g key={v.s.id} style={{ ['--d' as string]: i * 70 + 'ms' }} onPointerMove={(e) => show(e, <><span>{d}</span><b>{t('chart.atScan')}: {range(v.s.valueAtScan)}</b><b>{t('chart.now')}: {range(now(v.s))}</b></>)} onPointerLeave={hide}>
              <rect x={l + band * i} y={tp} width={band} height={ih} fill="transparent" />
              <path className="grow-y" d={vbar(cx - cw - 1, Y(v.a), cw, Math.max(2, Y(0) - Y(v.a)))} fill={S1} />
              <path className="grow-y" d={vbar(cx + 1, Y(v.n), cw, Math.max(2, Y(0) - Y(v.n)))} fill={S2} />
              <text x={cx} y={H - 7} textAnchor="middle" className="ch-m">{d}</text>
            </g>
          )
        })}
        <line x1={l} x2={W - r} y1={Y(0)} y2={Y(0)} stroke={AXIS} />
      </svg>
      {el}
    </div>
  )
}
