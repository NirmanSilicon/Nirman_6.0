import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Close, Flash, Mirror, Refresh, Upload, Warn } from './Icons'
import { useApp } from '../state'
import { haptic, useScrollLock } from '../lib/motion'

interface Props { onCapture: (b: Blob) => void; onClose: () => void; origin?: { x: number; y: number; rect?: DOMRect } }

const TIMERS = [0, 3, 5] as const

/**
 * Camera that works with a laptop webcam (and phones).
 * - picks the back camera on phones, the built-in webcam on laptops
 * - lists every camera so an external USB webcam can be chosen
 * - mirrors the preview for front/web cams (the saved photo is never mirrored)
 * - Space / Enter takes the photo, a 3 s or 5 s timer frees both hands to hold the board
 */
export default function CameraScreen({ onCapture, onClose, origin }: Props) {
  const { t, lang } = useApp()
  const videoRef = useRef<HTMLVideoElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const morph = !!origin?.rect && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const streamRef = useRef<MediaStream | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  const [torch, setTorch] = useState(false)
  const [canTorch, setCanTorch] = useState(false)
  const [flash, setFlash] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [cams, setCams] = useState<MediaDeviceInfo[]>([])
  const [camId, setCamId] = useState<string>('')
  const [mirror, setMirror] = useState(true)
  const [timer, setTimer] = useState<(typeof TIMERS)[number]>(0)
  const [count, setCount] = useState(0)
  const busy = useRef(false)
  useScrollLock(true)
  useEffect(() => { (document.activeElement as HTMLElement | null)?.blur?.() }, [])

  const L = (en: string, hi: string) => (lang === 'hi' ? hi : en)

  useEffect(() => {
    let cancelled = false
    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) { setError(t('cam.noApi')); return }
      setReady(false); setError('')
      streamRef.current?.getTracks().forEach((tr) => tr.stop())
      try {
        const video: MediaTrackConstraints = camId
          ? { deviceId: { exact: camId }, width: { ideal: 1920 }, height: { ideal: 1080 } }
          : { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }
        const stream = await navigator.mediaDevices.getUserMedia({ video, audio: false })
        if (cancelled) { stream.getTracks().forEach((tr) => tr.stop()); return }
        streamRef.current = stream
        const track = stream.getVideoTracks()[0]
        const settings = track?.getSettings?.() || {}
        // back cameras report "environment"; laptop webcams report "user" or nothing → mirror those
        setMirror(settings.facingMode !== 'environment')
        if (!camId && settings.deviceId) setCamId(settings.deviceId)
        const v = videoRef.current
        if (!v) return
        v.srcObject = stream
        await v.play().catch(() => {})
        setReady(true)
        const caps = (track?.getCapabilities?.() || {}) as MediaTrackCapabilities & { torch?: boolean }
        setCanTorch(!!caps.torch)
        const all = await navigator.mediaDevices.enumerateDevices().catch(() => [])
        if (!cancelled) setCams(all.filter((d) => d.kind === 'videoinput'))
      } catch (e) {
        setError((e as DOMException)?.name === 'NotAllowedError' ? t('cam.denied') : t('cam.fail'))
      }
    }
    start()
    return () => { cancelled = true }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camId])

  useEffect(() => () => { streamRef.current?.getTracks().forEach((tr) => tr.stop()) }, [])

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0]
    try {
      await track?.applyConstraints({ advanced: [{ torch: !torch } as unknown as MediaTrackConstraintSet] })
      setTorch(!torch); haptic(8)
    } catch { /* ignore */ }
  }

  const switchCam = () => {
    if (cams.length < 2) return
    const i = cams.findIndex((c) => c.deviceId === camId)
    setCamId(cams[(i + 1) % cams.length].deviceId)
  }

  /** clip-path inset that shows only the part of the stage covered by `r` (no stretching of the video) */
  const insetFor = (r: DOMRect, radius: number) => {
    const f = stageRef.current!.getBoundingClientRect()
    const c = (n: number) => Math.max(0, n).toFixed(1) + 'px'
    return `inset(${c(r.top - f.top)} ${c(f.right - r.right)} ${c(f.bottom - r.bottom)} ${c(r.left - f.left)} round ${radius}px)`
  }
  // grow out of the scanner panel
  useLayoutEffect(() => {
    if (!morph || !stageRef.current || !origin?.rect) return
    const radius = parseFloat(getComputedStyle(stageRef.current).borderTopLeftRadius) || 0
    stageRef.current.animate(
      [{ clipPath: insetFor(origin.rect, 26) }, { clipPath: `inset(0px 0px 0px 0px round ${radius}px)` }],
      { duration: 720, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' },
    )
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const close = useCallback(() => {
    setLeaving(true)
    const panel = document.querySelector('.scanner')
    const st = stageRef.current
    if (morph && panel && st) {
      const r = panel.getBoundingClientRect()
      if (r.bottom > 0 && r.top < innerHeight) {
        const radius = parseFloat(getComputedStyle(st).borderTopLeftRadius) || 0
        st.animate([{ clipPath: `inset(0px 0px 0px 0px round ${radius}px)` }, { clipPath: insetFor(r, 26) }], { duration: 420, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' })
        setTimeout(onClose, 400)
        return
      }
    }
    setTimeout(onClose, 320)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose, morph])

  const grab = useCallback(() => {
    const v = videoRef.current
    if (!v || !v.videoWidth) { busy.current = false; return }
    const c = document.createElement('canvas')
    c.width = v.videoWidth
    c.height = v.videoHeight
    c.getContext('2d')?.drawImage(v, 0, 0)
    setFlash(true); haptic(30)
    c.toBlob((blob) => { if (blob) setTimeout(() => onCapture(blob), 220) }, 'image/jpeg', 0.92)
  }, [onCapture])

  const snap = useCallback(() => {
    if (!ready || busy.current) return
    busy.current = true
    if (!timer) { grab(); return }
    let n = timer
    setCount(n)
    const id = setInterval(() => {
      n -= 1
      if (n <= 0) { clearInterval(id); setCount(0); grab() } else setCount(n)
    }, 1000)
  }, [ready, timer, grab])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      else if ((e.key === ' ' || e.key === 'Enter') && !(e.target as HTMLElement).closest('input,select,textarea')) { e.preventDefault(); snap() }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [snap, close])

  const style = origin ? { ['--ox' as string]: origin.x + 'px', ['--oy' as string]: origin.y + 'px' } : undefined

  return (
    <div className={'camera' + (leaving ? ' leaving' : '') + (morph ? ' morph' : '')} style={style} role="dialog" aria-modal="true" aria-label={t('scan.cta')}>
      <div className="cam-top">
        <button className="glass-btn" onClick={close} aria-label={t('back')}><Close size={22} /></button>
        <span className="glass-pill"><span className={'rec' + (ready ? ' on' : '')} />{t('scan.cta')}</span>
        <div className="cam-top-right">
          <button className={'glass-btn' + (mirror ? ' active' : '')} onClick={() => setMirror((m) => !m)} aria-pressed={mirror} aria-label={L('Mirror preview', 'प्रीव्यू उलटें')} title={L('Mirror preview', 'प्रीव्यू उलटें')}><Mirror size={20} /></button>
          {cams.length > 1 && <button className="glass-btn" onClick={switchCam} aria-label={L('Switch camera', 'कैमरा बदलें')} title={L('Switch camera', 'कैमरा बदलें')}><Refresh size={20} /></button>}
          {canTorch && <button className={'glass-btn' + (torch ? ' active' : '')} onClick={toggleTorch} aria-label={t('cam.light')}><Flash size={20} /></button>}
        </div>
      </div>

      <div className="cam-stage" ref={stageRef}>
        <video ref={videoRef} playsInline muted className={'cam-video' + (ready ? ' on' : '') + (mirror ? ' mirror' : '')} />
        <div className="cam-shade" aria-hidden="true" />
        {flash && <div className="cam-flash" aria-hidden="true" />}
        {!error && (
          <div className={'cam-frame' + (ready ? ' ready' : '')} aria-hidden="true">
            <span className="corner tl" /><span className="corner tr" /><span className="corner bl" /><span className="corner br" />
            <span className="scanline" />
            <span className="cam-grid" />
          </div>
        )}
        {count > 0 && <div className="cam-count" key={count} aria-live="assertive">{count}</div>}
        {!ready && !error && <div className="cam-wait"><span className="spinner" /></div>}
        {error && (
          <div className="cam-error">
            <span className="icon-bubble warn"><Warn size={24} /></span>
            <p>{error}</p>
            <button className="btn btn-primary" onClick={() => fileRef.current?.click()}><Upload size={18} /> {t('scan.uploadShort')}</button>
          </div>
        )}
      </div>

      <div className="cam-dock">
        <div className="cam-tips">
          <p>{t('cam.tip1')}</p>
          <small>{t('cam.tip2')}</small>
        </div>
        <div className="cam-bottom">
          <button className="glass-btn big" onClick={() => fileRef.current?.click()} aria-label={t('scan.upload')} title={t('scan.upload')}><Upload size={22} /></button>
          <button className="shutter" onClick={snap} disabled={!ready || count > 0} aria-label={t('cam.shutter')}><span /></button>
          <div className="timer" role="radiogroup" aria-label={L('Self-timer', 'टाइमर')}>
            {TIMERS.map((s) => (
              <button key={s} role="radio" aria-checked={timer === s} className={timer === s ? 'on' : ''} onClick={() => setTimer(s)}>{s ? s + 's' : L('Off', 'बंद')}</button>
            ))}
          </div>
        </div>
        <p className="cam-keys"><kbd>Space</kbd> {L('take photo', 'फ़ोटो लें')} · <kbd>Esc</kbd> {L('close', 'बंद करें')}</p>
      </div>
      <input ref={fileRef} type="file" accept="image/*" hidden
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onCapture(f); e.target.value = '' }} />
    </div>
  )
}
