import { useEffect, useState } from 'react'
import { useApp } from '../state'
import { Camera } from './Icons'
import { haptic } from '../lib/motion'
import type { Page } from '../types'

/**
 * Floating Scan button, bottom-right, on every page.
 * While the big scanner panel on Home is on screen it sits as a compact round button;
 * once the panel scrolls away it expands into the full "Scan" pill.
 * Hidden only while the camera / result / login are open.
 */
export default function ScanFab({ page, hidden, onScan }: { page: Page; hidden: boolean; onScan: (o: { x: number; y: number }) => void }) {
  const { t } = useApp()
  const [panelVisible, setPanelVisible] = useState(page === 'home')

  useEffect(() => {
    if (page !== 'home') { setPanelVisible(false); return }
    setPanelVisible(true)
    let io: IntersectionObserver | null = null
    let tries = 0
    const attach = () => {
      const el = document.querySelector('.scanner')
      if (!el) { if (tries++ < 20) raf = requestAnimationFrame(attach); return }
      io = new IntersectionObserver(([e]) => setPanelVisible(e.isIntersecting), { threshold: 0.15 })
      io.observe(el)
    }
    let raf = requestAnimationFrame(attach)
    return () => { cancelAnimationFrame(raf); io?.disconnect() }
  }, [page])

  const show = !hidden
  const full = !panelVisible
  return (
    <button className={'scan-fab' + (show ? ' in' : '') + (full ? ' full' : ' mini')} aria-hidden={!show} tabIndex={show ? 0 : -1} aria-label={t('scan.cta')}
      onClick={(e) => { haptic(15); const r = e.currentTarget.getBoundingClientRect(); onScan({ x: r.left + r.width / 2, y: r.top + r.height / 2 }) }}>
      <span className="fab-ring" aria-hidden="true" />
      <span className="fab-icon"><Camera size={22} /></span>
      <span className="fab-label">{t('nav.scan')}</span>
    </button>
  )
}
