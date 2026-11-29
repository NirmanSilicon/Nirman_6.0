import { ArrowRight, ChevronDown, Cpu, Globe, Send, ShieldAlert } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, streamAsk } from '../api.js'
import { days, inr } from '../format.js'
import { useT } from '../i18n.jsx'
import { Badge, DemoFlag, Label, Spinner, errorText, useToast } from '../components/ui.jsx'

export default function Ask() {
  const { t } = useT()
  const toast = useToast()
  const [msgs, setMsgs] = useState([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [ai, setAi] = useState(null)
  const endRef = useRef(null)

  useEffect(() => {
    api('/ask/history').then((h) => setMsgs(h.map((m) => ({ role: m.role, content: m.content, meta: m.meta || {} }))))
    api('/ai/status').then(setAi).catch(() => setAi({ state: 'offline' }))
  }, [])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [msgs])

  const ask = async (q) => {
    const question = (q ?? text).trim()
    if (!question || busy) return
    setText('')
    setBusy(true)
    setMsgs((m) => [...m, { role: 'user', content: question, meta: {} }, { role: 'assistant', content: '', meta: {}, streaming: true }])
    const patch = (fn) => setMsgs((m) => { const c = [...m]; c[c.length - 1] = fn(c[c.length - 1]); return c })
    try {
      await streamAsk(question, (ev) => {
        if (ev.type === 'meta') patch((x) => ({ ...x, meta: { ...x.meta, intent: ev.intent, card: ev.card, facts: ev.facts, proposal: ev.proposal } }))
        else if (ev.type === 'token') patch((x) => ({ ...x, content: x.content + ev.text }))
        else if (ev.type === 'replace') patch((x) => ({ ...x, content: ev.text, meta: { ...x.meta, replaced: ev.reason } }))
        else if (ev.type === 'done') patch((x) => ({ ...x, streaming: false, meta: { ...x.meta, source: ev.source } }))
        else if (ev.type === 'error') patch((x) => ({ ...x, streaming: false, content: t('ask_error') }))
      })
    } catch (e) {
      patch((x) => ({ ...x, streaming: false, content: errorText(t, e) }))
    } finally {
      setBusy(false)
    }
  }

  const decideSearch = async (idx, id, approve) => {
    try {
      const r = await api(`/ask/search/${id}`, { method: 'POST', body: { approve } })
      setMsgs((m) => m.map((x, i) => (i === idx ? { ...x, meta: { ...x.meta, proposalDone: r.status } } : x)).concat([
        { role: 'assistant', content: `search:${r.status}`, meta: { search: r } },
      ]))
    } catch (e) { toast(errorText(t, e)) }
  }

  const suggestions = [1, 2, 3, 4, 5, 6].map((i) => t(`ask_s${i}`))

  return (
    <div className="stack" style={{ maxWidth: 860, gap: 18 }}>
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div><h1 className="h1">{t('ask_title')}</h1><p className="lede mt-1" style={{ marginBottom: 0 }}>{t('ask_sub')}</p></div>
        <Badge tone={ai?.state === 'ready' ? 'ok' : ai?.state === 'model_missing' ? 'watch' : ''}>
          <Cpu size={13} /> {ai?.state === 'ready' ? `${t('ai_ready')} · ${ai.model}` : ai?.state === 'model_missing' ? t('ai_model_missing') : t('ai_offline')}
        </Badge>
      </div>

      <div className="chat" aria-live="polite">
        {msgs.map((m, i) => (m.role === 'user'
          ? <div key={i} className="msg user">{m.content}</div>
          : <AssistantMsg key={i} m={m} onSearch={(id, ok) => decideSearch(i, id, ok)} />))}
        <div ref={endRef} />
      </div>

      {msgs.length === 0 && (
        <div className="suggest">{suggestions.map((s) => <button key={s} onClick={() => ask(s)}>{s}</button>)}</div>
      )}

      <div style={{ position: 'sticky', bottom: 16 }}>
        {msgs.length > 0 && <div className="suggest" style={{ marginBottom: 8 }}>{suggestions.slice(0, 4).map((s) => <button key={s} onClick={() => ask(s)} disabled={busy}>{s}</button>)}</div>}
        <form className="composer" onSubmit={(e) => { e.preventDefault(); ask() }}>
          <textarea rows={1} value={text} placeholder={t('ask_placeholder')} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask() } }} aria-label={t('ask_placeholder')} />
          <button className="btn sm" disabled={busy || !text.trim()}>{busy ? <Spinner /> : <Send size={14} />} {t('send')}</button>
        </form>
      </div>
    </div>
  )
}

function AssistantMsg({ m, onSearch }) {
  const { t, lang } = useT()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const meta = m.meta || {}

  if (meta.search) {
    const s = meta.search
    if (s.status === 'declined') return <div className="msg assistant small">{t('search_declined')}</div>
    if (s.status === 'failed') return <div className="msg assistant small">{t('search_failed')}</div>
    return (
      <div className="msg assistant" style={{ maxWidth: '88%' }}>
        <div className="row"><Globe size={15} /><b className="small">{t('search_results')}</b><DemoFlag /></div>
        <ul className="small" style={{ margin: '8px 0 0', paddingLeft: 18 }}>
          {s.results.map((r, i) => <li key={i}>{r.kind === 'news' ? r.title : `${r.name}, ${r.city} (${r.state}): ${r.note}`}</li>)}
        </ul>
      </div>
    )
  }

  const card = meta.card || {}
  return (
    <div className="msg assistant" style={{ maxWidth: '88%' }}>
      {m.content || (m.streaming ? <span className="typing"><i /><i /><i /></span> : null)}
      {meta.replaced === 'numbers_not_in_facts' && <div className="tiny muted mt-1">{t('replaced_note')}</div>}

      {card.kind === 'material' && card.impact_id && !m.streaming && (
        <div className="mt-2"><button className="btn sm secondary" onClick={() => nav(`/impact/${card.impact_id}`)}>{t('open_alert')} <ArrowRight size={14} /></button></div>
      )}
      {card.kind === 'scenario' && !m.streaming && (
        <div className="stack-sm mt-2">
          <div><Label kind="unverified" /> <Label kind="scenario" /></div>
          {card.impacts.map((i) => (
            <div key={i.impact_id} className="card quiet row between" style={{ padding: 10 }}>
              <span className="small"><b>{i.material}</b> · {t('stops')}: {t('days_n', { n: days(i.shortfall_days) })} · {inr(i.order_value_exposed, lang)}</span>
              <button className="btn sm secondary" onClick={() => nav(`/impact/${i.impact_id}`)}>{t('open_scenario')}</button>
            </div>
          ))}
        </div>
      )}
      {meta.proposal && !meta.proposalDone && !m.streaming && (
        <div className="card quiet mt-2" style={{ padding: 14, whiteSpace: 'normal' }}>
          <div className="row"><ShieldAlert size={16} color="var(--coral-700)" /><b>{t('search_title')}</b></div>
          <div className="small mt-2">{t('search_fields')}</div>
          <ul className="small" style={{ margin: '4px 0', paddingLeft: 18 }}>
            {Object.entries(meta.proposal.fields).map(([k, v]) => <li key={k}><span className="muted">{t(`sf_${k}`)}:</span> <b>{v}</b></li>)}
          </ul>
          <div className="tiny muted">{t('search_risk')}</div>
          <div className="row mt-2">
            <button className="btn sm" onClick={() => onSearch(meta.proposal.id, true)}>{t('approve_send')}</button>
            <button className="btn sm secondary" onClick={() => onSearch(meta.proposal.id, false)}>{t('decline')}</button>
          </div>
        </div>
      )}

      {meta.facts?.length > 0 && !m.streaming && meta.intent !== 'general' && meta.intent !== 'targeted_search' && (
        <div className="mt-2" style={{ whiteSpace: 'normal' }}>
          <button className="btn ghost sm" style={{ padding: '2px 6px', marginLeft: -6 }} onClick={() => setOpen((x) => !x)}>
            <ChevronDown size={14} style={{ transform: open ? 'rotate(180deg)' : 'none' }} />
            <span className="tiny">{meta.source === 'llm' ? t('ai_answer') : t('template_answer')} · {t('facts_used')}</span>
          </button>
          {open && <ul className="tiny muted" style={{ margin: '4px 0 0', paddingLeft: 18 }}>{meta.facts.map((f, i) => <li key={i}>{f}</li>)}</ul>}
        </div>
      )}
    </div>
  )
}
