import { CalendarClock, Lightbulb, RotateCcw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import { day, inr } from '../format.js'
import { useT } from '../i18n.jsx'
import { Badge, DemoFlag, Empty, Spinner, errorText, useToast } from '../components/ui.jsx'
import { optionName } from './Today.jsx'

const TONE = { accept: 'ok', modify: 'info', defer: 'watch', reject: 'risk' }

export default function Decisions() {
  const { t, lang } = useT()
  const toast = useToast()
  const nav = useNavigate()
  const [list, setList] = useState(null)
  const [prefs, setPrefs] = useState([])
  const [filter, setFilter] = useState('')
  const [outcomeFor, setOutcomeFor] = useState(null)

  const load = () => {
    api(`/decisions${filter ? `?choice=${filter}` : ''}`).then(setList)
    api('/preferences').then(setPrefs)
  }
  useEffect(load, [filter])

  const setPref = async (p, state) => {
    try { await api(`/preferences/${p.id}`, { method: 'POST', body: { state } }); load() } catch (e) { toast(errorText(t, e)) }
  }

  if (!list) return <Spinner />
  return (
    <div className="grid-main">
      <section className="stack">
        <div>
          <h1 className="h1">{t('dec_title')}</h1>
          <p className="lede mt-1">{t('dec_sub')}</p>
        </div>
        <div className="seg" style={{ width: 'fit-content' }}>
          {['', 'accept', 'modify', 'defer', 'reject'].map((c) => (
            <button key={c} className={filter === c ? 'on' : ''} onClick={() => setFilter(c)}>{c ? t(`ch_${c}`) : t('f_all')}</button>
          ))}
        </div>
        {list.length === 0 && <div className="card"><Empty>{t('no_decisions')}</Empty></div>}
        {list.map((d) => (
          <article key={d.id} className="card card-pad stack-sm">
            <div className="row between wrap">
              <div className="row wrap" style={{ gap: 8 }}>
                <Badge tone={TONE[d.choice]}>{t(`ch_${d.choice}`)}</Badge>
                {d.synthetic && <><DemoFlag /><span className="tiny muted">{t('earlier_demo')}</span></>}
              </div>
              <span className="small muted">{day(d.created_at, lang, true)}</span>
            </div>
            <div className="h3" style={{ fontSize: 16 }}>{d.title}</div>
            <div className="grid-2 small" style={{ gap: 8 }}>
              {d.option_type && <div><span className="muted">{t('you_chose')}:</span> <b>{d.option?.type ? optionName(t, d.option) : t(`opt_${d.option_type}`)}</b>
                {d.option?.total_cost ? <span className="muted"> · {inr(d.option.total_cost, lang)}</span> : null}</div>}
              {d.recommended_key && d.recommended_key !== d.option_key && <div><span className="muted">{t('recommended_was')}:</span> {d.recommended_key.replace('buy_now_', `${t('opt_buy_now')} `).replace('split', t('opt_split')).replace('wait_review', t('opt_wait_review'))}</div>}
            </div>
            {d.reason && <div className="small"><span className="muted">{t('reason_label')}:</span> {d.reason}</div>}
            {d.modification && <div className="small"><span className="muted">{t('change_label')}:</span> {d.modification}</div>}
            {d.review_date && (
              <div className="row small"><CalendarClock size={14} /> {t('review_on', { date: day(d.review_date, lang) })}
                {d.impact_id && <button className="btn ghost sm" onClick={async () => { await api(`/decisions/${d.id}/reopen`, { method: 'POST' }); nav(`/impact/${d.impact_id}`) }}>{t('review_now')}</button>}
              </div>
            )}
            {d.expected_outcome && <div className="small"><span className="muted">{t('expected')}:</span> {d.expected_outcome}</div>}
            {d.actual_outcome ? (
              <div className="card quiet small" style={{ padding: 12 }}>
                <span className="muted">{t('actual')}:</span> {d.actual_outcome}
                {d.outcome_better_alternative && <div className="mt-1"><span className="muted">{t('better')}</span> {d.outcome_better_alternative}</div>}
              </div>
            ) : d.choice !== 'defer' && (
              outcomeFor === d.id
                ? <OutcomeForm d={d} onDone={() => { setOutcomeFor(null); load() }} onCancel={() => setOutcomeFor(null)} />
                : <button className="btn ghost sm" style={{ width: 'fit-content' }} onClick={() => setOutcomeFor(d.id)}>{t('add_outcome')}</button>
            )}
            {d.impact_id && <button className="btn ghost sm" style={{ width: 'fit-content' }} onClick={() => nav(`/impact/${d.impact_id}`)}>{t('open')}</button>}
          </article>
        ))}
      </section>

      <aside className="card card-pad stack-sm" style={{ position: 'sticky', top: 80 }}>
        <div className="row"><Lightbulb size={17} color="var(--wine-700)" /><div className="h3">{t('prefs_title')}</div></div>
        <div className="small muted">{t('prefs_sub')}</div>
        {prefs.length === 0 && <div className="small muted mt-2">{t('no_prefs')}</div>}
        {prefs.map((p) => (
          <div key={p.id} className="card quiet" style={{ padding: 14 }}>
            <div className="row between"><Badge tone={p.state === 'confirmed' ? 'ok' : p.state === 'proposed' ? 'watch' : ''}>{t(`pref_${p.state}`)}</Badge>
              <span className="tiny muted">{t('pref_based', { n: p.evidence_count })}</span></div>
            <div className="mt-2">{t(`pref_${p.key}`)}</div>
            {p.state !== 'confirmed' && <div className="row mt-2">
              <button className="btn sm sage" onClick={() => setPref(p, 'confirmed')}>{t('pref_confirm')}</button>
              {p.state !== 'dismissed' && <button className="btn sm secondary" onClick={() => setPref(p, 'dismissed')}>{t('pref_dismiss')}</button>}
            </div>}
            {p.state === 'confirmed' && <button className="btn ghost sm mt-1" onClick={() => setPref(p, 'dismissed')}>{t('pref_dismiss')}</button>}
          </div>
        ))}
        {prefs.length > 0 && <button className="btn ghost sm" style={{ width: 'fit-content' }} onClick={async () => { await api('/preferences/reset', { method: 'POST' }); load() }}>
          <RotateCcw size={14} /> {t('pref_reset')}</button>}
      </aside>
    </div>
  )
}

function OutcomeForm({ d, onDone, onCancel }) {
  const { t } = useT()
  const [actual, setActual] = useState('')
  const [better, setBetter] = useState('')
  return (
    <div className="stack-sm">
      <div className="field"><label>{t('actual')}</label><textarea className="textarea" value={actual} onChange={(e) => setActual(e.target.value)} /></div>
      <div className="field"><label>{t('better')}</label><textarea className="textarea" value={better} onChange={(e) => setBetter(e.target.value)} /></div>
      <div className="row">
        <button className="btn sm" disabled={!actual.trim()} onClick={async () => { await api(`/decisions/${d.id}/outcome`, { method: 'POST', body: { actual_outcome: actual, better_alternative: better } }); onDone() }}>{t('save')}</button>
        <button className="btn ghost sm" onClick={onCancel}>{t('cancel')}</button>
      </div>
    </div>
  )
}
