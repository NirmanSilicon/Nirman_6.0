import { useApp } from '../state'
import { useCountUp, useInView } from '../lib/motion'

interface Counts { scanned: number; parts: number; sold: number; recycled: number }

// The recovery loop drawn as an orbit: Scan → Parts → Sell → Recycle → back to Scan
export default function LoopRing({ counts }: { counts: Counts }) {
  const { t, level } = useApp()
  const [ref, seen] = useInView<SVGSVGElement>(0.3)
  const lvl = useCountUp(level.level, 900, seen)
  const R = 92
  const nodes = [
    { k: 'scan', n: counts.scanned, a: -90 },
    { k: 'parts', n: counts.parts, a: 0 },
    { k: 'sell', n: counts.sold, a: 90 },
    { k: 'recycle', n: counts.recycled, a: 180 },
  ]
  const pos = (a: number) => [130 + R * Math.cos((a * Math.PI) / 180), 130 + R * Math.sin((a * Math.PI) / 180)]
  const pct = level.inLevel
  return (
    <svg ref={ref} viewBox="-36 -4 332 268" className={'loop' + (seen ? ' seen' : '')} role="img" aria-label={t('loop.title')}>
      <defs>
        
        
      </defs>
      <circle cx="130" cy="130" r="126" fill="none" stroke="rgba(255,255,255,.05)" strokeDasharray="2 6" className="loop-outer" />
      <circle cx="130" cy="130" r={R} fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="12" />
      <circle cx="130" cy="130" r={R} fill="none" stroke="#4ADE80" strokeWidth="12" strokeLinecap="round" pathLength={100}
        strokeDasharray="100 100" strokeDashoffset={seen ? 100 - pct : 100} transform="rotate(-90 130 130)" className="loop-arc" />
      <g className="loop-spark"><circle cx="130" cy={130 - R} r="4" fill="#4ADE80" /></g>
      <circle cx="130" cy="130" r={R - 26} fill="rgba(255,255,255,.025)" />
      <text x="130" y="112" textAnchor="middle" className="loop-lv">{t('level')}</text>
      <text x="130" y="152" textAnchor="middle" className="loop-n">{Math.round(lvl)}</text>
      <text x="130" y="174" textAnchor="middle" className="loop-s">{level.done ? t('level.max') : `${level.inLevel}/100`}</text>
      {nodes.map((nd, i) => {
        const [x, y] = pos(nd.a)
        return (
          <g key={nd.k} className="loop-node" style={{ ['--i' as string]: i, transformOrigin: `${x}px ${y}px` }}>
            <circle cx={x} cy={y} r="20" fill="#141517" stroke="#4ADE80" strokeWidth="2" />
            <text x={x} y={y + 5} textAnchor="middle" className="loop-c">{nd.n}</text>
            <text x={x} y={y + (nd.a === -90 ? -28 : nd.a === 90 ? 40 : 4)} textAnchor={nd.a === 0 ? 'start' : nd.a === 180 ? 'end' : 'middle'}
              dx={nd.a === 0 ? 26 : nd.a === 180 ? -26 : 0} className="loop-l">{t('loop.' + nd.k)}</text>
          </g>
        )
      })}
    </svg>
  )
}
