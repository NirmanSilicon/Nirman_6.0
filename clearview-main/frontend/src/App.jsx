import { useCallback, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { api, getToken, setToken } from './api.js'
import { useT } from './i18n.jsx'
import Layout from './components/Layout.jsx'
import { Spinner } from './components/ui.jsx'
import Landing from './pages/Landing.jsx'
import Onboarding from './pages/Onboarding.jsx'
import Today from './pages/Today.jsx'
import ImpactPage from './pages/Impact.jsx'
import Operations from './pages/Operations.jsx'
import Finance from './pages/Finance.jsx'
import Signals from './pages/Signals.jsx'
import Ask from './pages/Ask.jsx'
import Decisions from './pages/Decisions.jsx'
import Settings from './pages/Settings.jsx'

export default function App() {
  const { setLang } = useT()
  const nav = useNavigate()
  const [state, setState] = useState({ loading: true, initialized: false, authed: !!getToken(), reason: null })

  const refresh = useCallback(async () => {
    try {
      const s = await api('/auth/state')
      setState((x) => ({ ...x, loading: false, initialized: s.initialized }))
    } catch {
      setState((x) => ({ ...x, loading: false }))
    }
  }, [])

  useEffect(() => {
    refresh()
    const onSignout = (e) => {
      setState((x) => ({ ...x, authed: false, reason: e.detail }))
      nav('/welcome')
    }
    window.addEventListener('clearview:signout', onSignout)
    return () => window.removeEventListener('clearview:signout', onSignout)
  }, [refresh, nav])

  const onSignedIn = (token, language, isNew) => {
    setToken(token)
    if (language) setLang(language)
    setState((x) => ({ ...x, authed: true, initialized: true, reason: null }))
    nav(isNew ? '/setup' : '/today')
  }

  if (state.loading) return <div className="welcome-bg"><Spinner /></div>

  if (!state.authed) {
    return (
      <Routes>
        <Route path="*" element={<Landing initialized={state.initialized} reason={state.reason} onSignedIn={onSignedIn} />} />
      </Routes>
    )
  }

  return (
    <Layout onSignout={() => { setToken(null); setState((x) => ({ ...x, authed: false })); refresh() }}>
      <Routes>
        <Route path="/setup" element={<Onboarding />} />
        <Route path="/today" element={<Today />} />
        <Route path="/impact/:id" element={<ImpactPage />} />
        <Route path="/operations" element={<Operations />} />
        <Route path="/finance" element={<Finance />} />
        <Route path="/signals" element={<Signals />} />
        <Route path="/ask" element={<Ask />} />
        <Route path="/decisions" element={<Decisions />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/today" replace />} />
      </Routes>
    </Layout>
  )
}
