import { useEffect, useState } from 'react'
import { PIPELINE } from '../data/pipeline'
import { useApp } from '../state'
import { Check } from './Icons'
import { useScrollLock } from '../lib/motion'

const BOXES = [[12, 18, 34, 26], [52, 14, 30, 22], [20, 56, 26, 26], [58, 52, 28, 30]]

export default function Analyzing({ imageUrl, done }: { imageUrl: string; done: boolean }) {
  const { t } = useApp()
  const [step, setStep] = useState(0)
  const [pct, setPct] = useState(0)
  useScrollLock(true)

  useEffect(() => {
    const id = setInterval(() => setStep((s) => Math.min(s + 1, PIPELINE.length)), 700)
    const p = setInterval(() => setPct((v) => Math.min(v + 1, 96)), 42)
    return () => { clearInterval(id); clearInterval(p) }
  }, [])
  useEffect(() => { if (done) setPct(100) }, [done])

  const shown = done ? Math.min(step, PIPELINE.length - 1) : Math.min(step, PIPELINE.length - 1)

  return (
    <div className={'analyzing' + (done ? ' done' : '')} role="dialog" aria-modal="true" aria-label={t('an.title')}>
      <div className="an-photo">
        <img src={imageUrl} alt={t('res.photoAlt')} />
        <span className="an-dim" />
        <span className="beam" />
        <span className="corner tl" /><span className="corner tr" /><span className="corner bl" /><span className="corner br" />
        {BOXES.map((b, i) => (
          <span key={i} className={'an-box' + (step > 0 && pct > 14 + i * 14 ? ' on' : '')}
            style={{ left: b[0] + '%', top: b[1] + '%', width: b[2] + '%', height: b[3] + '%', ['--i' as string]: i }}>
            <i>{i % 2 ? 'RAM' : 'IC'}</i>
          </span>
        ))}
      </div>

      <div className="an-panel">
        <div className="an-head">
          <div className="an-pct" aria-hidden="true">
            <b>{pct}</b><small>%</small>
          </div>
          <div className="an-title">
            <h2>{t('an.title')}</h2>
            <p className="sub" key={shown}>{t('pipe.' + PIPELINE[shown].key)}…</p>
          </div>
        </div>
        <div className="an-bar"><span style={{ transform: `scaleX(${pct / 100})` }} /></div>
        <ul className="pipe">
          {PIPELINE.map((p, i) => {
            const state = i < shown || (done && i === shown) ? 'done' : i === shown ? 'active' : 'todo'
            return (
              <li key={p.key} className={state} style={{ ['--i' as string]: i }}>
                <span className="pipe-dot">{state === 'done' ? <Check size={12} /> : i + 1}</span>
                <span className="pipe-label">{t('pipe.' + p.key)}</span>
                <small className="pipe-tech">{p.tech}</small>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
