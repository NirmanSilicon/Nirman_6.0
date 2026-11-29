// Schematic industrial network map of the FICTIONAL demo region.
// Coordinates are km on a local grid. When a real map provider is configured this component's
// projection (km → screen) is the only part that needs replacing with a Leaflet/MapLibre layer.
import { useMemo, useRef, useState, type PointerEvent, type ReactNode, type WheelEvent } from 'react';
import { LuZoomIn, LuZoomOut, LuLocateFixed } from 'react-icons/lu';
import type { Cluster, Facility, HeatDemand, HeatSource, Hotspot } from '../types';
import type { MatchResult } from '../lib/matching';
import { REGION_NOTE } from '../data/seed';
import { overlaps, type Box } from './charts';

export type MapSel = { kind: 'facility' | 'hotspot' | 'cluster'; id: string } | null;
export interface Layers { suppliers: boolean; consumers: boolean; matches: boolean; clusters: boolean; hotspots: boolean; unverified: boolean }
export const ALL_LAYERS: Layers = { suppliers: true, consumers: true, matches: true, clusters: true, hotspots: true, unverified: true };

const W = 60, H = 40, S = 10; // km extents, px per km
const P = (x: number, y: number) => [x * S, (H - y) * S] as const;

export function facilityRole(f: Facility, sources: HeatSource[], demands: HeatDemand[]) {
  const s = sources.some((x) => x.facilityId === f.id), d = demands.some((x) => x.facilityId === f.id);
  return s && d ? 'both' : s ? 'supplier' : d ? 'consumer' : 'none';
}

export function NetworkMap({ facilities, sources, demands, hotspots, clusters, matches, layers = ALL_LAYERS, selected, onSelect, height = 460, onPick, pickPoint, focus, compact, routes, focusSpanKm = 36 }: {
  facilities: Facility[]; sources: HeatSource[]; demands: HeatDemand[]; hotspots: Hotspot[]; clusters: Cluster[];
  matches: MatchResult[]; layers?: Layers; selected?: MapSel; onSelect?: (s: MapSel) => void; height?: number;
  onPick?: (x: number, y: number) => void; pickPoint?: { x: number; y: number } | null; focus?: { x: number; y: number } | null; compact?: boolean;
  focusSpanKm?: number;
  routes?: { id: string; points: { x: number; y: number }[]; color: string; selected?: boolean; label?: string }[];
}) {
  const fw = focusSpanKm * S, fh = (fw * H) / W;
  const initial = focus ? { x: focus.x * S - fw / 2, y: (H - focus.y) * S - fh / 2, w: fw, h: fh } : { x: 0, y: 0, w: W * S, h: H * S };
  const [vb, setVb] = useState(initial);
  const drag = useRef<{ x: number; y: number; vx: number; vy: number; moved: boolean } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const k = vb.w / (W * S); // zoom factor (1 = full view)

  const zoom = (f: number, cx = vb.x + vb.w / 2, cy = vb.y + vb.h / 2) => setVb((v) => {
    const w = Math.min(W * S * 1.2, Math.max(90, v.w * f)), h = (w * H) / W;
    return { x: cx - ((cx - v.x) * w) / v.w, y: cy - ((cy - v.y) * h) / v.h, w, h };
  });
  const toSvg = (cx: number, cy: number) => {
    const r = svgRef.current!.getBoundingClientRect();
    const scale = Math.max(vb.w / r.width, vb.h / r.height);
    const ox = (r.width * scale - vb.w) / 2, oy = (r.height * scale - vb.h) / 2;
    return { x: vb.x - ox + (cx - r.left) * scale, y: vb.y - oy + (cy - r.top) * scale, scale };
  };
  const onWheel = (e: WheelEvent) => { if (compact) return; const p = toSvg(e.clientX, e.clientY); zoom(e.deltaY > 0 ? 1.15 : 0.87, p.x, p.y); };
  const onDown = (e: PointerEvent) => { drag.current = { x: e.clientX, y: e.clientY, vx: vb.x, vy: vb.y, moved: false }; };
  const onMove = (e: PointerEvent) => {
    const d = drag.current; if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
    if (!d.moved) return;
    const { scale } = toSvg(e.clientX, e.clientY);
    setVb((v) => ({ ...v, x: d.vx - dx * scale, y: d.vy - dy * scale }));
  };
  const onUp = (e: PointerEvent) => {
    const d = drag.current; drag.current = null;
    if (d && !d.moved && onPick && (e.target as Element).getAttribute('data-bg')) {
      const p = toSvg(e.clientX, e.clientY);
      onPick(Math.round((p.x / S) * 10) / 10, Math.round((H - p.y / S) * 10) / 10);
    } else if (d && !d.moved && (e.target as Element).getAttribute('data-bg')) onSelect?.(null);
  };

  const shownMatches = useMemo(() => {
    // one line per supplier–consumer pair: keep the best-scoring non-rejected stream
    const best = new Map<string, MatchResult>();
    for (const m of matches) {
      if (m.verdict === 'rejected' || m.verdict === 'incomplete') continue;
      const key = m.supplier.id + '|' + m.consumer.id;
      if (!best.has(key) || best.get(key)!.score < m.score) best.set(key, m);
    }
    return [...best.values()];
  }, [matches]);

  const r = (px: number) => px * k; // keep marker size constant on screen
  const isSel = (kind: string, id: string) => selected?.kind === kind && selected.id === id;

  // ---- label layout: pins first, then facility names, cluster names, match scores, towns. Skip what doesn't fit.
  const visibleFac = facilities.filter((f) => {
    const role = facilityRole(f, sources, demands);
    if (f.verification === 'unverified' && !layers.unverified) return false;
    if (role === 'supplier' && !layers.suppliers) return false;
    if (role === 'consumer' && !layers.consumers) return false;
    if (role === 'both' && !layers.suppliers && !layers.consumers) return false;
    return true;
  });
  const placed: Box[] = [];
  const pinBox = (x: number, y: number, rad: number) => placed.push({ x: x - r(rad), y: y - r(rad), w: r(rad * 2), h: r(rad * 2) });
  visibleFac.forEach((f) => { const [x, y] = P(f.x, f.y); pinBox(x, y, 10); });
  if (layers.hotspots) hotspots.forEach((h) => { const [x, y] = P(h.x, h.y); pinBox(x, y, 6); });
  const tw = (t: string, fs: number) => t.length * fs * 0.56 + r(4);
  const tryPlace = (cands: [number, number][], w: number, h: number, force = false) => {
    for (const [x, y] of cands) { const b = { x, y, w, h }; if (!placed.some((q) => overlaps(q, b))) { placed.push(b); return b; } }
    if (force) { const b = { x: cands[0][0], y: cands[0][1], w, h }; placed.push(b); return b; }
    return null;
  };
  const facLabel = new Map<string, Box>();
  if (!compact) {
    const order = [...visibleFac].sort((a, b) => Number(isSel('facility', b.id)) - Number(isSel('facility', a.id)));
    for (const f of order) {
      const [x, y] = P(f.x, f.y), fs = r(10), w = tw(f.name, fs), h = r(13);
      const b = tryPlace([[x - w / 2, y + r(11)], [x - w / 2, y - r(11) - h], [x + r(12), y - h / 2], [x - r(12) - w, y - h / 2], [x + r(8), y + r(8)], [x - r(8) - w, y - r(8) - h]], w, h, true);
      facLabel.set(f.id, b!);
    }
  }
  const clusterLabel = new Map<string, Box | null>();
  if (!compact && layers.clusters) for (const c of clusters) {
    const [x, y] = P(c.x, c.y), fs = r(9.5), w = tw(c.name, fs), h = r(12);
    clusterLabel.set(c.id, tryPlace([[x - w / 2, y - c.r * S - r(4) - h], [x - w / 2, y + c.r * S + r(3)]], w, h));
  }
  const scoreLabel = new Map<string, Box | null>();
  if (!compact && layers.matches) for (const m of [...shownMatches].sort((a, b) => b.score - a.score)) {
    const [x1, y1] = P(m.supplier.x, m.supplier.y), [x2, y2] = P(m.consumer.x, m.consumer.y);
    const mx = (x1 + x2) / 2 + (y2 - y1) * 0.12, my = (y1 + y2) / 2 - (x2 - x1) * 0.12;
    const w = r(20), h = r(13);
    scoreLabel.set(m.supplier.id + m.consumer.id, tryPlace([[mx - w / 2, my - h / 2], [mx - w / 2, my - h * 1.3], [mx - w / 2, my + h * 0.3]], w, h));
  }
  const TOWNS: [string, number, number][] = [['Varuna Junction', 205, 214], ['North Gate', 105, 70], ['Riverside', 430, 136], ['Old Port', 150, 268], ['South Varuna', 360, 320]];
  const townShown = compact ? [] : TOWNS.filter(([t, x, y]) => !!tryPlace([[x, y - r(10)]], tw(t, r(10)), r(12)));
  const pinKeys = (fn: () => void) => ({ tabIndex: 0, role: 'button' as const, onKeyDown: (e: { key: string; preventDefault: () => void }) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } } });

  return (
    <div className="relative rounded-xl overflow-hidden border border-ink-600/60 bg-[#0a1120]" style={{ height }}>
      <svg ref={svgRef} viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} className={`w-full h-full touch-none ${onPick ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
        onWheel={onWheel} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={() => (drag.current = null)} role="group" aria-label="Schematic industrial network map of a fictional demo region. Tab to a marker and press Enter to select it.">
        <defs>
          <linearGradient id="nm-flow" x1="0" x2="1"><stop offset="0" stopColor="#f97316" /><stop offset="1" stopColor="#22d3ee" /></linearGradient>
          <pattern id="nm-grid" width={50} height={50} patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#14203a" strokeWidth={1} /></pattern>
          <radialGradient id="nm-hot"><stop offset="0" stopColor="#ef4444" stopOpacity=".55" /><stop offset=".6" stopColor="#f97316" stopOpacity=".18" /><stop offset="1" stopColor="#f97316" stopOpacity="0" /></radialGradient>
        </defs>
        <rect data-bg="1" x={-200} y={-200} width={W * S + 400} height={H * S + 400} fill="#0a1120" />
        <rect data-bg="1" x={0} y={0} width={W * S} height={H * S} fill="url(#nm-grid)" />
        {/* fictional terrain */}
        <path d="M-20 300 C 80 280, 140 330, 230 300 S 380 230, 470 250 S 580 300, 640 270" fill="none" stroke="#0e2a3d" strokeWidth={16} strokeLinecap="round" pointerEvents="none" />
        <path d="M-20 300 C 80 280, 140 330, 230 300 S 380 230, 470 250 S 580 300, 640 270" fill="none" stroke="#123b55" strokeWidth={5} strokeLinecap="round" pointerEvents="none" />
        <path d="M0 160 L 200 200 L 400 120 L 600 140" fill="none" stroke="#1d2a44" strokeWidth={4} pointerEvents="none" />
        <path d="M0 160 L 200 200 L 400 120 L 600 140" fill="none" stroke="#2a3a5c" strokeWidth={1} strokeDasharray="8 6" pointerEvents="none" />
        <path d="M120 400 L 260 180 L 330 0" fill="none" stroke="#1a2640" strokeWidth={2} strokeDasharray="2 3" pointerEvents="none" />
        {townShown.map(([t, x, y]) => (
          <text key={t} x={x} y={y} fill="#3b4a63" fontSize={r(10)} fontStyle="italic" pointerEvents="none">{t}</text>
        ))}

        {layers.clusters && clusters.map((c) => {
          const [x, y] = P(c.x, c.y); const sel = isSel('cluster', c.id);
          const unv = c.verification === 'unverified';
          return (
            <g key={c.id} onClick={(e) => { e.stopPropagation(); onSelect?.({ kind: 'cluster', id: c.id }); }} className="map-pin cursor-pointer" aria-label={`Cluster: ${c.name}`} {...pinKeys(() => onSelect?.({ kind: 'cluster', id: c.id }))}>
              <title>{c.name}</title>
              <circle cx={x} cy={y} r={c.r * S} fill={unv ? 'rgba(148,163,184,.05)' : 'rgba(245,158,11,.05)'} stroke={sel ? '#fde68a' : unv ? '#475569' : '#7c5a1e'} strokeWidth={r(sel ? 2 : 1)} strokeDasharray={`${r(6)} ${r(5)}`} />
              <circle className="focus-ring" cx={x} cy={y} r={c.r * S + r(3)} fill="none" stroke="#fbbf24" strokeWidth={r(2)} />
              {(() => { const b = clusterLabel.get(c.id); return b && <text x={b.x + b.w / 2} y={b.y + b.h * 0.8} textAnchor="middle" fill={unv ? '#7b8ba3' : '#c8973a'} fontSize={r(9.5)} fontWeight={600} paintOrder="stroke" stroke="#0a1120" strokeWidth={r(3)}>{c.name}</text>; })()}
            </g>
          );
        })}

        {layers.matches && shownMatches.map((m) => {
          const [x1, y1] = P(m.supplier.x, m.supplier.y), [x2, y2] = P(m.consumer.x, m.consumer.y);
          const strong = m.verdict === 'strong';
          const mx = (x1 + x2) / 2 + (y2 - y1) * 0.12, my = (y1 + y2) / 2 - (x2 - x1) * 0.12;
          const d = `M${x1},${y1} Q${mx},${my} ${x2},${y2}`;
          return (
            <g key={m.supplier.id + m.consumer.id} pointerEvents="none">
              <path d={d} fill="none" stroke={strong ? 'url(#nm-flow)' : '#7c5a1e'} strokeOpacity={strong ? .35 : .5} strokeWidth={r(strong ? 5 : 2)} />
              <path d={d} fill="none" stroke={strong ? '#fde68a' : '#f59e0b'} strokeOpacity={strong ? .9 : .5} strokeWidth={r(1.6)} className="flow-line" style={{ strokeDasharray: `${r(6)} ${r(14)}` }} />
              {(() => { const b = scoreLabel.get(m.supplier.id + m.consumer.id); return b && <g>
                <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={r(4)} fill="#0a1120" fillOpacity={.85} stroke={strong ? '#155e75' : '#78350f'} strokeWidth={r(0.8)} />
                <text x={b.x + b.w / 2} y={b.y + b.h * 0.76} textAnchor="middle" fill={strong ? '#a5f3fc' : '#fcd34d'} fontSize={r(9)} fontWeight={700}>{m.score}</text></g>; })()}
            </g>
          );
        })}

        {routes?.map((rt) => {
          const pts = rt.points.map((p) => P(p.x, p.y).join(',')).join(' ');
          // label at the half-way point along the path, nudged off the line
          const segs = rt.points.slice(1).map((q, i) => Math.hypot(q.x - rt.points[i].x, q.y - rt.points[i].y));
          let half = segs.reduce((a, b) => a + b, 0) / 2, li = 0;
          while (li < segs.length - 1 && half > segs[li]) { half -= segs[li]; li++; }
          const a0 = rt.points[li], a1 = rt.points[li + 1] ?? a0, k0 = segs[li] ? half / segs[li] : 0;
          const [mx, my] = P(a0.x + (a1.x - a0.x) * k0 + 0.6, a0.y + (a1.y - a0.y) * k0 - 0.6);
          return (
            <g key={rt.id} pointerEvents="none" opacity={rt.selected ? 1 : 0.45}>
              <polyline points={pts} fill="none" stroke={rt.color} strokeOpacity={0.25} strokeWidth={r(rt.selected ? 9 : 5)} strokeLinejoin="round" />
              <polyline points={pts} fill="none" stroke={rt.color} strokeWidth={r(rt.selected ? 2.4 : 1.5)} strokeLinejoin="round" strokeDasharray={rt.selected ? undefined : `${r(5)} ${r(4)}`} />
              {rt.label && <text x={mx} y={my - r(6)} fill={rt.color} fontSize={r(9.5)} fontWeight={600} textAnchor="middle" paintOrder="stroke" stroke="#0a1120" strokeWidth={r(3)}>{rt.label}</text>}
            </g>
          );
        })}

        {layers.hotspots && hotspots.map((h) => {
          const [x, y] = P(h.x, h.y); const sel = isSel('hotspot', h.id); const dis = h.status === 'dismissed';
          return (
            <g key={h.id} onClick={(e) => { e.stopPropagation(); onSelect?.({ kind: 'hotspot', id: h.id }); }} className="map-pin cursor-pointer" aria-label={`Hotspot (simulated): ${h.name}`} {...pinKeys(() => onSelect?.({ kind: 'hotspot', id: h.id }))}>
              <title>{h.name}</title>
              <circle cx={x} cy={y} r={r(12)} fill="transparent" />
              <circle className="focus-ring" cx={x} cy={y} r={r(11)} fill="none" stroke="#fbbf24" strokeWidth={r(2)} />
              {!dis && <circle cx={x} cy={y} r={r(9 + h.anomalyK * 1.6)} fill="url(#nm-hot)" />}
              {!dis && <circle cx={x} cy={y} r={r(6)} fill="none" stroke="#ef4444" strokeWidth={r(1.5)} className="pulse-ring" />}
              <rect x={x - r(4.5)} y={y - r(4.5)} width={r(9)} height={r(9)} transform={`rotate(45 ${x} ${y})`} fill={dis ? '#334155' : h.status === 'matched' ? '#b91c1c' : '#ef4444'} stroke={sel ? '#fff' : '#0a1120'} strokeWidth={r(sel ? 2 : 1.2)} />
              {h.isNew && <text x={x + r(8)} y={y - r(6)} fill="#fca5a5" fontSize={r(8)} fontWeight={700}>NEW</text>}
            </g>
          );
        })}

        {visibleFac.map((f) => {
          const role = facilityRole(f, sources, demands);
          const unv = f.verification === 'unverified';
          const [x, y] = P(f.x, f.y); const sel = isSel('facility', f.id);
          const col = role === 'consumer' ? '#22d3ee' : '#f97316';
          const lb = facLabel.get(f.id);
          return (
            <g key={f.id} onClick={(e) => { e.stopPropagation(); onSelect?.({ kind: 'facility', id: f.id }); }} className="map-pin cursor-pointer" aria-label={`${f.name} (${role === 'consumer' ? 'heat consumer' : role === 'none' ? 'facility' : 'heat supplier'})`} aria-pressed={sel} {...pinKeys(() => onSelect?.({ kind: 'facility', id: f.id }))}>
              <title>{f.name}</title>
              <circle cx={x} cy={y} r={r(14)} fill="transparent" />
              <circle className="focus-ring" cx={x} cy={y} r={r(14)} fill="none" stroke="#fbbf24" strokeWidth={r(2)} />
              {sel && <circle cx={x} cy={y} r={r(14)} fill="none" stroke="#fff" strokeOpacity={.6} strokeWidth={r(1.5)} />}
              <circle cx={x} cy={y} r={r(9)} fill={unv ? '#0a1120' : col} fillOpacity={unv ? 1 : .22} stroke={col} strokeWidth={r(unv ? 1.5 : 1)} strokeDasharray={unv ? `${r(2)} ${r(2)}` : undefined} />
              <circle cx={x} cy={y} r={r(4.6)} fill={role === 'both' ? '#22d3ee' : unv ? 'none' : col} stroke={role === 'both' ? '#f97316' : 'none'} strokeWidth={r(2.4)} />
              {lb && <text x={lb.x + lb.w / 2} y={lb.y + lb.h * 0.78} textAnchor="middle" fill={sel ? '#fff' : '#dbe3ee'} fontSize={r(10)} fontWeight={sel ? 700 : 500} paintOrder="stroke" stroke="#0a1120" strokeWidth={r(3)}>{f.name}</text>}
            </g>
          );
        })}

        {pickPoint && (() => { const [x, y] = P(pickPoint.x, pickPoint.y); return (
          <g pointerEvents="none"><circle cx={x} cy={y} r={r(10)} fill="none" stroke="#fde68a" strokeWidth={r(2)} className="pulse-ring" /><circle cx={x} cy={y} r={r(5)} fill="#fde68a" /></g>); })()}
      </svg>

      {/* chrome */}
      <div className="absolute top-2 left-2 text-[10px] uppercase tracking-wider bg-ink-900/85 border border-ink-600/70 rounded-md px-2 py-1 text-slate-400 pointer-events-none">
        {REGION_NOTE}
      </div>
      {!compact && (
        <div className="absolute top-2 right-2 flex flex-col gap-1">
          {[[<LuZoomIn key="i" />, () => zoom(0.75), 'Zoom in'], [<LuZoomOut key="o" />, () => zoom(1.33), 'Zoom out'], [<LuLocateFixed key="r" />, () => setVb({ x: 0, y: 0, w: W * S, h: H * S }), 'Reset view']].map(([ic, fn, l]) => (
            <button key={l as string} onClick={fn as () => void} aria-label={l as string} title={l as string} className="w-10 h-10 grid place-items-center rounded-lg bg-ink-900/90 border border-ink-600/70 text-slate-200 hover:text-white hover:border-heat-400/60 cursor-pointer text-lg">{ic as ReactNode}</button>
          ))}
        </div>
      )}
      <div className="absolute bottom-2 left-2 flex items-end gap-3 pointer-events-none">
        <div className="bg-ink-900/85 border border-ink-600/70 rounded-md px-2 py-1">
          <div className="h-1.5 border-x border-b border-slate-400" style={{ width: `${(5 * S) / vb.w * 100}%`, minWidth: 30 }} />
          <div className="text-[9px] text-slate-400 mt-0.5">5 km (schematic)</div>
        </div>
      </div>
      {!compact && (
        <div className="absolute bottom-2 right-2 bg-ink-900/90 border border-ink-600/70 rounded-md px-2.5 py-1.5 text-[10px] text-slate-300 grid grid-cols-2 gap-x-3 gap-y-1 pointer-events-none">
          <span className="flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full bg-ember-500" />Heat supplier</span>
          <span className="flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full bg-cool-400" />Heat consumer</span>
          <span className="flex items-center gap-1.5"><i className="w-2.5 h-2.5 rotate-45 bg-red-500" />Thermal hotspot (sim.)</span>
          <span className="flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full border border-dashed border-slate-400" />Unverified facility</span>
          <span className="flex items-center gap-1.5"><i className="w-4 h-0.5 bg-gradient-to-r from-ember-500 to-cool-400" />Potential match</span>
          <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded-full border border-dashed border-amber-700" />Industrial cluster</span>
        </div>
      )}
    </div>
  );
}
