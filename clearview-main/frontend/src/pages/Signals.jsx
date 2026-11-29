import { CloudRain, ExternalLink, Newspaper, RefreshCw, ShieldCheck, Thermometer, Wind } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { dateTime, day } from '../format.js'
import { useT } from '../i18n.jsx'
import { Badge, Empty, Spinner } from '../components/ui.jsx'

const LEVEL_TONE = { normal: 'ok', heavy_rain: 'watch', very_heavy_rain: 'risk', extremely_heavy_rain: 'risk', gale: 'risk', heat_wave: 'watch' }
const STATUS_TONE = { confirmed: 'ok', corroborated: 'info', unverified: '' }

export default function Signals() {
  const { t, lang } = useT()
  const [d, setD] = useState(null)
  const [busy, setBusy] = useState(false)
  const [scope, setScope] = useState('mine')
  const [showAll, setShowAll] = useState(false)

  const load = async () => {
    setBusy(true)
    try { setD(await api('/signals')) } catch { setD({ ok: false, weather: { hubs: [] }, news: [], sources: [] }) } finally { setBusy(false) }
  }
  useEffect(() => { load() }, [])
  if (!d) return <Spinner />

  const mine = d.weather.hubs.filter((h) => h.relevant)
  const others = d.weather.hubs.filter((h) => !h.relevant)
  const news = scope === 'mine' ? d.news.filter((n) => n.relevant) : d.news
  const okSources = d.sources.filter((s) => s.ok).length

  return (
    <div className="stack" style={{ gap: 22 }}>
      <div className="page-head">
        <div>
          <h1 className="h1">{t('sig_title')}</h1>
          <p className="lede mt-1" style={{ marginBottom: 0 }}>{t('sig_sub')}</p>
        </div>
        <button className="btn secondary sm" onClick={load} disabled={busy}>{busy ? <Spinner /> : <RefreshCw size={14} />} {t('refresh')}</button>
      </div>

      {!d.ok && <div className="card card-pad small">{t('sig_offline')}</div>}

      <section className="card">
        <div className="card-h">
          <div className="h3 row"><CloudRain size={16} /> {t('sig_weather_mine')}</div>
          <span className="tiny muted">{d.weather.fetched_at ? `${t('sig_source_meteo')} · ${dateTime(d.weather.fetched_at, lang)}` : ''}</span>
        </div>
        {mine.length ? <WeatherTable hubs={mine} /> : <Empty>{t('sig_no_hubs')}</Empty>}
        {others.length > 0 && (
          <div className="card-sep" style={{ padding: '10px 20px' }}>
            <button className="btn ghost sm" onClick={() => setShowAll((x) => !x)}>{showAll ? t('sig_hide_hubs') : t('sig_show_hubs', { n: others.length })}</button>
          </div>
        )}
        {showAll && <WeatherTable hubs={others} />}
        <div className="card-sep tiny muted" style={{ padding: '10px 20px' }}>{t('sig_weather_rule')}</div>
      </section>

      <section className="card">
        <div className="card-h">
          <div className="h3 row"><Newspaper size={16} /> {t('sig_news')}</div>
          <div className="seg">
            <button className={scope === 'mine' ? 'on' : ''} onClick={() => setScope('mine')}>{t('sig_for_you')} ({d.news.filter((n) => n.relevant).length})</button>
            <button className={scope === 'all' ? 'on' : ''} onClick={() => setScope('all')}>{t('f_all')} ({d.news.length})</button>
          </div>
        </div>
        {news.length === 0 ? <Empty>{scope === 'mine' ? t('sig_no_news_mine') : t('sig_no_news')}</Empty> : (
          <ul className="list">
            {news.map((n) => (
              <li key={n.id}>
                <div className="row-top between">
                  <a href={n.link} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--ink)', fontWeight: 560 }}>
                    {n.title} <ExternalLink size={12} style={{ verticalAlign: 'baseline' }} />
                  </a>
                  <Badge tone={STATUS_TONE[n.status]}>{t(`vs_${n.status}`)}</Badge>
                </div>
                <div className="row wrap tiny muted mt-1" style={{ gap: 6 }}>
                  <span>{n.outlets.join(' · ')}</span>
                  {n.published && <span>· {dateTime(n.published, lang)}</span>}
                  {n.reasons.map((r, i) => <Badge key={i} tone="wine">{t(`sig_r_${r.code}`, { value: r.value })}</Badge>)}
                  {n.topics.map((x) => <Badge key={x} tone="outline">{t(`sig_t_${x}`)}</Badge>)}
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="card-sep tiny muted row" style={{ padding: '10px 20px', gap: 8 }}>
          <ShieldCheck size={13} /> {t('sig_news_rule')}
        </div>
      </section>

      <section className="card card-pad">
        <div className="h3">{t('sig_sources', { ok: okSources, n: d.sources.length })}</div>
        <ul className="list compact mt-1" style={{ margin: '6px -20px 0' }}>
          {d.sources.map((s) => (
            <li key={s.name} className="row between small">
              <span className="row"><span className={`dot ${s.ok ? 'ok' : 'risk'}`} /> {s.name}</span>
              <span className="tiny muted">{s.ok ? t('sig_items', { n: s.items }) : t('sig_failed')}</span>
            </li>
          ))}
        </ul>
        <p className="tiny muted mb-0 mt-2">{t('sig_privacy')}</p>
      </section>
    </div>
  )
}

function WeatherTable({ hubs }) {
  const { t, lang } = useT()
  const dates = hubs[0]?.days.map((x) => x.date) || []
  return (
    <div className="tbl-wrap">
      <table className="tbl">
        <thead><tr><th>{t('sig_place')}</th>{dates.map((dt) => <th key={dt}>{day(dt, lang)}</th>)}</tr></thead>
        <tbody>
          {hubs.map((h) => (
            <tr key={h.id}>
              <td><b>{h.city}</b><div className="tiny muted">{h.state}{h.who?.length ? ` · ${h.who.join(', ')}` : ''}</div></td>
              {h.days.map((x) => (
                <td key={x.date} className="small">
                  <Badge tone={LEVEL_TONE[x.level]}>{t(`lvl_${x.level}`)}</Badge>
                  <div className="tiny muted mt-1 row" style={{ gap: 8 }}>
                    <span className="row" style={{ gap: 2 }}><CloudRain size={11} />{x.rain_mm ?? '—'} mm</span>
                    <span className="row" style={{ gap: 2 }}><Wind size={11} />{x.gust_kmh ?? '—'}</span>
                    <span className="row" style={{ gap: 2 }}><Thermometer size={11} />{x.tmax_c ?? '—'}°</span>
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
