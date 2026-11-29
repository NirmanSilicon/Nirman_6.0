import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { haptic, useScrollLock } from '../lib/motion'

interface Props {
  onClose: () => void
  children: ReactNode | ((close: () => void) => ReactNode)
  label?: string
  /** 'sheet' slides up from the bottom; 'center' pops in the middle on wide screens */
  className?: string
}

const CLOSE_MS = 300

/**
 * Bottom sheet with a real feel: spring in, drag the handle (or the top of the sheet) down to dismiss,
 * velocity-aware release, backdrop fades with the drag, Escape closes.
 */
export default function Sheet({ onClose, children, label, className = '' }: Props) {
  const panel = useRef<HTMLDivElement>(null)
  const back = useRef<HTMLDivElement>(null)
  const [closing, setClosing] = useState(false)
  const drag = useRef<{ y0: number; t0: number; dy: number; id: number } | null>(null)
  useScrollLock(true)

  const close = useCallback(() => {
    if (closing) return
    setClosing(true)
    setTimeout(onClose, CLOSE_MS)
  }, [closing, onClose])

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [close])

  const onDown = (e: React.PointerEvent) => {
    const el = panel.current
    if (!el) return
    // only start a drag from the grab zone, or from anywhere when the sheet content is scrolled to top
    const fromGrab = (e.target as HTMLElement).closest('.grab-zone')
    if (!fromGrab && el.scrollTop > 0) return
    if ((e.target as HTMLElement).closest('input,textarea,select,button,a,label')) return
    drag.current = { y0: e.clientY, t0: performance.now(), dy: 0, id: e.pointerId }
    el.setPointerCapture(e.pointerId)
    el.style.transition = 'none'
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current, el = panel.current
    if (!d || !el || e.pointerId !== d.id) return
    const raw = e.clientY - d.y0
    // rubber-band when pulling up
    d.dy = raw > 0 ? raw : -Math.sqrt(-raw) * 3
    el.style.transform = `translate3d(0, ${d.dy}px, 0)`
    if (back.current) back.current.style.opacity = String(Math.max(0, 1 - Math.max(0, d.dy) / (el.offsetHeight * 1.2)))
  }
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current, el = panel.current
    drag.current = null
    if (!d || !el) return
    try { el.releasePointerCapture(e.pointerId) } catch { /* noop */ }
    const v = d.dy / Math.max(1, performance.now() - d.t0) // px/ms
    el.style.transition = ''
    if (d.dy > el.offsetHeight * 0.28 || (v > 0.55 && d.dy > 24)) {
      haptic(8)
      el.style.transform = ''
      close()
    } else {
      el.style.transform = ''
      if (back.current) back.current.style.opacity = ''
    }
  }

  return createPortal(
    <div className={'sheet-layer' + (closing ? ' closing' : '')} role="presentation">
      <div className="sheet-back" ref={back} onClick={close} />
      <div className={'sheet ' + className} ref={panel} role="dialog" aria-modal="true" aria-label={label}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <div className="grab-zone"><span className="grab" /></div>
        {typeof children === 'function' ? children(close) : children}
      </div>
    </div>,
    document.body,
  )
}
