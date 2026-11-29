import { AlertTriangle, ArrowLeft, CheckCircle2, Download, FileSpreadsheet } from 'lucide-react'
import { useState } from 'react'
import { api, download } from '../api.js'
import { useT } from '../i18n.jsx'
import { Badge, Modal, Spinner, errorText } from './ui.jsx'

const CATS = ['inventory', 'suppliers', 'quotes', 'bom', 'orders', 'production_plan', 'incoming']

export default function ImportReview({ initial, onClose, onDone }) {
  const { t } = useT()
  const [rec, setRec] = useState(initial)
  const [sheets, setSheets] = useState(() => structuredClone(initial.mapping.sheets))
  const [step, setStep] = useState('map')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const update = (i, patch) => setSheets((s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x)))
  const setCol = (i, col, field) => setSheets((s) => s.map((x, j) => (j === i ? { ...x, columns: { ...x.columns, [col]: { field: field || null, confidence: 'owner' } } } : x)))
  const setOpt = (i, k, v) => setSheets((s) => s.map((x, j) => (j === i ? { ...x, options: { ...x.options, [k]: v } } : x)))

  const check = async () => {
    setBusy(true); setError('')
    try {
      const r = await api(`/imports/${rec.id}/mapping`, { method: 'PUT', body: { sheets } })
      setRec(r)
      setStep('preview')
    } catch (e) { setError(errorText(t, e)) } finally { setBusy(false) }
  }

  const commit = async () => {
    setBusy(true); setError('')
    try {
      const r = await api(`/imports/${rec.id}/commit`, { method: 'POST' })
      setResult(r)
      setStep('done')
    } catch (e) { setError(errorText(t, e)) } finally { setBusy(false) }
  }

  const discard = async () => {
    try { await api(`/imports/${rec.id}/discard`, { method: 'POST' }) } catch { /* ignore */ }
    onClose()
  }

  const report = rec.report?.sheets || []
  const okRows = report.reduce((a, s) => a + (s.accepted || 0), 0)
  const sample = (name) => rec.sheets.find((s) => s.name === name)

  return (
    <Modal title={t('review_title')} onClose={step === 'done' ? onDone : discard} wide>
      <p className="muted small mt-0 row"><FileSpreadsheet size={15} /> {t('sheets_found', { n: rec.sheets.length, file: rec.filename })}</p>

      {step === 'map' && (
        <div className="stack">
          {sheets.map((s, i) => {
            const fields = rec.fields[s.category] || []
            const sm = sample(s.name)
            return (
              <section key={s.name} className="card flat" style={{ opacity: s.include ? 1 : 0.55 }}>
                <div className="card-h">
                  <div className="row">
                    <input type="checkbox" checked={s.include} onChange={(e) => update(i, { include: e.target.checked })} aria-label={t('include_sheet')} />
                    <b>{s.name}</b> <span className="muted small">· {sm?.row_count} {t('row').toLowerCase()}</span>
                  </div>
                  <div className="row small">
                    <span className="muted">{t('sheet_is')}</span>
                    <select className="select" style={{ width: 230 }} value={s.category}
                      onChange={(e) => {
                        // A new category means new fields: clear the old column choices for the owner to set again.
                        const cols = Object.fromEntries(Object.keys(s.columns).map((c) => [c, { field: null, confidence: 'owner' }]))
                        update(i, { category: e.target.value, columns: cols })
                      }}>
                      {CATS.map((c) => <option key={c} value={c}>{t(`cat_${c}`)}</option>)}
                    </select>
                    {s.category_confidence === 'check' && <Badge tone="watch">{t('needs_check')}</Badge>}
                  </div>
                </div>
                {s.include && (
                  <div className="card-b">
                    <div className="tbl-wrap">
                      <table className="tbl">
                        <thead><tr><th>{t('column_maps')}</th><th>{t('sample_rows')}</th><th>{t('clearview_field')}</th></tr></thead>
                        <tbody>
                          {Object.entries(s.columns).map(([col, v]) => {
                            const idx = sm.headers.indexOf(col)
                            return (
                              <tr key={col}>
                                <td><b>{col}</b></td>
                                <td className="muted small">{sm.sample.slice(0, 3).map((r) => String(r[idx] ?? '')).filter(Boolean).join(' · ')}</td>
                                <td style={{ width: 280 }}>
                                  <div className="row">
                                    <select className="select" value={v.field || ''} onChange={(e) => setCol(i, col, e.target.value)}>
                                      <option value="">— {t('ignore_col')} —</option>
                                      {fields.map((f) => <option key={f.name} value={f.name}>{t(`f_${f.name}`)}{f.required ? ' *' : ''}</option>)}
                                    </select>
                                    {v.confidence === 'check' && <Badge tone="watch">{t('needs_check')}</Badge>}
                                  </div>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                    <div className="eyebrow mt-3">{t('units_formats')}</div>
                    <div className="grid-3 mt-2">
                      {'quantity_unit' in s.options && (
                        <div className="field"><label>{t('quantity_unit')}</label>
                          <select className="select" value={s.options.quantity_unit} onChange={(e) => setOpt(i, 'quantity_unit', e.target.value)}>
                            <option value="as_recorded">{t('as_recorded')}</option><option value="kg">{t('u_kg')}</option><option value="tonne">{t('u_tonne')}</option>
                          </select></div>
                      )}
                      <div className="field"><label>{t('date_format')}</label>
                        <select className="select" value={s.options.date_format} onChange={(e) => setOpt(i, 'date_format', e.target.value)}>
                          <option value="auto">{t('auto')}</option><option value="DD-MM-YYYY">DD-MM-YYYY</option>
                          <option value="MM-DD-YYYY">MM-DD-YYYY</option><option value="YYYY-MM-DD">YYYY-MM-DD</option>
                        </select></div>
                      <div className="field"><label>{t('currency')}</label>
                        <select className="select" value="INR" disabled><option value="INR">{t('inr_name')}</option></select></div>
                      {s.category === 'inventory' && (
                        <div className="field"><label>{t('kind')}</label>
                          <select className="select" value={s.options.kind || 'snapshot'} onChange={(e) => setOpt(i, 'kind', e.target.value)}>
                            <option value="snapshot">{t('snapshot')}</option><option value="transactions">{t('transactions')}</option>
                          </select></div>
                      )}
                      {s.category === 'inventory' && 'site' in s.options && (
                        <div className="field"><label>{t('site_default')}</label>
                          <input className="input" value={s.options.site} onChange={(e) => setOpt(i, 'site', e.target.value)} /></div>
                      )}
                    </div>
                  </div>
                )}
              </section>
            )
          })}
          {error && <div className="badge risk">{error}</div>}
          <div className="row between">
            <button className="btn ghost" onClick={discard}>{t('discard')}</button>
            <button className="btn" onClick={check} disabled={busy || !sheets.some((s) => s.include)}>
              {busy ? <><Spinner /> {t('checking')}</> : t('check_rows')}
            </button>
          </div>
        </div>
      )}

      {step === 'preview' && (
        <div className="stack">
          {report.map((s) => (
            <section key={s.name} className="card flat">
              <div className="card-h">
                <div className="row"><b>{s.name}</b><span className="muted small">· {t(`cat_${s.category}`)}</span></div>
                <div className="row">
                  <Badge tone="ok"><CheckCircle2 size={13} /> {t('ready_rows', { n: s.accepted })}</Badge>
                  {s.rejected?.length > 0 && <Badge tone="risk">{t('rejected_rows', { n: s.rejected.length })}</Badge>}
                  {s.warnings?.length > 0 && <Badge tone="watch">{t('warnings_n', { n: s.warnings.length })}</Badge>}
                </div>
              </div>
              <div className="card-b stack-sm">
                {s.blocking && <div className="badge risk">{t('missing_required', { fields: s.blocking.fields.map((f) => t(`f_${f}`)).join(', ') })}</div>}
                {s.rejected?.map((r) => (
                  <div key={r.row} className="row-top small">
                    <AlertTriangle size={15} color="var(--coral-700)" style={{ flex: 'none', marginTop: 2 }} />
                    <div><b>{t('row')} {r.row}:</b> {r.errors.map((e) => `${t(`f_${e.field}`)} ${t(`e_${e.code}`)}${e.value !== undefined ? ` (${e.value})` : ''}`).join('; ')}
                      <div className="muted tiny">{r.values.filter(Boolean).join(' · ')}</div></div>
                  </div>
                ))}
                {s.warnings?.map((w, k) => (
                  <div key={k} className="row small muted"><AlertTriangle size={14} color="var(--amber-700)" /> {t('row')} {w.row}: {t(`f_${w.field}`)} {t(`w_${w.code}`)}</div>
                ))}
                {s.preview?.length > 0 && (
                  <div className="tbl-wrap mt-1">
                    <table className="tbl">
                      <thead><tr>{Object.keys(s.preview[0]).map((k) => <th key={k}>{t(`f_${k}`)}</th>)}</tr></thead>
                      <tbody>{s.preview.slice(0, 4).map((r, k) => (
                        <tr key={k}>{Object.values(r).map((v, j) => <td key={j} className="small">{Array.isArray(v) ? v.join(', ') : v === true ? '✓' : v === false ? '' : String(v ?? '')}</td>)}</tr>
                      ))}</tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          ))}
          {!rec.report?.can_commit && <div className="badge risk">{t('nothing_ok')}</div>}
          {error && <div className="badge risk">{error}</div>}
          <div className="row between">
            <div className="row">
              <button className="btn ghost" onClick={() => setStep('map')}><ArrowLeft size={15} /> {t('back_mapping')}</button>
              <button className="btn secondary" onClick={() => download(`/imports/${rec.id}/error-report`, `import-${rec.id}-problems.csv`)}>
                <Download size={15} /> {t('download_errors')}</button>
            </div>
            <button className="btn sage" onClick={commit} disabled={busy || !rec.report?.can_commit}>
              {busy ? <><Spinner /> {t('saving')}</> : t('approve_import', { n: okRows })}
            </button>
          </div>
        </div>
      )}

      {step === 'done' && (
        <div className="stack" style={{ alignItems: 'flex-start' }}>
          <div className="row"><CheckCircle2 color="var(--sage-700)" /> <b>{result?.status === 'already_imported' ? t('already_imported') : t('committed')}</b></div>
          <button className="btn" onClick={onDone}>{t('close')}</button>
        </div>
      )}
    </Modal>
  )
}
