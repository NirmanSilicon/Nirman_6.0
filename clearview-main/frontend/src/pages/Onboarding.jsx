import { Check, Download, FileUp, Send, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, download } from '../api.js'
import { useT } from '../i18n.jsx'
import ImportReview from '../components/ImportReview.jsx'
import { Badge, Spinner, errorText, useToast } from '../components/ui.jsx'

export default function Onboarding() {
  const { t, lang } = useT()
  const nav = useNavigate()
  const toast = useToast()
  const [st, setSt] = useState(null)
  const [text, setText] = useState('')
  const [multi, setMulti] = useState([])
  const [busy, setBusy] = useState(false)
  const [review, setReview] = useState(null)
  const [over, setOver] = useState(false)
  const [uploading, setUploading] = useState(false)
  const endRef = useRef(null)
  const fileRef = useRef(null)

  const load = () => api('/onboarding').then(setSt)
  useEffect(() => { load() }, [lang])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [st?.messages?.length, st?.pending_confirmation])

  const call = async (path, body) => {
    setBusy(true)
    try {
      setSt(await api(path, { method: 'POST', body }))
      setText(''); setMulti([])
    } catch (e) { toast(errorText(t, e)) } finally { setBusy(false) }
  }

  const q = st?.question
  const sendText = (e) => {
    e?.preventDefault()
    if (!q || busy) return
    if (q.multi && multi.length && !text.trim()) return call('/onboarding/answer', { key: q.key, values: multi })
    if (text.trim()) call('/onboarding/answer', { key: q.key, text })
  }

  const upload = async (file) => {
    if (!file) return
    setUploading(true)
    const form = new FormData()
    form.append('file', file)
    try { setReview(await api('/imports', { method: 'POST', form })) } catch (e) { toast(errorText(t, e)) } finally { setUploading(false) }
  }

  const loadDemo = async () => {
    setBusy(true)
    try {
      await api('/demo/load', { method: 'POST' })
      await load()
      nav('/today')
    } catch (e) { toast(errorText(t, e)) } finally { setBusy(false) }
  }

  if (!st) return <Spinner />
  const pct = Math.round((st.progress.done / st.progress.total) * 100)
  const items = st.items.filter((i) => !i.key.startsWith('records:'))
  const recs = st.items.filter((i) => i.key.startsWith('records:'))

  return (
    <div className="grid-main">
      <section className="stack">
        <div>
          <div className="eyebrow">{t('nav_setup')}</div>
          <h1 className="h1 mt-1">{t('setup_title')}</h1>
        </div>

        <div className="card" style={{ padding: '22px 24px', minHeight: 420, display: 'flex', flexDirection: 'column' }}>
          <div className="chat grow" aria-live="polite">
            {st.messages.map((m, i) => (
              <div key={i} className={`msg ${m.role === 'assistant' ? 'board' : 'user'}`}>
                {m.meta?.skipped ? <span style={{ opacity: 0.8 }}>{t('skip')}</span> : m.content}
              </div>
            ))}
            {st.pending_confirmation && (
              <div className="card quiet" style={{ padding: 16, maxWidth: 460 }}>
                <div className="eyebrow">{t('confirm_title')}</div>
                <div className="mt-1"><span className="muted">{t(`key_${st.pending_confirmation.key}`)}:</span> <b>{st.pending_confirmation.display}</b></div>
                <div className="row mt-2">
                  <button className="btn sm sage" disabled={busy} onClick={() => call('/onboarding/confirm', { key: st.pending_confirmation.key, accept: true })}>
                    <Check size={14} /> {t('yes_correct')}</button>
                  <button className="btn sm secondary" disabled={busy} onClick={() => call('/onboarding/confirm', { key: st.pending_confirmation.key, accept: false })}>
                    {t('no_change')}</button>
                </div>
              </div>
            )}
            {busy && <div className="msg assistant"><span className="typing"><i /><i /><i /></span></div>}
            <div ref={endRef} />
          </div>

          {q && q.kind !== 'files' && !st.pending_confirmation && (
            <div className="stack-sm mt-3">
              {q.options?.length > 0 && (
                <>
                  <div className="suggest">
                    {q.options.map((o) => (
                      <button key={o.value} disabled={o.disabled || busy} className={multi.includes(o.value) ? 'on' : ''}
                        onClick={() => (q.multi ? setMulti((m) => (m.includes(o.value) ? m.filter((x) => x !== o.value) : [...m, o.value]))
                          : call('/onboarding/answer', { key: q.key, values: [o.value] }))}>
                        {o.label}
                      </button>
                    ))}
                  </div>
                  {q.multi && <div className="tiny muted">{t('choose_several')}</div>}
                </>
              )}
              <form className="composer" onSubmit={sendText}>
                <textarea rows={1} value={text} placeholder={q.example || t('type_answer')} onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) sendText(e) }} aria-label={t('type_answer')} />
                <button type="button" className="btn ghost sm" onClick={() => call('/onboarding/skip', { key: q.key })} disabled={busy}>{t('skip')}</button>
                <button className="btn sm" disabled={busy || (!text.trim() && !(q.multi && multi.length))}><Send size={14} /> {t('send')}</button>
              </form>
            </div>
          )}

          {(q?.kind === 'files' || st.complete) && (
            <div className="stack-sm mt-3">
              <label className={`dropzone ${over ? 'over' : ''}`}
                onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
                onDrop={(e) => { e.preventDefault(); setOver(false); upload(e.dataTransfer.files[0]) }}>
                <input ref={fileRef} type="file" accept=".csv,.xlsx" hidden onChange={(e) => { upload(e.target.files[0]); e.target.value = '' }} />
                {uploading ? <div className="row" style={{ justifyContent: 'center' }}><Spinner /> {t('uploading')}</div> : (
                  <>
                    <FileUp size={26} color="var(--wine-700)" />
                    <div className="mt-1"><b>{t('drop_here')}</b></div>
                    <div className="small muted">{t('drop_formats')}</div>
                  </>
                )}
              </label>
              {st.complete && <button className="btn" onClick={() => nav('/today')}>{t('go_today')}</button>}
            </div>
          )}
        </div>
      </section>

      <aside className="stack">
        <div className="card card-pad">
          <div className="row between">
            <div className="h3">{t('checklist')}</div>
            <span className="small muted">{t('progress', { done: st.progress.done, total: st.progress.total })}</span>
          </div>
          <div className="meter mt-2"><i style={{ width: `${pct}%` }} /></div>
          <ul className="list checklist mt-2" style={{ marginLeft: -20, marginRight: -20 }}>
            {items.map((i) => (
              <li key={i.key} style={{ padding: '7px 20px' }}>
                <span className={`check ${i.status === 'confirmed' ? 'done' : i.status === 'skipped' ? 'skip' : i.status === 'awaiting_confirmation' ? 'wait' : ''}`}>
                  {i.status === 'confirmed' && <Check size={11} />}</span>
                <div className="grow">
                  <div>{t(`key_${i.key}`)} {!i.required && <span className="tiny muted">({t('optional')})</span>}</div>
                  {i.display && <div className="tiny muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{i.display}</div>}
                </div>
                {i.status === 'skipped' && (
                  <button className="btn ghost sm" onClick={() => call('/onboarding/reopen', { key: i.key })}>{t('answer_now')}</button>
                )}
              </li>
            ))}
          </ul>
          <div className="eyebrow mt-3">{t('records_title')}</div>
          <ul className="list checklist mt-1" style={{ marginLeft: -20, marginRight: -20 }}>
            {recs.map((i) => (
              <li key={i.key} style={{ padding: '6px 20px' }}>
                <span className={`check ${i.status === 'confirmed' ? 'done' : ''}`}>{i.status === 'confirmed' && <Check size={11} />}</span>
                <span className="grow">{t(`cat_${i.key.split(':')[1]}`)}</span>
                <span className="tiny muted">{i.required ? t('required') : t('optional')}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card card-pad stack-sm">
          <div className="row"><Sparkles size={16} color="var(--wine-700)" /><div className="h3">{t('use_demo')}</div><Badge tone="watch">{t('demo_data')}</Badge></div>
          <div className="small muted">{t('demo_explain')}</div>
          <div className="row wrap mt-1">
            <button className="btn sm" onClick={loadDemo} disabled={busy}>{busy ? <Spinner /> : null}{t('use_demo')}</button>
            <button className="btn sm secondary" onClick={() => download('/demo/sample-workbook', 'Shakti_Polypack_records_DEMO.xlsx')}>
              <Download size={14} /> {t('download_sample')}</button>
          </div>
        </div>
      </aside>

      {review && <ImportReview initial={review} onClose={() => setReview(null)} onDone={() => { setReview(null); load() }} />}
    </div>
  )
}
