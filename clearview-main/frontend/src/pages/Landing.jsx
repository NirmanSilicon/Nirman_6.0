import { ArrowRight, Lock } from 'lucide-react'
import { useState } from 'react'
import { api } from '../api.js'
import { useT } from '../i18n.jsx'

export default function Landing({ initialized, reason, onSignedIn }) {
  const { t, lang, setLang } = useT()
  const [passcode, setPasscode] = useState('')
  const [error, setError] = useState(reason === 'session_expired' ? t('session_expired') : '')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!initialized && passcode.length < 8) return setError(t('passcode_short'))
    setBusy(true)
    try {
      const r = initialized
        ? await api('/auth/login', { method: 'POST', body: { passcode } })
        : await api('/auth/setup', { method: 'POST', body: { passcode, language: lang } })
      onSignedIn(r.token, initialized ? r.language : lang, !initialized)
    } catch (err) {
      setError(err.code === 'wrong_passcode' ? t('wrong_passcode') : err.code === 'network' ? t('err_network') : t('err_generic'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="welcome-bg">
      <div style={{ width: 'min(980px, 100%)', display: 'grid', gridTemplateColumns: 'minmax(0,1.15fr) minmax(0,1fr)', gap: 48, alignItems: 'center' }}>
        <div>
          <div className="row" style={{ marginBottom: 28 }}>
            <div className="brand-mark" style={{ background: 'var(--wine-900)' }}><span style={{ borderColor: '#f6efe4' }} /></div>
            <div className="brand-name" style={{ color: 'var(--wine-900)' }}>ClearView</div>
          </div>
          <h1 className="h1" style={{ fontSize: 44, lineHeight: 1.08 }}>{t('welcome_title')}</h1>
          <p className="lede mt-3">{t('welcome_sub')}</p>
          <p className="row small muted mt-3"><Lock size={14} /> {t('private_note')}</p>
        </div>

        <form className="card card-pad stack" onSubmit={submit} style={{ padding: 28 }}>
          <div>
            <div className="eyebrow">{t('choose_lang')}</div>
            <div className="row mt-2">
              {[['en', 'English'], ['hi', 'हिंदी']].map(([code, name]) => (
                <button type="button" key={code} className={`btn ${lang === code ? '' : 'secondary'}`} style={{ flex: 1 }}
                  onClick={() => setLang(code)}>{name}</button>
              ))}
            </div>
          </div>
          <hr className="sep" style={{ margin: '4px 0' }} />
          <div className="field">
            <label htmlFor="pc">{initialized ? t('signin') : t('set_passcode')}</label>
            <input id="pc" className="input" type="password" autoFocus value={passcode} autoComplete={initialized ? 'current-password' : 'new-password'}
              onChange={(e) => setPasscode(e.target.value)} placeholder={t('passcode')} />
            <div className="hint">{initialized ? t('enter_passcode') : t('passcode_hint')}</div>
          </div>
          {error && <div className="badge risk" style={{ whiteSpace: 'normal', borderRadius: 8, padding: '8px 10px' }}>{error}</div>}
          <button className="btn lg" disabled={busy || !passcode}>
            {initialized ? t('signin') : t('start')} <ArrowRight size={17} />
          </button>
        </form>
      </div>
    </div>
  )
}
