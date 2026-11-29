/* =====================================================================
 * HeroCircuit – a circuit board laid flat in perspective, like a floor
 * running to a horizon behind the scanner. Traces converge on the
 * centre and carry light pulses into it. Clean, dark top half.
 * One SVG + CSS (3-D transform, dash-offset). No JS loop.
 * ===================================================================== */

const W = 1600, H = 900, CX = 800

type Trace = { d: string; pulse: boolean; dur: number; delay: number }

function build() {
  const traces: Trace[] = []
  const vias: [number, number][] = []
  const pads: [number, number, number, number][] = []
  let k = 0
  for (const s of [-1, 1]) {
    // inner fan: from the bottom edge up into the centre
    for (let i = 0; i < 14; i++) {
      const x0 = CX + s * (60 + i * 52)
      const yb = 520 - i * 18
      const xe = CX + s * (24 + i * 9)
      const dx = Math.abs(x0 - xe)
      const d = `M${x0} ${H}V${yb}L${xe} ${yb - dx}V0`
      traces.push({ d, pulse: i % 3 === 0, dur: 3.2 + (i % 4) * 0.5, delay: -(k++ * 0.37) })
      vias.push([x0, yb + 40 + (i % 3) * 30])
    }
    // outer lanes: from the side edges, across, then up
    for (let i = 0; i < 8; i++) {
      const y0 = 860 - i * 70
      const xr = CX + s * (790 - i * 36)
      const xs = s < 0 ? 0 : W
      const xe = CX + s * (160 + i * 12)
      const dx = Math.abs(xr - xe)
      const d = `M${xs} ${y0}H${xr}L${xe} ${Math.max(40, y0 - dx)}V0`
      traces.push({ d, pulse: i % 2 === 1, dur: 4 + (i % 3) * 0.6, delay: -(k++ * 0.41) })
      if (i % 2 === 0) pads.push([xr - 14, y0 - 9, 28, 18])
    }
  }
  return { traces, vias, pads }
}
const B = build()

// small SMD parts sitting on the board
const PARTS: [number, number, number][] = [[520, 700, 0], [1080, 700, 0], [380, 520, 90], [1220, 520, 90], [640, 820, 0], [960, 820, 0], [250, 760, 90], [1350, 760, 90]]

export function HeroCircuit() {
  return (
    <div className="hb" aria-hidden="true">
      <div className="hb-glow" />
      <div className="hb-plane">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
          <defs>
            <pattern id="hb-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="rgba(160,255,200,0.05)" strokeWidth="1" /></pattern>
          </defs>
          <rect width={W} height={H} fill="url(#hb-grid)" />
          <g className="hb-trace">{B.traces.map((t, i) => <path key={i} d={t.d} />)}</g>
          <g className="hb-pulse">
            {B.traces.filter((t) => t.pulse).map((t, i) => <path key={i} d={t.d} pathLength={100} style={{ animationDuration: t.dur + 's', animationDelay: t.delay + 's' }} />)}
          </g>
          <g className="hb-via">{B.vias.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="6" />)}</g>
          <g className="hb-pad">{B.pads.map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx="3" />)}</g>
          {PARTS.map(([x, y, r], i) => (
            <g key={i} className="hb-part" transform={`translate(${x} ${y}) rotate(${r})`}>
              <rect x="-24" y="-9" width="12" height="18" rx="2" /><rect x="12" y="-9" width="12" height="18" rx="2" />
              <rect className="body" x="-13" y="-7" width="26" height="14" rx="2" />
            </g>
          ))}
        </svg>
      </div>
      <div className="hb-horizon" />
    </div>
  )
}
