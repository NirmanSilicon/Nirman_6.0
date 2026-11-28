import { useEffect, useState } from 'react'
import Logo from './Logo'
import Sheet from './Sheet'
import { NavLinks } from './TabBar'
import { useApp } from '../state'
import { Globe, Logout, Menu, Trophy, User } from './Icons'
import { haptic } from '../lib/motion'
import type { Page } from '../types'

interface Props { page: Page; go: (p: Page) => void }

export default function TopBar({ page, go }: Props) {
  const { t, tx, lang, setLang, user, logout, setAuthOpen, level, points } = useApp()
  const [account, setAccount] = useState(false)
  const [menu, setMenu] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 6)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])


  return (
    <header className={'nav' + (scrolled ? ' scrolled' : '')}>
      <div className="nav-in container">
        <a className="nav-logo" href="#home" onClick={(e) => { e.preventDefault(); go('home') }} aria-label="OuroBoros home"><Logo /></a>
        <NavLinks page={page} go={go} />
        <div className="nav-right">
          <button className="lang" data-lang={lang} onClick={() => { haptic(); setLang(lang === 'en' ? 'hi' : 'en') }} aria-label="Change language">
            <Globe size={15} />
            <span className="lang-track"><i className="lang-pill" /><span>EN</span><span>हिं</span></span>
          </button>
          {user ? (
            <button className="user-chip" onClick={() => setAccount(true)} aria-haspopup="dialog" aria-label={t('menu.account')}>
              <span className="avatar-btn">
                <span className="avatar">{user.name.trim()[0]?.toUpperCase()}</span>
                <svg className="avatar-ring" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" pathLength={100} strokeDasharray={`${level.inLevel} 100`} /></svg>
              </span>
              <span className="user-meta"><b>{user.name.split(' ')[0]}</b><small>Lv {level.level} · {points} {t('pts')}</small></span>
            </button>
          ) : (
            <button className="btn btn-sm btn-ghost hide-sm" onClick={() => setAuthOpen('login')}>{t('auth.login')}</button>
          )}
          <button className="icon-btn show-sm" onClick={() => setMenu(true)} aria-label="Menu"><Menu size={22} /></button>
        </div>
      </div>

      {menu && (
        <Sheet onClose={() => setMenu(false)} label="Menu">
          {(close) => (
            <div className="menu-body">
              <NavLinks page={page} go={go} vertical onPick={close} />
              {!user && (
                <div className="btn-pair">
                  <button className="btn btn-ghost" onClick={() => { close(); setAuthOpen('login') }}>{t('auth.login')}</button>
                  <button className="btn btn-primary" onClick={() => { close(); setAuthOpen('signup') }}>{t('auth.signup')}</button>
                </div>
              )}
            </div>
          )}
        </Sheet>
      )}

      {account && user && (
        <Sheet onClose={() => setAccount(false)} label={t('menu.account')}>
          {(close) => (
            <div className="account">
              <div className="account-head">
                <span className="avatar xl">{user.name.trim()[0]?.toUpperCase()}</span>
                <div><h3>{user.name}</h3><p className="muted">{user.email}</p></div>
              </div>
              <div className="account-level">
                <Trophy size={18} />
                <span>{t('level')} {level.level} · {tx(level.title)}</span>
                <b>{points} {t('pts')}</b>
              </div>
              <div className="bar"><span style={{ width: level.inLevel + '%' }} /></div>
              <div className="list-btns">
                <button onClick={() => { close(); go('impact') }}><User size={18} /> {t('nav.impact')}</button>
                <button className="danger" onClick={() => { close(); logout() }}><Logout size={18} /> {t('auth.logout')}</button>
              </div>
            </div>
          )}
        </Sheet>
      )}
    </header>
  )
}
