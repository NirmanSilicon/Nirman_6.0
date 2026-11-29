import { useEffect, useMemo, useRef } from 'react'

/* =====================================================================
 * HeroCircuit – a circuit board laid flat in perspective, traces running
 * into the scanner, with light pulses.
 *
 * Performance:
 *  - the whole board (grid, traces, vias, parts) is ONE static image,
 *    rasterised once; the 3-D tilt of an image is pure compositing
 *  - pulses are tiny <i> elements animated with transform only (GPU),
 *    no SVG repaint, no filters
 *  - everything pauses when the hero is off screen or the tab is hidden
 * ===================================================================== */

const W = 1600, H = 900, CX = 800

interface Seg { x: number; top: number; bottom: number; dur: number; delay: number }

function build() {
  const paths: string[] = []
  const vias: [number, number][] = []
  const pads: [number, number, number, number][] = []
  const segs: Seg[] = []
  let k = 0
  for (const s of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const x0 = CX + s * (60 + i * 52)
      const yb = 520 - i * 18
      const xe = CX + s * (24 + i * 9)
      const dx = Math.abs(x0 - xe)
      paths.push(`M${x0} ${H}V${yb}L${xe} ${yb - dx}V0`)
      vias.push([x0, yb + 40 + (i % 3) * 30])
      if (i % 3 === 0) segs.push({ x: xe, top: 0, bottom: yb - dx, dur: 2.6 + (i % 4) * 0.4, delay: -(k++ * 0.43) })
      if (i % 4 === 1) segs.push({ x: x0, top: yb, bottom: H, dur: 2.2 + (i % 3) * 0.4, delay: -(k++ * 0.37) })
    }
    for (let i = 0; i < 8; i++) {
      const y0 = 860 - i * 70
      const xr = CX + s * (790 - i * 36)
      const xs = s < 0 ? 0 : W
      const xe = CX + s * (160 + i * 12)
      const dx = Math.abs(xr - xe)
      const yt = Math.max(40, y0 - dx)
      paths.push(`M${xs} ${y0}H${xr}L${xe} ${yt}V0`)
      if (i % 2 === 0) pads.push([xr - 14, y0 - 9, 28, 18])
      if (i % 2 === 1) segs.push({ x: xe, top: 0, bottom: yt, dur: 3.2 + (i % 3) * 0.5, delay: -(k++ * 0.51) })
    }
  }
  const parts: [number, number, number][] = [[520, 700, 0], [1080, 700, 0], [380, 520, 90], [1220, 520, 90], [640, 820, 0], [960, 820, 0], [250, 760, 90], [1350, 760, 90]]
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">` +
    `<defs><pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="rgba(160,255,200,0.05)" stroke-width="1"/></pattern></defs>` +
    `<rect width="${W}" height="${H}" fill="url(#g)"/>` +
    `<g fill="none" stroke="rgba(150,230,185,0.18)" stroke-width="2.5" stroke-linejoin="round">${paths.map((d) => `<path d="${d}"/>`).join('')}</g>` +
    `<g fill="#111412" stroke="rgba(150,230,185,0.32)" stroke-width="2.5">${vias.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6"/>`).join('')}</g>` +
    `<g fill="rgba(150,230,185,0.22)">${pads.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/>`).join('')}</g>` +
    parts.map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-24" y="-9" width="12" height="18" rx="2" fill="rgba(150,230,185,0.22)"/><rect x="12" y="-9" width="12" height="18" rx="2" fill="rgba(150,230,185,0.22)"/><rect x="-13" y="-7" width="26" height="14" rx="2" fill="#0E1210" stroke="rgba(150,230,185,0.25)"/></g>`).join('') +
    `</svg>`
  return { url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg), segs }
}

export function HeroCircuit() {
  const { url, segs } = useMemo(build, [])
  const ref = useRef<HTMLDivElement>(null)

  // pause every animation while the hero is not on screen
  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(([e]) => el.classList.toggle('paused', !e.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div className="hb" ref={ref} aria-hidden="true">
      <div className="hb-glow" />
      <div className="hb-plane">
        <img src={url} alt="" draggable={false} decoding="async" />
        {segs.map((s, i) => (
          <span key={i} className="hb-lane" style={{ left: (s.x / W) * 100 + '%', top: (s.top / H) * 100 + '%', height: ((s.bottom - s.top) / H) * 100 + '%' }}>
            <i style={{ animationDuration: s.dur + 's', animationDelay: s.delay + 's' }} />
          </span>
        ))}
      </div>
      <div className="hb-horizon" />
    </div>
  )
}
