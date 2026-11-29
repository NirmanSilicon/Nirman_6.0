import { ArrowDownToLine, Cpu, Database, Eye, Home, KeyRound, Lock, Newspaper, RefreshCw, Shield, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api, download, setToken } from '../api.js'
import { dateTime } from '../format.js'
import { useT } from '../i18n.jsx'
import { Badge, DemoFlag, Modal, Spinner, errorText, useToast } from '../components/ui.jsx'

export default function Settings() {
  const { t, lang, setLang } = useT()
  const toast = useToast()
  const [s, setS] = useState(null)
  const [p, setP] = useState(null)
  const [log, setLog] = useState([])
  const [th, setTh] = useState({})
  const [pc, setPc] = useState({ current: '', new: '' })
  const [del, setDel] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = () => {
    api('/settings').then((x) => { setS(x); setTh(x.thresholds) })
    api('/privacy').then(setP)
    api('/security-log').then(setLog)
  }
  useEffect(load, [])
  if (!s || !p) return <Spinner />

  const refresh = async () => {
    setBusy(true)
    try {
      const r = await api('/feed/refresh', { method: 'POST' })
      toast(t(r.status === 'updated' ? 'feed_updated' : r.status === 'unchanged' ? 'feed_unchanged' : 'feed_offline'))
      load()
    } finally { setBusy(false) }
  }
  const saveTh = async () => {
    try { await api('/settings', { method: 'PUT', body: { thresholds: th } }); toast(t('saved')) } catch (e) { toast(errorText(t, e)) }
  }
  const savePc = async () => {
    try { await api('/auth/passcode', { method: 'POST', body: pc }); setPc({ current: '', new: '' }); toast(t('saved')) } catch (e) {
      toast(e.code === 'wrong_passcode' ? t('wrong_passcode') : e.code === 'invalid_input' ? t('passcode_short') : errorText(t, e))
    }
  }
  const switchLang = async (l) => { await api('/settings', { method: 'PUT', body: { language: l } }); setLang(l) }
  const cov = p.feed?.coverage

  return (
    <div className="stack" style={{ gap: 22, maxWidth: 1000 }}>
      <h1 className="h1">{t('settings_title')}</h1>

      <section className="card card-pad">
        <div className="row"><Shield size={18} color="var(--wine-700)" /><h2 className="h2">{t('privacy_title')}</h2></div>
        <div className="row mt-2"><Badge tone="ok"><Lock size={12} /> {t('mode_broadcast')}</Badge></div>
        <div className="grid-2 mt-3">
          <Box icon={<Home size={16} />} title={t('stays_private')}>
            <ul className="small" style={{ margin: 0, paddingLeft: 18 }}><li>{t('stays_1')}</li><li>{t('stays_2')}</li><li>{t('stays_3')}</li></ul>
          </Box>
          <Box icon={<Newspaper size={16} />} title={t('comes_in')}>
            <ul className="small" style={{ margin: 0, paddingLeft: 18 }}><li>{t('comes_1')}</li><li>{t('comes_2')}</li></ul>
          </Box>
          <Box icon={<RefreshCw size={16} />} title={t('matching')}><p className="small mt-0" style={{ marginBottom: 0 }}>{t('matching_text')}</p></Box>
          <Box icon={<Eye size={16} />} title={t('shared')}><p className="small mt-0" style={{ marginBottom: 0 }}>{t('shared_text')}</p>
            <p className="small" style={{ marginBottom: 0 }}><b>{t('controls')}:</b> {t('controls_text')}</p></Box>
        </div>

        <hr className="sep" />
        <div className="row between">
          <div className="h3 row"><Newspaper size={16} /> {t('feed_status')} {cov?.synthetic && <DemoFlag />}</div>
          <button className="btn secondary sm" onClick={refresh} disabled={busy}>{busy ? <Spinner /> : <RefreshCw size={14} />} {t('refresh')}</button>
        </div>
        {p.feed ? (
          <div className="grid-3 small mt-2">
            <div><div className="muted">{t('version')}</div><b>{p.feed.version}</b></div>
            <div><div className="muted">{t('published')}</div><b>{dateTime(p.feed.published_at, lang)}</b></div>
            <div><div className="muted">{t('downloaded')}</div><b>{dateTime(p.feed.fetched_at, lang)}</b></div>
            <div style={{ gridColumn: 'span 3' }}><div className="muted">{t('coverage')}</div>
              {cov.event_types.join(', ')} · {cov.region} · {cov.sources.join(', ')}
              <div className="tiny muted mt-1">{t('held_back', { n: (cov.held_back?.unverified || 0) + (cov.held_back?.contradicted || 0) + (cov.held_back?.withdrawn || 0) })}
                {cov.synthetic ? ` · ${t('synthetic_feed')}` : cov.demo_items_synthetic ? ` · ${t('synthetic_feed_mixed')}` : ''}</div></div>
          </div>
        ) : <div className="small muted mt-2">{t('feed_none')}</div>}

        <hr className="sep" />
        <div className="h3">{t('outbound_log')}</div>
        {p.outbound_log.length === 0 ? <div className="small muted mt-1">{t('no_outbound')}</div> : (
          <table className="tbl mt-1">
            <tbody>{p.outbound_log.map((o) => (
              <tr key={o.id}>
                <td className="small">{dateTime(o.created_at, lang)}</td>
                <td className="small">{Object.entries(o.fields).map(([k, v]) => `${t(`sf_${k}`)}: ${v}`).join(' · ')}</td>
                <td><Badge tone={o.status === 'approved' ? 'watch' : o.status === 'declined' ? 'ok' : ''}>{o.status}</Badge></td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>

      <div className="grid-2">
        <section className="card card-pad stack-sm">
          <div className="h3 row"><Cpu size={16} /> {t('ai_title')}</div>
          <div className="row small"><span className={`dot ${p.ai.state === 'ready' ? 'ok' : p.ai.state === 'model_missing' ? 'watch' : 'off'}`} />{t(`st_${p.ai.state}`)}</div>
          <div className="small muted">{t('ai_model')}: {p.ai.model}</div>
        </section>
        <section className="card card-pad stack-sm">
          <div className="h3">{t('language')}</div>
          <div className="seg" style={{ width: 'fit-content' }}>
            <button className={lang === 'en' ? 'on' : ''} onClick={() => switchLang('en')}>English</button>
            <button className={lang === 'hi' ? 'on' : ''} onClick={() => switchLang('hi')}>हिंदी</button>
          </div>
        </section>
      </div>

      <section className="card card-pad stack">
        <div className="h3 row"><SlidersHorizontal size={16} /> {t('thresholds')}</div>
        <div className="grid-3">
          {['shortfall_days', 'order_value_exposed', 'extra_cost'].map((k) => (
            <div key={k} className="field"><label>{t(`th_${k}`)}</label>
              <input className="input num" type="number" min="0" value={th[k] ?? ''} onChange={(e) => setTh({ ...th, [k]: e.target.value })} /></div>
          ))}
        </div>
        <button className="btn sm" style={{ width: 'fit-content' }} onClick={saveTh}>{t('save')}</button>
      </section>

      <div className="grid-2">
        <section className="card card-pad stack-sm">
          <div className="h3 row"><KeyRound size={16} /> {t('passcode_change')}</div>
          <input className="input" type="password" placeholder={t('current')} value={pc.current} onChange={(e) => setPc({ ...pc, current: e.target.value })} />
          <input className="input" type="password" placeholder={t('new_passcode')} value={pc.new} onChange={(e) => setPc({ ...pc, new: e.target.value })} />
          <div className="tiny muted">{t('passcode_hint')}</div>
          <button className="btn sm" style={{ width: 'fit-content' }} disabled={!pc.current || pc.new.length < 8} onClick={savePc}>{t('save')}</button>
        </section>
        <section className="card card-pad stack-sm">
          <div className="h3 row"><Database size={16} /> {t('data_title')}</div>
          <button className="btn secondary sm" style={{ width: 'fit-content' }} onClick={() => download('/export', 'clearview-export.json')}><ArrowDownToLine size={14} /> {t('export')}</button>
          <button className="btn danger sm" style={{ width: 'fit-content' }} onClick={() => setDel(true)}><Trash2 size={14} /> {t('delete_ws')}</button>
        </section>
      </div>

      <section className="card">
        <div className="card-h"><div className="h3">{t('security_log')}</div></div>
        <ul className="list compact">
          {log.slice(0, 15).map((l, i) => (
            <li key={i} className="row between small">
              <span>{t(`sec_${l.kind}`)}{l.kind.startsWith('import') ? <span className="muted"> · {l.detail.split(':')[0]}</span> : null}</span>
              <span className="tiny muted">{dateTime(l.at, lang)}</span>
            </li>
          ))}
        </ul>
      </section>

      {del && <DeleteModal onClose={() => setDel(false)} />}
    </div>
  )
}

function Box({ icon, title, children }) {
  return (
    <div className="card quiet" style={{ padding: 16 }}>
      <div className="row" style={{ color: 'var(--wine-700)' }}>{icon}<b style={{ color: 'var(--ink)' }}>{title}</b></div>
      <div className="mt-2">{children}</div>
    </div>
  )
}

function DeleteModal({ onClose }) {
  const { t } = useT()
  const [text, setText] = useState('')
  return (
    <Modal title={t('delete_ws')} onClose={onClose}>
      <p className="small">{t('delete_warn')}</p>
      <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="DELETE" />
      <div className="row mt-3" style={{ justifyContent: 'flex-end' }}>
        <button className="btn ghost" onClick={onClose}>{t('cancel')}</button>
        <button className="btn danger" disabled={text !== 'DELETE'} onClick={async () => {
          await api('/workspace/delete', { method: 'POST', body: { confirm: 'DELETE' } })
          setToken(null)
          window.location.href = '/'
        }}>{t('delete_ws')}</button>
      </div>
    </Modal>
  )
}
