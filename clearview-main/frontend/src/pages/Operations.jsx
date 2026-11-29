import { ChevronRight, Factory, FileText, PackageOpen, ShoppingBag, Truck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import { dateTime, day, days, inr, qty } from '../format.js'
import { useT } from '../i18n.jsx'
import { Badge, Drawer, Empty, Label, Meter, Spinner, StatusBadge, Verification } from '../components/ui.jsx'

const STAGES = [
  ['supply_chain', Truck], ['warehouse', PackageOpen], ['production', Factory], ['orders', ShoppingBag],
]

export default function Operations() {
  const { t, lang } = useT()
  const nav = useNavigate()
  const [d, setD] = useState(null)
  const [stage, setStage] = useState('warehouse')
  const [detail, setDetail] = useState(null)

  useEffect(() => { api('/operations').then(setD) }, [])
  if (!d) return <Spinner />
  if (d.empty) return <div className="card"><Empty>{t('empty_ops')} <Link to="/setup">{t('nav_setup')}</Link></Empty></div>

  const s = d.stages
  const stat = {
    supply_chain: [t('n_suppliers', { n: s.supply_chain.count }), s.supply_chain.risk ? t('n_risk', { n: s.supply_chain.risk }) : t('n_incoming', { n: s.supply_chain.incoming })],
    warehouse: [t('n_materials', { n: s.warehouse.count }), s.warehouse.risk ? t('n_short', { n: s.warehouse.risk }) : t('all_good')],
    production: [t('n_plans', { n: s.production.count }), s.production.risk ? t('n_risk', { n: s.production.risk }) : t('n_running', { n: s.production.running })],
    orders: [t('n_orders', { n: s.orders.count }), s.orders.risk ? t('n_risk', { n: s.orders.risk }) : inr(s.orders.value, lang)],
  }

  const openDetail = async (kind, row) => {
    const dep = ['supplier', 'material'].includes(kind) ? await api(`/dependents/${kind}/${encodeURIComponent(row.code)}`) : null
    setDetail({ kind, row, dep })
  }

  return (
    <div className="stack" style={{ gap: 22 }}>
      <div className="page-head">
        <div><h1 className="h1">{t('ops_title')}</h1><p className="lede mt-1" style={{ marginBottom: 0 }}>{t('ops_sub')}</p></div>
      </div>

      <div className="stages" role="tablist">
        {STAGES.map(([key, Icon], i) => {
          const risk = s[key].risk
          return (
            <button key={key} role="tab" aria-selected={stage === key} className={`stage ${stage === key ? 'on' : ''}`} onClick={() => setStage(key)}>
              {risk > 0 && <span className="risk-dot dot watch" title={stat[key][1]} />}
              <div className="row" style={{ color: 'var(--wine-700)' }}><Icon size={18} /><b style={{ color: 'var(--ink)' }}>{t(`stage_${key}`)}</b></div>
              <div className="big mt-2" style={{ fontSize: 26 }}>{stat[key][0]}</div>
              <div className="small mt-1" style={{ color: risk ? 'var(--amber-700)' : 'var(--muted)', fontWeight: risk ? 600 : 400 }}>{stat[key][1]}</div>
              {i < 3 && <span className="arrow"><ChevronRight size={13} /></span>}
            </button>
          )
        })}
      </div>

      <section className="card tbl-wrap">
        {stage === 'supply_chain' && (
          <table className="tbl">
            <thead><tr><th>{t('c_supplier')}</th><th>{t('c_location')}</th><th>{t('c_supplies')}</th><th>{t('c_delivery_time')}</th><th>{t('c_status')}</th><th>{t('risk_from')}</th></tr></thead>
            <tbody>{d.suppliers.map((r) => (
              <tr key={r.code} className="clickable" onClick={() => openDetail('supplier', r)}>
                <td><b>{r.name}</b><div className="tiny muted">{r.code}</div></td>
                <td>{r.city}, {r.state}</td>
                <td className="small">{r.materials.join(', ')}</td>
                <td>{r.lead_time_days != null ? t('days_n', { n: r.lead_time_days }) : '—'}</td>
                <td><StatusBadge status={r.status} /></td>
                <td className="small">{r.risks.map((x) => (lang === 'hi' && x.title_hi) || x.title).join('; ') || <span className="muted">{t('none')}</span>}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
        {stage === 'warehouse' && (
          <table className="tbl">
            <thead><tr><th>{t('c_material')}</th><th className="r">{t('c_in_stock')}</th><th className="r">{t('c_needed')}</th><th className="r">{t('c_incoming')}</th><th style={{ width: 230 }}>{t('c_lasts')}</th><th>{t('c_status')}</th></tr></thead>
            <tbody>{d.materials.map((m) => {
              const max = Math.max(m.stock_cover_days || 0, 30)
              return (
                <tr key={m.code} className="clickable" onClick={() => openDetail('material', m)}>
                  <td><b>{m.name}</b><div className="tiny muted">{m.suppliers.join(', ')}</div></td>
                  <td className="r num">{qty(m.on_hand, m.unit)}</td>
                  <td className="r num">{qty(m.reserved, m.unit)}</td>
                  <td className="r num">{m.incoming ? qty(m.incoming, m.unit) : '—'}</td>
                  <td>
                    {m.stock_cover_days === null ? <span className="small muted">{t('no_use')}</span> : (
                      <>
                        <Meter value={m.stock_cover_days} max={max} tone={m.status === 'short' ? 'risk' : m.status === 'watch' ? 'watch' : ''} />
                        <div className="tiny mt-1">{t('lasts', { d: days(m.stock_cover_days) })} · {t('until', { date: day(m.stockout_date, lang) })}</div>
                      </>
                    )}
                  </td>
                  <td><StatusBadge status={m.status} /></td>
                </tr>
              )
            })}</tbody>
          </table>
        )}
        {stage === 'production' && (
          <table className="tbl">
            <thead><tr><th>{t('c_plan')}</th><th>{t('c_product')}</th><th>{t('c_line')}</th><th>{t('c_dates')}</th><th>{t('c_needs')}</th><th>{t('c_status')}</th></tr></thead>
            <tbody>{d.plans.map((p) => (
              <tr key={p.ref} className="clickable" onClick={() => openDetail('plan', p)}>
                <td>{p.ref}<div className="tiny muted">{p.order_ref}</div></td>
                <td><b>{p.product}</b><div className="tiny muted">{qty(p.quantity)} × {p.unit}</div></td>
                <td className="small">{p.line}</td>
                <td className="small">{day(p.start_date, lang)} – {day(p.end_date, lang)}</td>
                <td className="small">{p.needs.map((n) => `${n.name} ${qty(n.qty, n.unit)}`).join(', ')}</td>
                <td>{p.risk ? <Badge tone="risk">{p.risk.material} · {day(p.risk.stockout_date, lang)}</Badge> : <StatusBadge status={p.status} />}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
        {stage === 'orders' && (
          <table className="tbl">
            <thead><tr><th>{t('c_order')}</th><th>{t('c_customer')}</th><th>{t('c_product')}</th><th>{t('c_due')}</th><th className="r">{t('c_value')}</th><th>{t('c_status')}</th></tr></thead>
            <tbody>{d.orders.map((o) => (
              <tr key={o.ref} className="clickable" onClick={() => openDetail('order', o)}>
                <td>{o.ref}</td>
                <td><b>{o.customer}</b><div className="tiny muted">{o.sector}</div></td>
                <td className="small">{o.product}<div className="tiny muted">{qty(o.quantity)} × {o.unit}</div></td>
                <td>{day(o.due_date, lang)}</td>
                <td className="r num">{inr(o.value, lang)}</td>
                <td>{o.risk ? <Badge tone="risk">{t('s_short')}: {o.risk.material}</Badge> : <StatusBadge status="ok" />}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>

      {detail && (
        <Drawer title={detail.row.name || detail.row.product || detail.row.ref} onClose={() => setDetail(null)}>
          <DetailBody detail={detail} onOpenImpact={(id) => nav(`/impact/${id}`)} />
        </Drawer>
      )}
    </div>
  )
}

function DetailBody({ detail, onOpenImpact }) {
  const { t, lang } = useT()
  const { kind, row, dep } = detail
  const prov = Array.isArray(row.provenance) ? row.provenance[0] : row.provenance
  return (
    <div className="stack">
      {kind === 'supplier' && (
        <>
          <div className="small">{row.city}, {row.state} · {t('c_delivery_time')}: {t('days_n', { n: row.lead_time_days })}</div>
          {row.primary_for.length > 0 && <div className="small">{t('regular_for', { list: row.primary_for.join(', ') })}</div>}
          {row.risks.map((r) => (
            <div key={r.event_id} className="card quiet row-top between" style={{ padding: 12 }}>
              <span className="small">{(lang === 'hi' && r.title_hi) || r.title}</span><Verification status={r.verification_status} />
            </div>
          ))}
          {row.incoming.length > 0 && (
            <div><div className="eyebrow">{t('c_incoming')}</div>
              <ul className="list compact card flat mt-1">{row.incoming.map((x) => <li key={x.ref} className="small">{x.ref}: {qty(x.quantity, x.unit)} {x.material} · {day(x.expected_date, lang)}</li>)}</ul></div>
          )}
        </>
      )}
      {kind === 'material' && (
        <>
          {row.stock_cover_days !== null && (
            <div>
              <div className="eyebrow">{t('how_calc')}</div>
              <div className="calc mt-1">
                {row.steps.filter((s) => ['avg_daily', 'usable_stock', 'stock_cover', 'stockout_date'].includes(s.id)).map((s) => (
                  <div key={s.id} className="calc-step">
                    <div><b>{t(`step_${s.id}`)}</b> <Label kind={s.label} /><div><code>= {s.formula}</code></div></div>
                    <div className="num" style={{ fontWeight: 650 }}>{s.id === 'stockout_date' ? day(s.result, lang) : s.id === 'stock_cover' ? days(s.result) : qty(s.result, row.unit)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {row.deliveries_not_counted.length > 0 && (
            <div className="small">{row.deliveries_not_counted.map((x) => (
              <div key={x.ref}><Badge tone="risk">{t('not_counted')}</Badge> {x.ref}: {qty(x.quantity, row.unit)} · {x.supplier_name} · {t('delayed_by', { d: x.delay_days })}</div>
            ))}</div>
          )}
          {row.impact_id && <button className="btn sm" style={{ width: 'fit-content' }} onClick={() => onOpenImpact(row.impact_id)}>{t('see_details')}</button>}
        </>
      )}
      {kind === 'plan' && (
        <div className="small stack-sm">
          <div>{row.line} · {day(row.start_date, lang)} – {day(row.end_date, lang)} · {row.order_ref}</div>
          <ul style={{ margin: 0, paddingLeft: 18 }}>{row.needs.map((n) => <li key={n.code}>{n.name}: {qty(n.qty, n.unit)}</li>)}</ul>
          {row.risk && <div><Badge tone="risk">{row.risk.material}</Badge> {t('until', { date: day(row.risk.stockout_date, lang) })}</div>}
        </div>
      )}
      {kind === 'order' && (
        <div className="small stack-sm">
          <div>{row.product} · {qty(row.quantity)} × {row.unit} · {t('c_due')}: {day(row.due_date, lang, true)} · {inr(row.value, lang)}</div>
          <div>{t('c_needs')}: {row.materials.join(', ')}</div>
          {row.risk && <div><Badge tone="risk">{t('s_short')}: {row.risk.material}</Badge> {row.risk.units_short ? t('units_short', { n: qty(row.risk.units_short) }) : ''}
            <button className="btn ghost sm" onClick={() => onOpenImpact(row.risk.impact_id)}>{t('see_details')}</button></div>}
        </div>
      )}

      {dep && (
        <div>
          <div className="eyebrow">{t('depends')}</div>
          <div className="card flat mt-1" style={{ padding: 14 }}>
            <div className="small"><b>{t('products')}:</b> {dep.products.map((p) => p.name).join(', ') || t('none')}</div>
            <div className="small mt-1"><b>{t('plans')}:</b> {dep.plans.join(', ') || t('none')}</div>
            <div className="small mt-1"><b>{t('open_orders')}:</b> {dep.orders.map((o) => `${o.ref} (${o.customer})`).join(', ') || t('none')}</div>
          </div>
        </div>
      )}

      {prov && (
        <div>
          <div className="eyebrow row"><FileText size={13} /> {t('source')}</div>
          <div className="card quiet small mt-1" style={{ padding: 12 }}>
            <div>{prov.filename || '—'}</div>
            <div className="tiny muted">{prov.imported_at ? dateTime(prov.imported_at, lang) : ''}</div>
            <div className="mt-1"><Label kind={prov.confirmation === 'confirmed' ? 'confirmed' : 'unverified'} /> <span className="tiny muted">{t('confirmed_import')}</span></div>
          </div>
        </div>
      )}
    </div>
  )
}
