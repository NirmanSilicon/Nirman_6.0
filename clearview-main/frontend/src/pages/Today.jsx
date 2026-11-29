import { ArrowRight, Bell, CalendarClock, CheckCircle2, Factory, FileUp, Newspaper, ShieldCheck, Truck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import { dateTime, day, days, inr, qty } from '../format.js'
import { useT } from '../i18n.jsx'
import Evidence from '../components/Evidence.jsx'
import { Badge, DemoFlag, Drawer, Empty, Meter, Spinner, StatusBadge, Verification } from '../components/ui.jsx'

export function optionName(t, o) {
  if (o.type === 'buy_now') return `${t('opt_buy_now')} · ${o.suppliers?.[0]?.name || ''}`.trim()
  return t(`opt_${o.type}`)
}

export default function Today() {
  const { t, lang } = useT()
  const nav = useNavigate()
  const [d, setD] = useState(null)
  const [evidence, setEvidence] = useState(null)

  useEffect(() => { api('/today').then(setD) }, [])
  if (!d) return <Spinner />

  const p = d.priority
  const name = d.business.owner_name || ''
  const openEvidence = async (id) => setEvidence(await api(`/impacts/${id}`))
  const routed = d.feed?.coverage?.items_published ?? 0

  return (
    <div className="stack" style={{ gap: 22 }}>
      <div className="page-head">
        <div>
          <h1 className="h1">{name ? t('namaste', { name }) : t('nav_today')}</h1>
          <p className="lede mt-1" style={{ marginBottom: 0 }}>{t('today_sub', { business: d.business.business_name || '' })}</p>
        </div>
        <div className="row small muted">{day(d.today, lang, true)} {d.feed?.coverage?.synthetic && <DemoFlag />}</div>
      </div>

      {!d.has_records && (
        <div className="card card-pad row between">
          <div className="row-top"><FileUp color="var(--wine-700)" />
            <div><div className="h3">{t('finish_setup')}</div><div className="small muted">{t('finish_setup_sub')}</div></div></div>
          <Link className="btn" to="/setup">{t('continue_setup')} <ArrowRight size={15} /></Link>
        </div>
      )}

      {p ? (
        <article className="alert-hero">
          <div className="top">
            <div className="row wrap" style={{ gap: 8 }}>
              <Badge tone="risk"><Bell size={13} /> {t('s_short')}</Badge>
              {p.events.map((e) => <Verification key={e.event_id} status={e.verification_status} />)}
            </div>
            <h2 className="h2 mt-2" style={{ fontSize: 24 }}>
              {t('means_short', { material: p.material_name, date: day(p.stockout_date, lang), days: days(p.shortfall_days), value: inr(p.order_value_exposed, lang) })}
            </h2>
          </div>
          <div className="parts">
            <div className="part">
              <h4>{t('what_happening')}</h4>
              <ul className="stack-sm small" style={{ margin: 0, paddingLeft: 16 }}>
                {p.events.map((e) => <li key={e.event_id}>{(lang === 'hi' && e.title_hi) || e.title}</li>)}
              </ul>
            </div>
            <div className="part">
              <h4>{t('what_means')}</h4>
              <div className="stack-sm small">
                <div className="row between"><span className="muted">{t('cover_now')}</span><b className="num">{t('lasts', { d: days(p.stock_cover_days) })}</b></div>
                {p.baseline_cover_days !== null && <div className="tiny muted">{t('without_event', { d: days(p.baseline_cover_days) })}</div>}
                <div className="row between"><span className="muted">{t('stops')}</span><b className="num">{t('days_n', { n: days(p.shortfall_days) })}</b></div>
                <div className="row between"><span className="muted">{t('orders_risk')}</span><b className="num">{inr(p.order_value_exposed, lang)}</b></div>
                {p.extra_cost_buying_later > 0 && <div className="row between"><span className="muted">{t('extra_later')}</span><b className="num">{inr(p.extra_cost_buying_later, lang)}</b></div>}
              </div>
            </div>
            <div className="part">
              <h4>{t('your_options')}</h4>
              <ol className="stack-sm small" style={{ margin: 0, paddingLeft: 18 }}>
                {p.options_brief.slice(0, 3).map((o) => (
                  <li key={o.key}>
                    {t(`opt_${o.type}`)}{o.key === p.recommended?.key && <> · <b style={{ color: 'var(--wine-700)' }}>{t('recommended')}</b></>}
                    <div className="tiny muted">{o.total_cost ? `${t('opt_total')} ${inr(o.total_cost, lang)}` : o.type === 'do_nothing' ? t('opt_stopped') : ''}</div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
          <div className="row" style={{ padding: '14px 26px 18px 30px', borderTop: '1px solid var(--line)' }}>
            <button className="btn" onClick={() => nav(`/impact/${p.id}`)}>{t('see_details')} <ArrowRight size={15} /></button>
            <button className="btn ghost" onClick={() => openEvidence(p.id)}><ShieldCheck size={15} /> {t('how_sure')}</button>
            {d.alerts.length > 1 && <span className="small muted" style={{ marginLeft: 'auto' }}>{t('more_n', { n: d.alerts.length - 1 })}</span>}
          </div>
        </article>
      ) : d.has_records && (
        <div className="card card-pad row">
          <CheckCircle2 color="var(--sage-700)" />
          <div><div className="h3">{t('no_alerts')}</div><div className="small muted">{t('no_alerts_sub', { n: routed })}</div></div>
        </div>
      )}

      {d.has_records && (
        <div className="card kpis">
          <Kpi label={t('kpi_orders')} v={d.kpis.open_orders} s={inr(d.kpis.open_orders_value, lang)} />
          <Kpi label={t('kpi_at_risk')} v={d.kpis.orders_at_risk} s={inr(d.kpis.orders_at_risk_value, lang)} tone={d.kpis.orders_at_risk ? 'risk' : ''} />
          <Kpi label={t('kpi_stock')} v={d.kpis.materials_short} s={t('of_n', { n: d.kpis.materials_total })} tone={d.kpis.materials_short ? 'risk' : ''} />
          <Kpi label={t('kpi_suppliers')} v={d.kpis.suppliers_affected} s={t('of_n', { n: d.kpis.suppliers_total })} tone={d.kpis.suppliers_affected ? 'risk' : ''} />
        </div>
      )}

      {d.has_records && (
        <div className="grid-main">
          <div className="stack">
            <section className="card">
              <div className="card-h"><div className="h3">{t('stock_status')}</div><Link className="small" to="/operations">{t('view_all')}</Link></div>
              <ul className="list">
                {d.materials.map((m) => {
                  const horizon = Math.max(m.stock_cover_days || 0, 30)
                  return (
                    <li key={m.code} className="clickable" onClick={() => nav(m.impact_id ? `/impact/${m.impact_id}` : '/operations')}>
                      <div className="row between">
                        <div><b>{m.name}</b> <span className="muted small">· {qty(m.on_hand, m.unit)}</span></div>
                        <StatusBadge status={m.status} />
                      </div>
                      <div className="row mt-1" style={{ gap: 14 }}>
                        <div className="grow"><Meter value={m.stock_cover_days ?? horizon} max={horizon} tone={m.status === 'short' ? 'risk' : m.status === 'watch' ? 'watch' : ''} /></div>
                        <span className="small num" style={{ minWidth: 150, textAlign: 'right' }}>
                          {m.stock_cover_days === null ? <span className="muted">{t('no_use')}</span>
                            : <>{t('lasts', { d: days(m.stock_cover_days) })} <span className="muted">· {t('until', { date: day(m.stockout_date, lang) })}</span></>}
                        </span>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>

            <section className="card">
              <div className="card-h"><div className="h3 row"><Factory size={16} /> {t('production_now')}</div></div>
              {d.production.length ? (
                <ul className="list">
                  {d.production.map((pl) => (
                    <li key={pl.ref} className="row between">
                      <div><b>{pl.product}</b><div className="small muted">{pl.line} · {qty(pl.quantity)} × {pl.unit} · {day(pl.start_date, lang)}–{day(pl.end_date, lang)}</div></div>
                      {pl.risk ? <Badge tone="risk">{pl.risk.material}</Badge> : <StatusBadge status="ok" />}
                    </li>
                  ))}
                </ul>
              ) : <Empty>—</Empty>}
            </section>

            {d.watching.length > 0 && (
              <section className="card">
                <div className="card-h"><div className="h3">{t('watching')}</div></div>
                <ul className="list">
                  {d.watching.map((w) => (
                    <li key={w.id} className="clickable" onClick={() => nav(`/impact/${w.id}`)}>
                      <div className="row between"><b>{w.material_name}</b><StatusBadge status="watch" /></div>
                      <div className="small muted">{w.events.map((e) => (lang === 'hi' && e.title_hi) || e.title).join(' · ')}</div>
                      <div className="small">{t('means_safe')} {t('lasts', { d: days(w.stock_cover_days) })}.</div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <div className="stack">
            <section className="card">
              <div className="card-h"><div className="h3">{t('pending')}</div></div>
              <ul className="list">
                {d.pending.map((a) => (
                  <li key={a.id} className="clickable row between" onClick={() => nav(`/impact/${a.id}`)}>
                    <div><b>{a.material_name}</b><div className="small muted">{inr(a.order_value_exposed, lang)} · {t('days_n', { n: days(a.shortfall_days) })}</div></div>
                    <ArrowRight size={15} />
                  </li>
                ))}
                {d.reviews_due.map((r) => (
                  <li key={`r${r.id}`} className="clickable row between" onClick={async () => { await api(`/decisions/${r.id}/reopen`, { method: 'POST' }); nav(`/impact/${r.impact_id}`) }}>
                    <div><Badge tone="watch"><CalendarClock size={12} /> {t('review_due')}</Badge><div className="small mt-1">{r.title}</div></div>
                    <ArrowRight size={15} />
                  </li>
                ))}
                {d.preferences_proposed.length > 0 && (
                  <li className="clickable small" onClick={() => nav('/decisions')}>{t('pref_suggested')}</li>
                )}
                {!d.pending.length && !d.reviews_due.length && !d.preferences_proposed.length && <li className="muted small">{t('no_pending')}</li>}
              </ul>
            </section>

            <section className="card">
              <div className="card-h"><div className="h3 row"><Truck size={16} /> {t('supplier_health')}</div></div>
              <ul className="list compact">
                {d.suppliers.map((s) => (
                  <li key={s.code} className="row between">
                    <div><div>{s.name}</div><div className="tiny muted">{s.city}, {s.state}</div></div>
                    <StatusBadge status={s.status} />
                  </li>
                ))}
              </ul>
            </section>

            {d.notices.length > 0 && (
              <section className="card">
                <div className="card-h"><div className="h3 row"><Newspaper size={16} /> {t('notices')}</div></div>
                <ul className="list">
                  {d.notices.map((n) => (
                    <li key={n.event_id}>
                      <div className="row-top between"><b className="small">{(lang === 'hi' && n.title_hi) || n.title}</b><Verification status={n.verification_status} /></div>
                      <div className="small muted mt-1">{(lang === 'hi' && n.summary_hi) || n.summary}</div>
                      <div className="tiny muted mt-1">{t('effective', { date: day(n.effective_date, lang, true) })}</div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="card">
              <div className="card-h"><div className="h3">{t('recent')}</div></div>
              <ul className="list compact">
                {d.recent.map((r, i) => (
                  <li key={i} className="small">
                    <div>{t(`act_${r.kind}`)}{r.kind !== 'feed' ? `: ${r.title}` : ''}</div>
                    <div className="tiny muted">{dateTime(r.at, lang)}</div>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}

      {evidence && (
        <Drawer title={t('evidence')} onClose={() => setEvidence(null)} icon={<ShieldCheck size={18} />}>
          <Evidence data={evidence.data} />
        </Drawer>
      )}
    </div>
  )
}

function Kpi({ label, v, s, tone }) {
  return (
    <div className="kpi">
      <div className="eyebrow">{label}</div>
      <div className="v num" style={{ color: tone === 'risk' && v ? 'var(--coral-700)' : undefined }}>{v}</div>
      <div className="s">{s}</div>
    </div>
  )
}
