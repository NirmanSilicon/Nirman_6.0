import { X } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useT } from '../i18n.jsx'
import { day, inr, qty } from '../format.js'

export function Badge({ tone = '', children, title }) {
  return <span className={`badge ${tone}`} title={title}>{children}</span>
}

const STATUS_TONE = { ok: 'ok', watch: 'watch', short: 'risk', affected: 'risk', running: 'info', planned: '' }

// Colour is never the only signal (UI-5): every status has a dot *and* a word.
export function StatusBadge({ status }) {
  const { t } = useT()
  const tone = STATUS_TONE[status] ?? ''
  return (
    <Badge tone={tone}>
      <span className={`dot ${tone === 'risk' ? 'risk' : tone === 'watch' ? 'watch' : tone === 'ok' ? 'ok' : 'off'}`} />
      {t(`s_${status}`)}
    </Badge>
  )
}

export function Label({ kind }) {
  const { t } = useT()
  if (!kind) return null
  return <span className={`label-tag ${kind}`}>{t(`lb_${kind}`)}</span>
}

export function Verification({ status }) {
  const { t } = useT()
  const map = { confirmed: 'confirmed', corroborated: 'corroborated', forecast: 'forecast', stale: 'stale', unverified: 'unverified', contradicted: 'unverified' }
  return <span className={`label-tag ${map[status] || 'stale'}`}>{t(`vs_${status}`)}</span>
}

export function DemoFlag() {
  const { t } = useT()
  return <span className="demo-flag">{t('demo_data')}</span>
}

export function Spinner() {
  return <span className="spinner" aria-label="loading" />
}

export function Empty({ children }) {
  return <div className="empty">{children}</div>
}

export function Meter({ value, max, tone, mark }) {
  const pct = max ? Math.max(2, Math.min(100, (value / max) * 100)) : 0
  return (
    <div className={`meter ${tone || ''}`}>
      <i style={{ width: `${pct}%` }} />
      {mark !== undefined && max ? <span className="mark" style={{ left: `${Math.min(100, (mark / max) * 100)}%` }} /> : null}
    </div>
  )
}

export function Drawer({ title, onClose, children, icon }) {
  const { t } = useT()
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])
  return (
    <>
      <div className="overlay" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label={title}>
        <div className="drawer-h">
          {icon}
          <div className="h2 grow" style={{ fontSize: 19 }}>{title}</div>
          <button className="icon-btn" onClick={onClose} aria-label={t('close')}><X size={18} /></button>
        </div>
        <div className="drawer-b">{children}</div>
      </aside>
    </>
  )
}

export function Modal({ title, onClose, children, wide }) {
  const { t } = useT()
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])
  return (
    <>
      <div className="overlay" onClick={onClose} />
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-label={title}>
        <div className="drawer-h">
          <div className="h2 grow" style={{ fontSize: 20 }}>{title}</div>
          {onClose && <button className="icon-btn" onClick={onClose} aria-label={t('close')}><X size={18} /></button>}
        </div>
        <div className="drawer-b">{children}</div>
      </div>
    </>
  )
}

const ToastCtx = createContext(() => {})
export function ToastProvider({ children }) {
  const [msg, setMsg] = useState(null)
  const show = useCallback((m) => {
    setMsg(m)
    setTimeout(() => setMsg(null), 3800)
  }, [])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg && <div className="toast" role="status">{msg}</div>}
    </ToastCtx.Provider>
  )
}
export const useToast = () => useContext(ToastCtx)

export function errorText(t, err) {
  if (!err) return ''
  const key = `err_${err.code}`
  const s = t(key)
  return s === key ? t('err_generic') : s
}

// Renders a server-side evidence record in the current language.
export function EvidenceText({ rec }) {
  const { t, lang } = useT()
  const p = rec.params || {}
  const map = {
    ev_stock: { material: p.material, qty: qty(p.qty, p.unit), date: day(p.as_of, lang) },
    ev_order: { ref: p.ref, customer: p.customer, due: day(p.due, lang), value: inr(p.value, lang) },
    ev_plan: { ref: p.ref, qty: qty(p.qty), product: p.product, start: day(p.start, lang), end: day(p.end, lang) },
    ev_quote: { supplier: p.supplier, price: p.price, lead: p.lead },
    ev_delivery: { ref: p.ref, qty: qty(p.quantity), supplier_name: p.supplier_name, expected: day(p.expected_date, lang) },
  }
  let s = t(rec.text_key, map[rec.text_key] || {})
  if (rec.kind === 'quote' && p.affected) s += ` · ${t('affected_suffix')}`
  if (rec.kind === 'delivery' && p.delay_days) s += ` · ${t('delayed_by', { d: p.delay_days })}`
  return <>{s}</>
}
