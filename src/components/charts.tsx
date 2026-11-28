// Lightweight SVG charts built on d3-scale / d3-shape (Recharts-style API, zero runtime deps beyond d3).
import { useEffect, useRef, useState } from 'react';
import { scaleBand, scaleLinear } from 'd3-scale';
import { area, curveMonotoneX, line, arc, pie } from 'd3-shape';
import { fmt } from '../lib/util';

function useWidth<T extends HTMLElement>(initial = 600) {
  const ref = useRef<T>(null);
  const [w, setW] = useState(initial);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver((e) => setW(Math.max(240, e[0].contentRect.width)));
    ro.observe(el); setW(Math.max(240, el.clientWidth));
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export interface Series { key: string; label: string; color: string; dashed?: boolean }
type Row = Record<string, number | string>;

export function AreaChart({ data, series, xKey, height = 220, unit = '', format = (v: number) => fmt(v) }: { data: Row[]; series: Series[]; xKey: string; height?: number; unit?: string; format?: (v: number) => string }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const m = { t: 12, r: 12, b: 26, l: 48 };
  const iw = w - m.l - m.r, ih = height - m.t - m.b;
  const max = Math.max(1, ...data.flatMap((d) => series.map((s) => Number(d[s.key]) || 0)));
  const x = scaleLinear().domain([0, Math.max(1, data.length - 1)]).range([0, iw]);
  const y = scaleLinear().domain([0, max * 1.1]).nice().range([ih, 0]);
  const ticks = y.ticks(4);
  return (
    <div ref={ref} className="relative w-full select-none">
      <svg width={w} height={height} role="img" aria-label={`Chart of ${series.map((s) => s.label).join(', ')}`}>
        <defs>{series.map((s) => (
          <linearGradient key={s.key} id={`ga-${s.key}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={s.color} stopOpacity=".35" /><stop offset="1" stopColor={s.color} stopOpacity="0" /></linearGradient>
        ))}</defs>
        <g transform={`translate(${m.l},${m.t})`}>
          {ticks.map((t) => (<g key={t}><line x1={0} x2={iw} y1={y(t)} y2={y(t)} stroke="#1c2740" /><text x={-8} y={y(t)} textAnchor="end" dominantBaseline="central" fill="#64748b" fontSize="10">{format(t)}</text></g>))}
          {data.map((d, i) => { const k = Math.ceil(data.length / 8), n = data.length - 1; return (i === n || (i % k === 0 && n - i >= k * 0.8)) && (
            <text key={i} x={x(i)} y={ih + 16} textAnchor="middle" fill="#64748b" fontSize="10">{String(d[xKey])}</text>); })}
          {series.map((s) => {
            const pts = data.map((d, i) => [x(i), y(Number(d[s.key]) || 0)] as [number, number]);
            return (
              <g key={s.key}>
                {!s.dashed && <path d={area<[number, number]>().x((p) => p[0]).y0(ih).y1((p) => p[1]).curve(curveMonotoneX)(pts) ?? ''} fill={`url(#ga-${s.key})`} />}
                <path d={line<[number, number]>().x((p) => p[0]).y((p) => p[1]).curve(curveMonotoneX)(pts) ?? ''} fill="none" stroke={s.color} strokeWidth={2} strokeDasharray={s.dashed ? '5 5' : undefined} />
              </g>
            );
          })}
          {hover != null && <line x1={x(hover)} x2={x(hover)} y1={0} y2={ih} stroke="#3a4867" />}
          {hover != null && series.map((s) => <circle key={s.key} cx={x(hover)} cy={y(Number(data[hover][s.key]) || 0)} r={4} fill={s.color} stroke="#0b1220" strokeWidth={2} />)}
          <rect width={iw} height={ih} fill="transparent"
            onMouseMove={(e) => { const r = (e.currentTarget as SVGRectElement).getBoundingClientRect(); setHover(Math.round(x.invert(e.clientX - r.left))); }}
            onMouseLeave={() => setHover(null)} />
        </g>
      </svg>
      {hover != null && data[hover] && (
        <div className="absolute top-1 pointer-events-none panel !bg-ink-800 px-3 py-2 text-xs shadow-xl" style={{ left: Math.min(w - 170, m.l + x(hover) + 10) }}>
          <div className="text-slate-400 mb-1">{String(data[hover][xKey])}</div>
          {series.map((s) => <div key={s.key} className="flex items-center gap-2"><span className="w-2 h-2 rounded-full" style={{ background: s.color }} /><span className="text-slate-300">{s.label}</span><span className="ml-auto pl-3 text-white tabular">{format(Number(data[hover][s.key]) || 0)}{unit}</span></div>)}
        </div>
      )}
    </div>
  );
}

export function BarChart({ data, series, xKey, height = 220, format = (v: number) => fmt(v), horizontal }: { data: Row[]; series: Series[]; xKey: string; height?: number; format?: (v: number) => string; horizontal?: boolean }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.flatMap((d) => series.map((s) => Number(d[s.key]) || 0)));
  if (horizontal) {
    const m = { t: 4, r: 56, b: 4, l: 118 };
    const rowH = 30, h = data.length * rowH + m.t + m.b, iw = w - m.l - m.r;
    const x = scaleLinear().domain([0, max]).range([0, iw]);
    return (
      <div ref={ref} className="w-full">
        <svg width={w} height={h} role="img" aria-label="Bar chart">
          {data.map((d, i) => (
            <g key={i} transform={`translate(0,${m.t + i * rowH})`}>
              <text x={m.l - 10} y={rowH / 2} textAnchor="end" dominantBaseline="central" fill="#cbd5e1" fontSize="11">{String(d[xKey])}</text>
              {series.map((s, j) => {
                const bh = (rowH - 10) / series.length;
                const v = Number(d[s.key]) || 0;
                return (<g key={s.key}><rect x={m.l} y={5 + j * bh} width={Math.max(2, x(v))} height={bh - 2} rx={3} fill={s.color} opacity={.9} />
                  <text x={m.l + x(v) + 6} y={5 + j * bh + bh / 2} dominantBaseline="central" fill="#94a3b8" fontSize="10">{format(v)}</text></g>);
              })}
            </g>
          ))}
        </svg>
      </div>
    );
  }
  const m = { t: 10, r: 8, b: 26, l: 48 };
  const iw = w - m.l - m.r, ih = height - m.t - m.b;
  const x0 = scaleBand().domain(data.map((_, i) => String(i))).range([0, iw]).padding(0.28);
  const x1 = scaleBand().domain(series.map((s) => s.key)).range([0, x0.bandwidth()]).padding(0.12);
  const y = scaleLinear().domain([0, max * 1.1]).nice().range([ih, 0]);
  return (
    <div ref={ref} className="relative w-full">
      <svg width={w} height={height} role="img" aria-label="Bar chart">
        <g transform={`translate(${m.l},${m.t})`}>
          {y.ticks(4).map((t) => (<g key={t}><line x1={0} x2={iw} y1={y(t)} y2={y(t)} stroke="#1c2740" /><text x={-8} y={y(t)} textAnchor="end" dominantBaseline="central" fill="#64748b" fontSize="10">{format(t)}</text></g>))}
          {data.map((d, i) => (
            <g key={i} transform={`translate(${x0(String(i))},0)`} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={-4} width={x0.bandwidth() + 8} height={ih} fill={hover === i ? '#131c2e' : 'transparent'} />
              {series.map((s) => { const v = Number(d[s.key]) || 0; return <rect key={s.key} x={x1(s.key)} y={y(v)} width={x1.bandwidth()} height={ih - y(v)} rx={3} fill={s.color} />; })}
              <text x={x0.bandwidth() / 2} y={ih + 16} textAnchor="middle" fill="#64748b" fontSize="10">{String(d[xKey])}</text>
            </g>
          ))}
        </g>
      </svg>
      {hover != null && (
        <div className="absolute top-1 pointer-events-none panel !bg-ink-800 px-3 py-2 text-xs shadow-xl" style={{ left: Math.min(w - 170, m.l + (x0(String(hover)) ?? 0) + x0.bandwidth()) }}>
          <div className="text-slate-400 mb-1">{String(data[hover][xKey])}</div>
          {series.map((s) => <div key={s.key} className="flex items-center gap-2"><span className="w-2 h-2 rounded-full" style={{ background: s.color }} /><span className="text-slate-300">{s.label}</span><span className="ml-auto pl-3 text-white tabular">{format(Number(data[hover][s.key]) || 0)}</span></div>)}
        </div>
      )}
    </div>
  );
}

export function Donut({ data, size = 160, center }: { data: { label: string; value: number; color: string }[]; size?: number; center?: { value: string; label: string } }) {
  const arcs = pie<{ value: number }>().value((d) => d.value).sort(null).padAngle(0.02)(data);
  const g = arc<{ startAngle: number; endAngle: number; padAngle: number }>().innerRadius(size / 2 - 22).outerRadius(size / 2 - 4).cornerRadius(3);
  return (
    <div className="flex items-center gap-5 flex-wrap">
      <svg width={size} height={size} role="img" aria-label="Donut chart">
        <g transform={`translate(${size / 2},${size / 2})`}>
          {arcs.map((a, i) => <path key={i} d={g(a) ?? ''} fill={data[i].color} />)}
          {center && <><text textAnchor="middle" y={-2} fill="#fff" fontSize="20" fontWeight="600" fontFamily="Space Grotesk">{center.value}</text><text textAnchor="middle" y={16} fill="#64748b" fontSize="10">{center.label}</text></>}
        </g>
      </svg>
      <ul className="space-y-1.5 text-xs">
        {data.map((d) => <li key={d.label} className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: d.color }} /><span className="text-slate-300">{d.label}</span><span className="text-slate-500 tabular ml-2">{fmt(d.value)}</span></li>)}
      </ul>
    </div>
  );
}

/** Spider chart of match factors (each normalised to its max). */
export function FactorRadar({ factors, size = 230 }: { factors: { label: string; score: number; max: number }[]; size?: number }) {
  const n = factors.length, R = size / 2 - 34, c = size / 2;
  const pt = (i: number, r: number) => { const a = (Math.PI * 2 * i) / n - Math.PI / 2; return [c + Math.cos(a) * r, c + Math.sin(a) * r]; };
  const poly = factors.map((f, i) => pt(i, R * (f.max ? f.score / f.max : 0)).join(',')).join(' ');
  return (
    <svg width="100%" viewBox={`0 0 ${size} ${size}`} style={{ maxWidth: size }} role="img" aria-label="Compatibility factor radar">
      {[0.25, 0.5, 0.75, 1].map((k) => <polygon key={k} points={factors.map((_, i) => pt(i, R * k).join(',')).join(' ')} fill="none" stroke="#1c2740" />)}
      {factors.map((f, i) => { const [x, y] = pt(i, R); const [lx, ly] = pt(i, R + 18); return (<g key={f.label}><line x1={c} y1={c} x2={x} y2={y} stroke="#1c2740" /><text x={lx} y={ly} textAnchor="middle" dominantBaseline="central" fill="#94a3b8" fontSize="9.5">{f.label.split(' ')[0]}</text></g>); })}
      <polygon points={poly} fill="rgba(34,211,238,.18)" stroke="#22d3ee" strokeWidth={1.8} />
      {factors.map((f, i) => { const [x, y] = pt(i, R * (f.max ? f.score / f.max : 0)); return <circle key={i} cx={x} cy={y} r={3} fill="#fbbf24" />; })}
    </svg>
  );
}

/** Simple greedy label placer: tries candidate spots in order, skips any that overlap a placed box. */
export type Box = { x: number; y: number; w: number; h: number };
export const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Heat Opportunity Radar: supplier at centre, candidates by bearing & distance, coloured by score. */
export function OpportunityRadar({ points, maxKm = 25, onSelect, selected, centerLabel }: {
  points: { id: string; bearing: number; km: number; score: number; label: string; rejected: boolean }[];
  maxKm?: number; onSelect?: (id: string) => void; selected?: string | null; centerLabel: string;
}) {
  const S = 360, c = S / 2, R = c - 34;
  const k = (km: number) => (Math.min(km, maxKm * 1.1) / maxKm) * R;
  const FS = 10, CW = 5.6; // font size, approx. char width
  // place labels: best candidates first so they win the good spots
  const placed: Box[] = [{ x: c - 40, y: c + 10, w: 80, h: 14 }, { x: c - 10, y: c - 10, w: 20, h: 20 }]; // centre label + dot
  const pins = [...points].sort((p, q) => Number(p.rejected) - Number(q.rejected) || q.score - p.score).map((p) => {
    const a = ((p.bearing - 90) * Math.PI) / 180;
    const x = c + Math.cos(a) * k(p.km), y = c + Math.sin(a) * k(p.km);
    placed.push({ x: x - 8, y: y - 8, w: 16, h: 16 });
    return { ...p, x, y };
  });
  const labels = pins.map((p) => {
    const text = `${p.label.split(' ')[0]}${p.rejected ? '' : ` · ${p.score}`}`;
    const w = text.length * CW + 6, h = FS + 4;
    const cands: [number, number][] = [[p.x - w / 2, p.y - 12 - h], [p.x - w / 2, p.y + 11], [p.x + 11, p.y - h / 2], [p.x - 11 - w, p.y - h / 2],
      [p.x + 8, p.y - 8 - h], [p.x + 8, p.y + 8], [p.x - 8 - w, p.y - 8 - h], [p.x - 8 - w, p.y + 8], [p.x - w / 2, p.y - 26 - h], [p.x - w / 2, p.y + 25]];
    for (const [bx, by] of cands) {
      const box = { x: Math.max(2, Math.min(S - w - 2, bx)), y: Math.max(2, Math.min(S - h - 2, by)), w, h };
      if (!placed.some((q) => overlaps(q, box))) { placed.push(box); return { id: p.id, text, box }; }
    }
    return { id: p.id, text, box: null }; // no room: shown on hover/focus via <title>
  });
  const lab = new Map(labels.map((l) => [l.id, l]));
  return (
    <svg viewBox={`0 0 ${S} ${S}`} className="w-full max-w-[380px] mx-auto select-none" role="group" aria-label={`Heat opportunity radar centred on ${centerLabel}: ${points.length} candidates`}>
      <defs>
        <radialGradient id="rg-bg"><stop offset="0" stopColor="#f59e0b" stopOpacity=".16" /><stop offset="1" stopColor="#0b1220" stopOpacity="0" /></radialGradient>
        <linearGradient id="rg-sweep" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#22d3ee" stopOpacity="0" /><stop offset="1" stopColor="#22d3ee" stopOpacity=".28" /></linearGradient>
      </defs>
      <circle cx={c} cy={c} r={R} fill="url(#rg-bg)" stroke="#24324f" />
      {[5, 10, 15, 20].map((r) => <circle key={r} cx={c} cy={c} r={k(r)} fill="none" stroke="#1c2740" strokeDasharray="2 4" />)}
      <line x1={c - R} y1={c} x2={c + R} y2={c} stroke="#1c2740" /><line x1={c} y1={c - R} x2={c} y2={c + R} stroke="#1c2740" />
      {/* rotate about the radar centre (not the wedge's own box) */}
      <g className="radar-sweep" style={{ transformOrigin: `${c}px ${c}px`, transformBox: 'view-box' }} pointerEvents="none">
        <path d={`M${c},${c} L${c + R},${c} A${R},${R} 0 0 0 ${c + R * Math.cos(-0.55)},${c + R * Math.sin(-0.55)} Z`} fill="url(#rg-sweep)" />
      </g>
      {[5, 10, 15, 20, 25].map((r) => <text key={r} x={c + 4} y={c + k(r) - 3} fill="#64748b" fontSize="9" pointerEvents="none">{r} km</text>)}
      {[['N', c, c - R - 8], ['E', c + R + 10, c + 3], ['S', c, c + R + 16], ['W', c - R - 10, c + 3]].map(([t, x, y]) => <text key={t as string} x={x as number} y={y as number} textAnchor="middle" fill="#64748b" fontSize="10" fontWeight={600}>{t}</text>)}
      {pins.map((p) => {
        const col = p.rejected ? '#64748b' : p.score >= 75 ? '#22d3ee' : p.score >= 55 ? '#fbbf24' : '#f97316';
        const sel = selected === p.id, l = lab.get(p.id)!;
        const name = `${p.label}, ${p.km.toFixed(1)} km, ${p.rejected ? 'rejected' : `score ${p.score}`}`;
        return (
          <g key={p.id} className="map-pin cursor-pointer" role="button" tabIndex={0} aria-label={name} aria-pressed={sel}
            onClick={() => onSelect?.(p.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect?.(p.id); } }}>
            <title>{name}</title>
            <circle cx={p.x} cy={p.y} r={14} fill="transparent" />
            <circle className="focus-ring" cx={p.x} cy={p.y} r={11} fill="none" stroke="#fbbf24" strokeWidth={2} />
            {!p.rejected && <circle cx={p.x} cy={p.y} r={7} fill={col} opacity={.35} className="pulse-ring" />}
            <circle cx={p.x} cy={p.y} r={sel ? 7 : 5.5} fill={col} stroke={sel ? '#fff' : '#0b1220'} strokeWidth={2} />
            {l.box && <text x={l.box.x + l.box.w / 2} y={l.box.y + FS} textAnchor="middle" fill={p.rejected ? '#94a3b8' : sel ? '#fff' : '#e2e8f0'} fontSize={FS} fontWeight={sel ? 700 : 500} paintOrder="stroke" stroke="#0b1220" strokeWidth={3}>{l.text}</text>}
          </g>
        );
      })}
      <circle cx={c} cy={c} r={7} fill="#f97316" stroke="#fde68a" strokeWidth={2} />
      <text x={c} y={c + 21} textAnchor="middle" fill="#fdba74" fontSize="10" fontWeight="600" paintOrder="stroke" stroke="#0b1220" strokeWidth={3}>{centerLabel}</text>
    </svg>
  );
}
