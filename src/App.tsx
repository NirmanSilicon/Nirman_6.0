import { useCallback, useEffect, useRef, useState } from 'react'
import { AppProvider, useApp } from './state'
import TopBar from './components/TopBar'
import { PAGES } from './components/TabBar'
import AuthSheet from './components/AuthSheet'
import Home from './components/Home'
import MapPage from './components/MapPage'
import Impact from './components/Impact'
import About from './components/About'
import CameraScreen from './components/CameraScreen'
import Analyzing from './components/Analyzing'
import Result from './components/Result'
import Toast from './components/Toast'
import ScanFab from './components/ScanFab'
import { analyzeBoard, makeThumb } from './services/analyze'
import { withViewTransition } from './lib/motion'
import type { Analysis, Page } from './types'

type Flow = null | 'camera' | 'analyzing' | 'result'
type Origin = { x: number; y: number; rect?: DOMRect } | undefined

const readPage = (): Page => { const h = location.hash.replace('#', '') as Page; return PAGES.includes(h) ? h : 'home' }

function Shell() {
  const { authOpen, recordScan, toast, t } = useApp()
  const [page, setPage] = useState<Page>(readPage)
  const [flow, setFlow] = useState<Flow>(null)
  const [origin, setOrigin] = useState<Origin>()
  const [imageUrl, setImageUrl] = useState('')
  const [analysis, setAnalysis] = useState<Analysis | null>(null)
  const [holdUnder, setHoldUnder] = useState(false)
  const token = useRef(0)
  const pageRef = useRef(page)
  pageRef.current = page

  useEffect(() => {
    const onHash = () => {
      const next = readPage()
      const dir = PAGES.indexOf(next) >= PAGES.indexOf(pageRef.current) ? 'fwd' : 'back'
      withViewTransition(() => { setPage(next); window.scrollTo(0, 0) }, dir)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  useEffect(() => {
    const onPop = () => { token.current++; setFlow(null) }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const go = (p: Page) => {
    if (location.hash === '#' + p || (p === 'home' && !location.hash && page === 'home')) { window.scrollTo({ top: 0, behavior: 'smooth' }); return }
    location.hash = p
  }
  const openCamera = (o?: Origin) => { setOrigin(o); history.pushState({ flow: 'camera' }, ''); setFlow('camera') }
  const closeFlow = () => { token.current++; if (history.state?.flow) history.back(); else setFlow(null) }

  const handleImage = useCallback(async (blob: Blob) => {
    const mine = ++token.current
    setImageUrl((old) => { if (old) URL.revokeObjectURL(old); return URL.createObjectURL(blob) })
    setAnalysis(null)
    if (!history.state?.flow) history.pushState({ flow: 'analyzing' }, '')
    setFlow('analyzing')
    try {
      const [res] = await Promise.all([analyzeBoard(blob), new Promise((r) => setTimeout(r, 4200))])
      if (mine !== token.current) return
      const url = URL.createObjectURL(blob)
      const thumb = await makeThumb(url); URL.revokeObjectURL(url)
      setAnalysis(res)
      recordScan(res, thumb)
      // let the "100%" state land before the result slides up
      await new Promise((r) => setTimeout(r, 450))
      if (mine !== token.current) return
      history.replaceState({ flow: 'result' }, '')
      setHoldUnder(true)
      setFlow('result')
      setTimeout(() => setHoldUnder(false), 800)
    } catch (e) {
      if (mine !== token.current) return
      toast((e as Error).message || t('error.generic'))
      closeFlow()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recordScan])

  useEffect(() => {
    if (flow !== 'result') return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.sheet-layer')) closeFlow() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flow])

  return (
    <>
      <div className={'app' + (flow ? ' behind' : '')} aria-hidden={flow ? true : undefined}>
        <TopBar page={page} go={go} />
        <div className="view" key={page}>
          {page === 'home' && <Home onScan={openCamera} onUpload={handleImage} go={go} />}
          {page === 'map' && <MapPage />}
          {page === 'impact' && <Impact onScan={openCamera} />}
          {page === 'about' && <About />}
        </div>
      </div>
      <ScanFab page={page} hidden={!!flow || !!authOpen} onScan={openCamera} />
      {flow === 'camera' && <CameraScreen origin={origin} onCapture={handleImage} onClose={closeFlow} />}
      {(flow === 'analyzing' || (flow === 'result' && (!analysis || holdUnder))) && <Analyzing imageUrl={imageUrl} done={!!analysis} />}
      {flow === 'result' && analysis && (
        <Result key={analysis.scanId} analysis={analysis} imageUrl={imageUrl} onBack={closeFlow}
          onRescan={() => { setOrigin(undefined); setFlow('camera') }} />
      )}
      {authOpen && <AuthSheet key={String(authOpen)} />}
      <Toast />
    </>
  )
}

export default function App() { return <AppProvider><Shell /></AppProvider> }
