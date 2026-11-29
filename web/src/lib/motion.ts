import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

/** True when the user asked the OS for less motion. */
export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** A short tap of the vibration motor on phones that support it. */
export const haptic = (ms: number | number[] = 12) => { try { navigator.vibrate?.(ms) } catch { /* not supported */ } }

type VTDoc = Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } }

/**
 * Runs a state update inside the View Transitions API when the browser has it
 * (Chrome / Edge / Android WebView, Safari 18+), so pages morph instead of jumping.
 * `dir` drives the slide direction in CSS.
 */
export function withViewTransition(update: () => void, dir: 'fwd' | 'back' | 'none' = 'none') {
  const doc = document as VTDoc
  if (!doc.startViewTransition || reducedMotion()) { update(); return }
  document.documentElement.dataset.vt = dir
  const vt = doc.startViewTransition(() => { flushSync(update) })
  vt.finished.finally(() => { delete document.documentElement.dataset.vt })
}

const easeOutExpo = (x: number) => (x === 1 ? 1 : 1 - Math.pow(2, -10 * x))

/** Animates a number towards `target` (used for prices, points, counts). */
export function useCountUp(target: number, duration = 900, start = true) {
  const [v, setV] = useState(start ? 0 : target)
  const from = useRef(0)
  useEffect(() => {
    if (!start) return
    if (reducedMotion()) { setV(target); return }
    const a = from.current
    const t0 = performance.now()
    let raf = 0
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / duration)
      const val = a + (target - a) * easeOutExpo(p)
      setV(val)
      if (p < 1) raf = requestAnimationFrame(step)
      else from.current = target
    }
    raf = requestAnimationFrame(step)
    return () => { cancelAnimationFrame(raf); from.current = target }
  }, [target, duration, start])
  return v
}

/** Adds `.in` to children marked [data-reveal] as they scroll into view (staggered by --i). */
export function useReveal<T extends HTMLElement>(deps: unknown[] = []) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const root = ref.current
    if (!root) return
    const els = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]:not(.in)'))
    if (reducedMotion() || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } })
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 })
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return ref
}

/** True once the element has been on screen (for one-shot chart / ring animations). */
export function useInView<T extends Element>(threshold = 0.25) {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    if (!('IntersectionObserver' in window)) { setSeen(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { threshold })
    io.observe(el)
    return () => io.disconnect()
  }, [seen, threshold])
  return [ref, seen] as const
}

/** Lock page scroll while an overlay is open (keeps position on iOS). */
export function useScrollLock(on: boolean) {
  useEffect(() => {
    if (!on) return
    const y = window.scrollY
    const b = document.body.style
    const prev = { position: b.position, top: b.top, width: b.width, overflow: b.overflow }
    b.position = 'fixed'; b.top = `-${y}px`; b.width = '100%'; b.overflow = 'hidden'
    return () => {
      Object.assign(b, prev)
      window.scrollTo(0, y)
    }
  }, [on])
}
