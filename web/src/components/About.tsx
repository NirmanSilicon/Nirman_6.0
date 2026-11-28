import { useApp } from '../state'
import { CONDITION_FACTOR, METAL_PAYOUT, CHIP_PRICES_REVIEWED } from '../data/reference'
import { ROUTES } from '../data/boards'
import { useReveal } from '../lib/motion'
import { LogoMark } from './Logo'
import { Leaf, Rupee, Shield } from './Icons'

const STAGES = ['capture', 'detect', 'identify', 'value', 'decide', 'report']
const TEAM = ['Manish', 'Mohit', 'Trashi', 'Mrikhil', 'Pratyush']

export default function About() {
  const { t, tx } = useApp()
  const root = useReveal<HTMLElement>([])
  return (
    <main className="page about" ref={root}>
      <section className="about-hero">
        <div className="about-mark"><LogoMark size={88} spin /></div>
        <span className="eyebrow">HackNation · Nirman 6.0</span>
        <h1>{t('about.title')} <span className="grad">OuroBoros</span></h1>
        <p className="lead">{t('about.lead')}</p>
      </section>

      <section className="section grid-2">
        <div className="card quote-card" data-reveal><h3>{t('about.name.t')}</h3><p className="muted">{t('about.name.d')}</p></div>
        <div className="card" data-reveal><h3>{t('about.problem.t')}</h3><p className="muted">{t('about.problem.d')}</p></div>
      </section>

      <section className="section">
        <div className="sec-head" data-reveal><h2>{t('about.how')}</h2><small>{t('about.how.sub')}</small></div>
        <ol className="timeline">
          {STAGES.map((k, i) => (
            <li key={k} data-reveal style={{ ['--i' as string]: i }}>
              <span className="tl-dot">{i + 1}</span>
              <div className="card tl-card">
                <div className="tl-head"><h3>{t('stage.' + k)}</h3><small className="tech">{t('stage.' + k + '.tech')}</small></div>
                <p className="muted">{t('stage.' + k + '.d')}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="section grid-2">
        <div className="card" data-reveal>
          <h3>{t('about.price.t')}</h3>
          <ul className="bullets">
            <li>{t('about.price.1')}</li>
            <li>{t('about.price.2', { good: CONDITION_FACTOR.good * 100, fair: CONDITION_FACTOR.fair * 100, poor: CONDITION_FACTOR.poor * 100 })}</li>
            <li>{t('about.price.3', { lo: METAL_PAYOUT[0] * 100, hi: METAL_PAYOUT[1] * 100 })}</li>
            <li>{t('about.price.4', { when: CHIP_PRICES_REVIEWED })}</li>
          </ul>
        </div>
        <div className="card" data-reveal>
          <h3>{t('about.routes.t')}</h3>
          <ul className="bullets">{ROUTES.map((r) => <li key={r.id}><b>{tx(r.name)}</b> – {tx(r.desc)}</li>)}</ul>
        </div>
      </section>

      <section className="section">
        <div className="sec-head" data-reveal><h2>{t('about.impact')}</h2></div>
        <div className="impact-cards">
          {([[Rupee, 'econ'], [Shield, 'social'], [Leaf, 'env']] as const).map(([Icon, k], i) => (
            <div className="card impact" key={k} data-reveal style={{ ['--i' as string]: i }}>
              <span className="icon-bubble"><Icon size={20} /></span><h3>{t('impact.' + k)}</h3><p className="muted">{t('impact.' + k + '.d')}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="sec-head" data-reveal><h2>{t('about.usp')}</h2></div>
        <div className="usp-grid">
          {['v', 'r', 's', 'p'].map((k, i) => <div className="card usp" key={k} data-reveal style={{ ['--i' as string]: i }}><span className="usp-n">0{i + 1}</span><h3>{t('usp.' + k)}</h3><p className="muted">{t('usp.' + k + '.d')}</p></div>)}
        </div>
      </section>

      <section className="section">
        <div className="sec-head" data-reveal><h2>{t('about.next')}</h2></div>
        <ol className="roadmap" data-reveal>
          {['a', 'b', 'c', 'd'].map((k, i) => <li className={'card' + (i === 0 ? ' now' : '')} key={k} style={{ ['--i' as string]: i }}><span className="rm-dot" /><b>{t('road.' + k)}</b><small className="muted">{t('road.' + k + '.d')}</small></li>)}
        </ol>
      </section>

      <section className="card team" data-reveal>
        <h2>{t('about.team')}</h2>
        <p className="muted">{t('about.team.d')}</p>
        <ul>{TEAM.map((n, i) => <li key={n} style={{ ['--i' as string]: i }}><span className="avatar">{n[0]}</span>{n}</li>)}</ul>
      </section>
      <footer className="footer" data-reveal><p className="closing">“{t('footer.closing')}”</p><small>{t('footer.by')}</small></footer>
    </main>
  )
}
