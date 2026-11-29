import { AlertTriangle, ArrowLeft, Calculator, CheckCircle2, Copy, Info, ShieldCheck, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api.js'
import { day, days, inr, inrFull, qty } from '../format.js'
import { useT } from '../i18n.jsx'
import Evidence from '../components/Evidence.jsx'
import { Badge, DemoFlag, Drawer, Label, Modal, Spinner, Verification, errorText, useToast } from '../components/ui.jsx'
import { optionName } from './Today.jsx'

export default function ImpactPage() {
  const { id } = useParams()
  const { t, lang } = useT()
  const toast = useToast()
  const [imp, setImp] = useState(null)
  const [explain, setExplain] = useState(null)
  const [showCalc, setShowCalc] = useState(false)
  const [evidence, setEvidence] = useState(false)
  const [deciding, setDeciding] = useState(null)
  const [saved, setSaved] = useState(null)

  const load = () => api(`/impacts/${id}`).then(setImp)
  useEffect(() => { setImp(null); setExplain(null); setSaved(null); load() }, [id])
  useEffect(() => {
    if (!imp || imp.stock_cover_days === null) return
    setExplain(null)
    api(`/impacts/${id}/explain`).then(setExplain).catch(() => setExplain({ text: '', source: 'none' }))
  }, [imp?.id, lang])

  if (!imp) return <Spinner />
  const d = imp.data
  const a = d.analysis
  const decided = imp.status === 'decided' || imp.status === 'deferred'

  return (
    <div className="stack" style={{ gap: 22 }}>
      <Link to="/today" className="small row" style={{ width: 'fit-content' }}><ArrowLeft size={14} /> {t('back_today')}</Link>

      <header>
        <div className="row wrap" style={{ gap: 8 }}>
          {imp.scenario ? <Label kind="scenario" /> : d.events.map((e) => <Verification key={e.event_id} status={e.verification_status} />)}
          {d.events.some((e) => e.synthetic) && <DemoFlag />}
        </div>
        <h1 className="h1 mt-2">{a.material_name}</h1>
        <div className="stack-sm mt-2">
          {d.events.map((e) => (
            <div key={e.event_id} className="lede" style={{ fontSize: 15.5 }}>
              <b>{(lang === 'hi' && e.title_hi) || e.title}.</b> <span className="muted">{(lang === 'hi' && e.summary_hi) || e.summary}</span>
            </div>
          ))}
          {imp.scenario && (
            <div className="card quiet row-top" style={{ padding: 14 }}>
              <AlertTriangle size={17} color="var(--coral-700)" style={{ flex: 'none', marginTop: 2 }} />
              <div><b>{t('scenario_banner')}</b><div className="small muted mt-1">“{d.observation?.text}”</div></div>
            </div>
          )}
        </div>
      </header>

      <section className="card">
        <div className="kpis">
          <Fact label={t('cover_now')} v={t('lasts', { d: days(a.stock_cover_days) })} sub={`${t('until', { date: day(a.stockout_date, lang) })}${d.baseline?.stock_cover_days !== null && d.baseline?.stock_cover_days !== a.stock_cover_days ? ' · ' + t('without_event', { d: days(d.baseline.stock_cover_days) }) : ''}`} label2="forecast" />
          <Fact label={t('stops')} v={t('days_n', { n: days(a.shortfall_days) })} sub={a.shortfall_days ? `${qty(a.gap_qty, a.unit)} ${t('step_gap_qty').toLowerCase()}` : t('all_good')} label2="forecast" tone={a.shortfall_days ? 'risk' : ''} />
          <Fact label={t('orders_risk')} v={inr(a.order_value_exposed, lang)} sub={a.exposed_order_refs.join(', ') || t('none')} label2="forecast" tone={a.order_value_exposed ? 'risk' : ''} />
          <Fact label={t('extra_later')} v={a.extra_cost_buying_later !== null ? inr(a.extra_cost_buying_later, lang) : '—'} sub={a.price_effective ? t('effective', { date: day(a.price_effective, lang) }) : ''} label2={a.extra_cost_buying_later !== null ? 'forecast' : null} />
        </div>
        <div className="card-sep row wrap" style={{ padding: '12px 20px', gap: 8 }}>
          <button className="btn ghost sm" onClick={() => setShowCalc((x) => !x)}><Calculator size={15} /> {showCalc ? t('hide_calc') : t('see_calc')}</button>
          <button className="btn ghost sm" onClick={() => setEvidence(true)}><ShieldCheck size={15} /> {t('how_sure')}</button>
        </div>
        {showCalc && <Calculation a={a} />}
      </section>

      {a.stock_cover_days !== null && (
        <section className="card card-pad">
          <div className="row"><Sparkles size={16} color="var(--wine-700)" /><div className="h3">{t('explain_title')}</div></div>
          {explain ? (
            <>
              <p className="mt-2" style={{ marginBottom: 6, fontSize: 15.5 }}>{explain.text}</p>
              <div className="tiny muted">{explain.source === 'llm' ? t('explain_llm') : t('explain_template')}</div>
            </>
          ) : <div className="row mt-2 small muted"><Spinner /> {t('thinking')}</div>}
        </section>
      )}

      <section className="stack">
        <div className="row between">
          <h2 className="h2">{t('your_options')}</h2>
          {decided && <Badge tone="ok"><CheckCircle2 size={13} /> {t('decided_already')}</Badge>}
        </div>
        {d.provisional && <div className="card quiet row small" style={{ padding: 12 }}><Info size={15} /> {t('provisional')}</div>}
        {d.options.map((o) => <OptionCard key={o.key} o={o} recommended={d.recommended === o.key} onDecide={(choice) => setDeciding({ option: o, choice })} />)}
        {!decided && (
          <div className="row">
            <button className="btn ghost sm" onClick={() => setDeciding({ option: null, choice: 'defer' })}>{t('d_defer')}</button>
            <button className="btn ghost sm" onClick={() => setDeciding({ option: null, choice: 'reject' })}>{t('d_reject')}</button>
          </div>
        )}
      </section>

      {saved && (
        <section className="card card-pad stack-sm" style={{ borderColor: 'var(--sage-500)' }}>
          <div className="row"><CheckCircle2 color="var(--sage-700)" /><b>{t('decision_saved')}</b></div>
          {saved.expected_outcome && <div className="small"><span className="muted">{t('expected')}:</span> {saved.expected_outcome}</div>}
          {saved.draft && (
            <div className="mt-1">
              <div className="row between"><div className="eyebrow">{t('draft_title')}</div>
                <button className="btn ghost sm" onClick={() => { navigator.clipboard?.writeText(saved.draft); toast(t('copied')) }}><Copy size={14} /> {t('copy')}</button></div>
              <pre className="card quiet small" style={{ padding: 14, whiteSpace: 'pre-wrap', fontFamily: 'inherit', margin: '6px 0 0' }}>{saved.draft}</pre>
            </div>
          )}
        </section>
      )}

      {evidence && <Drawer title={t('evidence')} onClose={() => setEvidence(false)} icon={<ShieldCheck size={18} />}><Evidence data={d} /></Drawer>}
      {deciding && (
        <DecideModal imp={imp} deciding={deciding} onClose={() => setDeciding(null)}
          onSaved={(dec) => { setDeciding(null); setSaved(dec); load() }} onError={(e) => toast(errorText(t, e))} />
      )}
    </div>
  )
}

function Fact({ label, v, sub, label2, tone }) {
  return (
    <div className="kpi">
      <div className="row between"><div className="eyebrow">{label}</div><Label kind={label2} /></div>
      <div className="v num" style={{ color: tone === 'risk' ? 'var(--coral-700)' : undefined }}>{v}</div>
      <div className="s">{sub}</div>
    </div>
  )
}

function Calculation({ a }) {
  const { t, lang } = useT()
  const fmt = (id, v) => {
    if (v === null || v === undefined) return '—'
    if (['order_value_exposed', 'extra_cost_later'].includes(id)) return inrFull(v)
    if (id === 'stockout_date') return day(v, lang, true)
    if (['avg_daily', 'usable_stock', 'gap_qty'].includes(id)) return qty(v, a.unit)
    return days(v)
  }
  const fmtIn = (k, v) => {
    if (Array.isArray(v)) return v.join(', ') || '—'
    if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) return day(v, lang)
    if (typeof v === 'number') return qty(v)
    return String(v ?? '—')
  }
  return (
    <div className="card-sep" style={{ padding: '16px 20px 20px' }}>
      <div className="calc">
        {a.steps.map((s) => (
          <div key={s.id} className="calc-step">
            <div>
              <b>{t(`step_${s.id}`)}</b> <Label kind={s.label} />
              <div><code>= {s.formula}</code></div>
              <div className="tiny muted">{Object.entries(s.inputs).map(([k, v]) => `${k.replaceAll('_', ' ')}: ${fmtIn(k, v)}`).join(' · ')}</div>
            </div>
            <div className="num" style={{ fontWeight: 650, alignSelf: 'center' }}>{fmt(s.id, s.result)}</div>
          </div>
        ))}
      </div>

      {(a.deliveries_counted.length > 0 || a.deliveries_not_counted.length > 0) && (
        <>
          <div className="eyebrow mt-3">{t('deliveries')}</div>
          <ul className="list compact card flat mt-1">
            {[...a.deliveries_counted.map((x) => ({ ...x, counted: true })), ...a.deliveries_not_counted].map((x) => (
              <li key={x.ref} className="row between small">
                <div>{x.ref} · {qty(x.quantity, a.unit)} · {x.supplier_name} · {day(x.expected_date, lang)}
                  {x.delay_days ? <span className="muted"> · {t('delayed_by', { d: x.delay_days })}</span> : null}
                  {x.reason && <span className="muted"> · {t(`r_${x.reason}`)}</span>}</div>
                <Badge tone={x.counted ? 'ok' : 'risk'}>{x.counted ? t('counted') : t('not_counted')}</Badge>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="eyebrow mt-3">{t('orders_affected')}</div>
      <div className="tbl-wrap card flat mt-1">
        <table className="tbl">
          <thead><tr><th>{t('c_order')}</th><th>{t('c_customer')}</th><th>{t('c_product')}</th><th>{t('c_due')}</th><th className="r">{t('c_value')}</th><th className="r">{t('stops')}</th></tr></thead>
          <tbody>
            {a.orders.map((o) => (
              <tr key={o.ref}>
                <td>{o.ref}</td><td>{o.customer}</td><td className="small">{o.product_name}</td><td>{day(o.due_date, lang)}</td>
                <td className="r num">{inr(o.value, lang)}</td>
                <td className="r">{o.units_short ? <Badge tone="risk">{t('units_short', { n: qty(o.units_short) })}</Badge> : <span className="muted small">{t('on_time')}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function OptionCard({ o, recommended, onDecide }) {
  const { t, lang } = useT()
  const desc = {
    do_nothing: t('optd_do_nothing'),
    buy_now: t('optd_buy_now', { supplier: o.suppliers?.[0]?.name }),
    split: t('optd_split', { n: o.suppliers?.length }),
    wait_review: t('optd_wait_review', { date: day(o.review_date, lang) }),
  }[o.type]
  const reason = (r) => t(`rs_${r.code}`, { date: day(r.date, lang), days: days(r.days), value: inr(r.value, lang) })
  const bad = o.type === 'do_nothing' && !o.avoids_stockout
  return (
    <article className={`option ${recommended ? 'top' : ''} ${bad ? 'bad' : ''}`}>
      <div className="row-top">
        <span className="rank">{o.rank}</span>
        <div className="grow">
          <div className="row wrap" style={{ gap: 8 }}>
            <b style={{ fontSize: 16 }}>{optionName(t, o)}</b>
            {recommended && <Badge tone="wine">{t('recommended')}</Badge>}
            <Badge tone={o.risk === 'low' ? 'ok' : o.risk === 'medium' ? 'watch' : 'risk'}>{t(`risk_${o.risk}`)}</Badge>
          </div>
          <div className="small muted mt-1">{desc}</div>
          {o.suppliers?.length > 1 && (
            <ul className="small mt-1" style={{ margin: '6px 0 0', paddingLeft: 18 }}>
              {o.suppliers.map((s) => <li key={s.code}>{s.name} ({s.city}): {qty(s.quantity, o.unit)} × ₹{s.price} = {inr(s.cost, lang)}</li>)}
            </ul>
          )}
          <div className="facts">
            {o.type === 'do_nothing' ? (
              <>
                <F k={t('opt_stopped')} v={t('days_n', { n: days(o.consequences.shortfall_days) })} />
                <F k={t('opt_at_risk')} v={inr(o.consequences.order_value_exposed, lang)} />
                <F k={t('opt_extra')} v={inr(o.extra_cost_vs_usual, lang)} l={o.labels.extra_cost_vs_usual} />
                <F k={t('opt_cash')} v={inr(0, lang)} />
              </>
            ) : o.type === 'wait_review' ? (
              <>
                <F k={t('opt_cash')} v={inr(0, lang)} />
                <F k={t('opt_review')} v={day(o.review_date, lang)} />
                <F k={t('opt_latest')} v={day(o.latest_safe_order_date, lang)} l="forecast" />
                <F k={t('opt_total')} v={inr(o.total_cost, lang)} l={o.labels.total_cost} />
              </>
            ) : (
              <>
                <F k={t('opt_total')} v={inr(o.total_cost, lang)} l="confirmed" />
                <F k={t('opt_extra')} v={inr(o.extra_cost_vs_usual, lang)} />
                <F k={t('opt_cash')} v={inr(o.cash_today, lang)} />
                <F k={t('opt_arrives')} v={day(o.arrival_date, lang)} />
              </>
            )}
          </div>
          {(o.reasons.length > 0 || o.blockers.length > 0) && (
            <ul className="small mt-2" style={{ margin: '10px 0 0', paddingLeft: 18 }}>
              {o.reasons.map((r, i) => <li key={i}>{reason(r)}</li>)}
              {o.blockers.map((b, i) => <li key={`b${i}`} style={{ color: 'var(--coral-700)' }}>{t(`bl_${b.code}`, { need: inr(b.need, lang), have: inr(b.have, lang) })}</li>)}
            </ul>
          )}
          {o.assumptions.length > 0 && (
            <div className="tiny muted mt-2"><b>{t('assumptions')}:</b> {o.assumptions.map((x) => t(`as_${x}`)).join(' · ')}</div>
          )}
        </div>
        {o.type !== 'do_nothing' && (
          <div className="stack-sm" style={{ minWidth: 120 }}>
            <button className="btn sm" onClick={() => onDecide('accept')} disabled={!o.feasible}>{t('d_accept')}</button>
            <button className="btn secondary sm" onClick={() => onDecide('modify')}>{t('d_modify')}</button>
          </div>
        )}
      </div>
    </article>
  )
}

function F({ k, v, l }) {
  return <div className="fact"><div className="k">{k} {l && <Label kind={l} />}</div><div className="v num">{v}</div></div>
}

function DecideModal({ imp, deciding, onClose, onSaved, onError }) {
  const { t, lang } = useT()
  const [reason, setReason] = useState('')
  const [modification, setModification] = useState('')
  const [review, setReview] = useState(() => {
    const w = imp.data.options.find((o) => o.type === 'wait_review')
    return w?.review_date || ''
  })
  const [busy, setBusy] = useState(false)
  const { option, choice } = deciding
  const submit = async () => {
    setBusy(true)
    try {
      const r = await api(`/impacts/${imp.id}/decide`, {
        method: 'POST',
        body: { option_key: option?.key || null, choice, reason, modification, review_date: choice === 'defer' ? review : null },
      })
      onSaved(r)
    } catch (e) { onError(e) } finally { setBusy(false) }
  }
  return (
    <Modal title={t(`d_${choice}`) + (option ? ` · ${optionName(t, option)}` : '')} onClose={onClose}>
      <div className="stack">
        {option && option.total_cost !== null && option.type !== 'do_nothing' && (
          <div className="small"><span className="muted">{t('opt_total')}:</span> <b>{inr(option.total_cost, lang)}</b>{option.arrival_date && <> · {t('opt_arrives')} {day(option.arrival_date, lang)}</>}</div>
        )}
        {choice === 'modify' && (
          <div className="field"><label>{t('modification')}</label>
            <textarea className="textarea" value={modification} onChange={(e) => setModification(e.target.value)} /></div>
        )}
        {choice === 'defer' && (
          <div className="field"><label>{t('review_date')}</label>
            <input type="date" className="input" value={review} onChange={(e) => setReview(e.target.value)} /></div>
        )}
        <div className="field"><label>{t('reason')}</label>
          <textarea className="textarea" value={reason} onChange={(e) => setReason(e.target.value)} /></div>
        <p className="tiny muted mt-0">{t('help_4')}</p>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button className="btn ghost" onClick={onClose}>{t('cancel')}</button>
          <button className="btn" disabled={busy || (choice === 'defer' && !review) || (choice === 'modify' && !modification.trim())} onClick={submit}>
            {busy ? <Spinner /> : null} {t('record_decision')}</button>
        </div>
      </div>
    </Modal>
  )
}
