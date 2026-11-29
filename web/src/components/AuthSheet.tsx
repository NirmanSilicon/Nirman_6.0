import { useState, type FormEvent } from 'react'
import { useApp } from '../state'
import { ServerDown } from '../services/api'
import Sheet from './Sheet'
import { LogoMark } from './Logo'

export default function AuthSheet() {
  const { authOpen, setAuthOpen, login, signup, t } = useApp()
  const [mode, setMode] = useState<'login' | 'signup'>(authOpen === 'signup' ? 'signup' : 'login')
  const [f, setF] = useState({ name: '', email: '', password: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setErr(''); setBusy(true)
    try {
      if (mode === 'signup') await signup(f.name, f.email, f.password)
      else await login(f.email, f.password)
    } catch (ex) {
      setErr(ex instanceof ServerDown ? t('auth.down') : (ex as Error).message)
    } finally { setBusy(false) }
  }
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })

  return (
    <Sheet onClose={() => setAuthOpen(false)} label={t('auth.' + mode)} className="auth-sheet">
      <form className="auth" onSubmit={submit}>
        <div className="auth-mark"><LogoMark size={46} spin /></div>
        <div className="seg" data-on={mode}>
          <i className="seg-pill" />
          <button type="button" className={mode === 'login' ? 'on' : ''} onClick={() => { setMode('login'); setErr('') }}>{t('auth.login')}</button>
          <button type="button" className={mode === 'signup' ? 'on' : ''} onClick={() => { setMode('signup'); setErr('') }}>{t('auth.signup')}</button>
        </div>
        <div className="auth-title" key={mode}>
          <h2>{mode === 'login' ? t('auth.welcomeBack') : t('auth.createTitle')}</h2>
          <p className="muted">{t('auth.sub')}</p>
        </div>
        <div className={'collapse' + (mode === 'signup' ? ' open' : '')}>
          <div>
            <label className="field">
              <input value={f.name} onChange={set('name')} autoComplete="name" required={mode === 'signup'} minLength={2} placeholder=" " tabIndex={mode === 'signup' ? 0 : -1} />
              <span>{t('auth.name')}</span>
            </label>
          </div>
        </div>
        <label className="field">
          <input type="email" value={f.email} onChange={set('email')} autoComplete="email" required placeholder=" " />
          <span>{t('auth.email')}</span>
        </label>
        <label className="field">
          <input type="password" value={f.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={mode === 'signup' ? 8 : 1} placeholder=" " />
          <span>{t('auth.password')}</span>
        </label>
        {mode === 'signup' && <small className="muted hint-line">{t('auth.pwHint')}</small>}
        {err && <p className="form-err" role="alert">{err}</p>}
        <button className={'btn btn-primary btn-xl' + (busy ? ' loading' : '')} disabled={busy}>
          <span>{mode === 'login' ? t('auth.login') : t('auth.signup')}</span>
        </button>
        <small className="muted center-text">{t('auth.guestNote')}</small>
      </form>
    </Sheet>
  )
}
