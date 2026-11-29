import { Building2, CircleHelp, CloudSun, Cpu, IndianRupee, LayoutDashboard, LogOut, MessageSquareText, Newspaper, Scale, Settings as Cog, ShieldCheck, Workflow } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { api } from '../api.js'
import { dateTime } from '../format.js'
import { useT } from '../i18n.jsx'
import { Drawer } from './ui.jsx'

const CRUMBS = {
  '/today': ['group_home', 'nav_today'], '/operations': ['group_ops', 'nav_operations'], '/finance': ['group_ops', 'nav_finance'], '/setup': ['group_ops', 'nav_setup'],
  '/signals': ['group_home', 'nav_signals'],
  '/ask': ['group_advice', 'nav_ask'], '/decisions': ['group_advice', 'nav_decisions'], '/settings': ['group_workspace', 'nav_settings'],
}

export default function Layout({ children, onSignout }) {
  const { t, lang, setLang } = useT()
  const loc = useLocation()
  const [status, setStatus] = useState(null)
  const [alerts, setAlerts] = useState(0)
  const [help, setHelp] = useState(false)

  useEffect(() => {
    let alive = true
    const load = () => {
      api('/privacy').then((s) => alive && setStatus(s)).catch(() => {})
      api('/impacts').then((list) => alive && setAlerts(list.filter((i) => i.alert && i.status === 'active' && !i.scenario).length)).catch(() => {})
    }
    load()
    const id = setInterval(load, 60000)
    return () => { alive = false; clearInterval(id) }
  }, [loc.pathname])

  const switchLang = async (l) => {
    // The API phrases questions and answers in the owner's language, so save it first.
    try { await api('/settings', { method: 'PUT', body: { language: l } }) } catch { /* local switch still works */ }
    setLang(l)
  }

  const crumbs = CRUMBS[loc.pathname] || (loc.pathname.startsWith('/impact') ? ['group_home', 'nav_today'] : ['group_home'])
  const ai = status?.ai?.state
  const item = (to, icon, key, count) => (
    <NavLink to={to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
      {icon}<span>{t(key)}</span>{count ? <span className="nav-count">{count}</span> : null}
    </NavLink>
  )

  return (
    <div className="shell">
      <nav className="sidebar" aria-label="Main">
        <div className="brand">
          <div className="brand-mark"><span /></div>
          <div className="brand-name">ClearView</div>
        </div>
        <div className="nav-group">
          <div className="nav-label">{t('group_home')}</div>
          {item('/today', <LayoutDashboard size={17} />, 'nav_today', alerts)}
          {item('/signals', <CloudSun size={17} />, 'nav_signals')}
        </div>
        <div className="nav-group">
          <div className="nav-label">{t('group_ops')}</div>
          {item('/operations', <Workflow size={17} />, 'nav_operations')}
          {item('/finance', <IndianRupee size={17} />, 'nav_finance')}
          {item('/setup', <Building2 size={17} />, 'nav_setup')}
        </div>
        <div className="nav-group">
          <div className="nav-label">{t('group_advice')}</div>
          {item('/ask', <MessageSquareText size={17} />, 'nav_ask')}
          {item('/decisions', <Scale size={17} />, 'nav_decisions')}
        </div>
        <div className="nav-group">
          <div className="nav-label">{t('group_workspace')}</div>
          {item('/settings', <Cog size={17} />, 'nav_settings')}
        </div>
        <div className="sidebar-foot">
          <div className="privacy-pill"><ShieldCheck size={15} /><span>{t('privacy_pill')}</span></div>
        </div>
      </nav>

      <div className="main">
        <header className="topbar">
          <div className="crumbs">
            {crumbs.map((c, i) => (i === crumbs.length - 1 ? <b key={c}>{t(c)}</b> : <span key={c}>{t(c)} /</span>))}
          </div>
          <div className="topbar-right">
            <NavLink to="/settings" className="chip" title={t('feed_status')}>
              <Newspaper size={14} />
              {status?.feed ? t('feed_chip', { time: dateTime(status.feed.fetched_at, lang) }) : t('feed_none')}
            </NavLink>
            <NavLink to="/settings" className="chip" title={t('ai_title')}>
              <span className={`dot ${ai === 'ready' ? 'ok' : ai === 'model_missing' ? 'watch' : 'off'}`} />
              <Cpu size={14} />
              {ai === 'ready' ? t('ai_ready') : ai === 'model_missing' ? t('ai_model_missing') : t('ai_offline')}
            </NavLink>
            <div className="seg" role="group" aria-label={t('language')}>
              <button className={lang === 'en' ? 'on' : ''} onClick={() => switchLang('en')}>EN</button>
              <button className={lang === 'hi' ? 'on' : ''} onClick={() => switchLang('hi')}>हिं</button>
            </div>
            <button className="icon-btn" onClick={() => setHelp(true)} aria-label={t('help')} title={t('help')}><CircleHelp size={18} /></button>
            <button className="icon-btn" onClick={async () => { try { await api('/auth/logout', { method: 'POST' }) } catch { /* ignore */ } onSignout() }}
              aria-label={t('signout')} title={t('signout')}><LogOut size={17} /></button>
          </div>
        </header>
        <main className="content">{children}</main>
      </div>
      {help && (
        <Drawer title={t('help_title')} onClose={() => setHelp(false)} icon={<CircleHelp size={18} />}>
          <ul className="stack-sm" style={{ paddingLeft: 18, margin: 0 }}>
            {[1, 2, 3, 4, 5].map((i) => <li key={i}>{t(`help_${i}`)}</li>)}
          </ul>
        </Drawer>
      )}
    </div>
  )
}
