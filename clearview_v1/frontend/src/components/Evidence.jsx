import { ExternalLink, FileText, Newspaper } from 'lucide-react'
import { dateTime, day } from '../format.js'
import { useT } from '../i18n.jsx'
import { DemoFlag, EvidenceText, Label, Verification } from './ui.jsx'

// "Show how sure we are" (IMP-8, UI-3): records and news, each with a plain label.
export default function Evidence({ data }) {
  const { t, lang } = useT()
  const ev = data.evidence || { records: [], news: [] }
  return (
    <div className="stack">
      <p className="small muted mt-0">{t('label_legend')}</p>
      {ev.news.length > 0 && (
        <section>
          <div className="eyebrow row"><Newspaper size={13} /> {t('evidence_news')}</div>
          <div className="stack-sm mt-2">
            {ev.news.map((n) => {
              const full = (data.events || []).find((e) => e.event_id === n.event_id) || {}
              return (
                <div key={n.event_id} className="card quiet" style={{ padding: 14 }}>
                  <div className="row-top between">
                    <b>{(lang === 'hi' && n.title_hi) || n.title}</b>
                    <Verification status={n.verification_status} />
                  </div>
                  <div className="small muted mt-1">{(lang === 'hi' && full.summary_hi) || full.summary}</div>
                  <div className="row wrap tiny muted mt-1">
                    {full.event_date && <span>{t('event_date', { date: day(full.event_date, lang, true) })}</span>}
                    {full.synthetic && <DemoFlag />}
                  </div>
                  <div className="eyebrow mt-2">{t('sources')}</div>
                  <ul className="list compact" style={{ margin: '4px -14px 0' }}>
                    {n.sources.map((s, i) => (
                      <li key={i} className="row small" style={{ padding: '5px 14px' }}>
                        <span className={`label-tag ${s.kind === 'primary' ? 'confirmed' : 'corroborated'}`}>{t(s.kind)}</span>
                        <span className="grow">{s.name}</span>
                        {s.retrieved_at && <span className="tiny muted">{t('retrieved', { date: dateTime(s.retrieved_at, lang) })}</span>}
                        {s.url && <a href={s.url} target="_blank" rel="noreferrer" aria-label="open source"><ExternalLink size={13} /></a>}
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        </section>
      )}
      <section>
        <div className="eyebrow row"><FileText size={13} /> {t('evidence_records')}</div>
        <ul className="list compact card flat mt-2">
          {ev.records.map((r, i) => (
            <li key={i} className="row-top small">
              <Label kind={r.label} />
              <div className="grow">
                <EvidenceText rec={r} />
                {r.provenance?.filename && (
                  <div className="tiny muted">{t('from_file', { file: r.provenance.filename, date: dateTime(r.provenance.imported_at, lang) })}</div>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
