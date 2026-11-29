import React, { useCallback, useEffect, useState } from 'react'
import { api } from './api'
import LandingHero from './components/LandingHero'
import TopBar from './components/TopBar'
import LeftSidebar from './components/LeftSidebar'
import OdishaMap from './components/OdishaMap'
import RightPanel from './components/RightPanel'
import HonestLimitsFooter from './components/HonestLimitsFooter'
import { AutoDetectModal, ImportLeaseModal } from './components/BoundaryModals'

const LAYER_TO_RASTER = {
  verdict: 'dem_diff',
  ndvi: 'ndvi_diff',
  extraction: 'dem_diff',
  mineral: 'mineral_indicative',
  safety: 'safety',
}

export default function App() {
  const [view, setView] = useState('landing')
  const [mode, setMode] = useState('regulator')
  const [summary, setSummary] = useState(null)
  const [odishaBoundary, setOdishaBoundary] = useState(null)
  const [mines, setMines] = useState([])
  const [minesGeojson, setMinesGeojson] = useState(null)
  const [alerts, setAlerts] = useState([])

  const [selectedDistrict, setSelectedDistrict] = useState('')
  const [selectedMineral, setSelectedMineral] = useState('')
  const [selectedVerdict, setSelectedVerdict] = useState('')
  const [searchQuery, setSearchQuery] = useState('')

  const [selectedMine, setSelectedMine] = useState(null)
  const [zones, setZones] = useState([])
  const [zonesGeojson, setZonesGeojson] = useState(null)
  const [selectedZone, setSelectedZone] = useState(null)

  const [activeLayer, setActiveLayer] = useState('verdict')
  const [showRasterOverlay, setShowRasterOverlay] = useState(false)
  const [rasterMeta, setRasterMeta] = useState(null)

  const [dateA, setDateA] = useState('2023-03-15')
  const [dateB, setDateB] = useState('2025-03-15')
  const [auditing, setAuditing] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [toast, setToast] = useState('')

  const [importOpen, setImportOpen] = useState(false)
  const [autoDetectOpen, setAutoDetectOpen] = useState(false)

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 4000)
  }

  const refreshStateData = useCallback(async () => {
    const [sumRes, minesRes, alertsRes] = await Promise.all([
      api.getDashboardSummary(),
      api.listMines({
        district: selectedDistrict,
        mineral_type: selectedMineral,
        verdict: selectedVerdict,
      }),
      api.listAlerts({
        district: selectedDistrict,
        mineral_type: selectedMineral,
      }),
    ])
    setSummary(sumRes)
    setMines(minesRes.mines || [])
    setMinesGeojson(minesRes.geojson)
    setAlerts(alertsRes.alerts || [])
  }, [selectedDistrict, selectedMineral, selectedVerdict])

  useEffect(() => {
    api.getOdishaBoundary().then(setOdishaBoundary).catch(() => {})
  }, [])

  useEffect(() => {
    refreshStateData().catch(() => {})
  }, [refreshStateData])

  const loadMine = useCallback(async (mineId, targetZoneId = null) => {
    if (!mineId) return
    const [detailRes, zonesRes] = await Promise.all([
      api.getMineDetail(mineId),
      api.getMineZones(mineId),
    ])
    setSelectedMine(detailRes.mine)
    setZones(zonesRes.zones || [])
    setZonesGeojson(zonesRes)
    const foundZone = targetZoneId
      ? (zonesRes.zones || []).find((z) => z.id === targetZoneId)
      : (zonesRes.zones || [])[0]
    setSelectedZone(foundZone || null)
  }, [])

  useEffect(() => {
    if (!showRasterOverlay || !selectedMine) {
      setRasterMeta(null)
      return
    }
    const rasterLayer = LAYER_TO_RASTER[activeLayer] || 'dem_diff'
    api
      .getRasterMeta(selectedMine.id, rasterLayer, dateB)
      .then(setRasterMeta)
      .catch(() => setRasterMeta(null))
  }, [showRasterOverlay, selectedMine?.id, activeLayer, dateB])

  const handleRunAudit = async () => {
    setAuditing(true)
    try {
      const payload = {
        mine_id: selectedMine?.id || null,
        district_id: !selectedMine && selectedDistrict ? selectedDistrict : null,
        date_a: dateA,
        date_b: dateB,
      }
      const queued = await api.runAudit(payload)
      // Poll job completion
      for (let i = 0; i < 30; i += 1) {
        const res = await api.pollJob(queued.job_id)
        if (res.job?.status === 'completed') break
        if (res.job?.status === 'failed') throw new Error(res.job?.error_message || 'Audit failed')
        await new Promise((r) => setTimeout(r, 400))
      }
      await refreshStateData()
      if (selectedMine) await loadMine(selectedMine.id, selectedZone?.id)
      showToast('Satellite audit completed & cache updated.')
    } catch (err) {
      showToast(err.message || 'Audit failed')
    } finally {
      setAuditing(false)
    }
  }

  const handleVerifyMine = async (mineId) => {
    setVerifying(true)
    try {
      const res = await api.verifyMine(mineId, '2025-11-15')
      await refreshStateData()
      await loadMine(mineId, selectedZone?.id)
      const transitions = res.audit_run?.summary?.history_transitions ?? 0
      showToast(`Closed-loop verify complete (${transitions} alert status updates).`)
    } catch (err) {
      showToast(err.message || 'Verification failed')
    } finally {
      setVerifying(false)
    }
  }

  const handleUpdateAssumptions = async (mineId, payload) => {
    await api.updateAssumptions(mineId, payload)
    await refreshStateData()
    await loadMine(mineId, selectedZone?.id)
    showToast('Reserve ledger & depletion thresholds recalculated.')
  }

  const handleSelectDistrict = (districtId, clearMine = false) => {
    setSelectedDistrict(districtId)
    if (clearMine) {
      setSelectedMine(null)
      setZones([])
      setZonesGeojson(null)
      setSelectedZone(null)
    }
  }

  const handleResetStateView = () => {
    setSelectedDistrict('')
    setSelectedMineral('')
    setSelectedVerdict('')
    setSelectedMine(null)
    setZones([])
    setZonesGeojson(null)
    setSelectedZone(null)
  }

  if (view === 'landing') {
    return (
      <LandingHero
        summary={summary}
        onEnterDashboard={(chosenMode) => {
          setMode(chosenMode)
          setView('dashboard')
        }}
      />
    )
  }

  return (
    <div className="h-screen flex flex-col bg-[#080d17] text-slate-100 overflow-hidden">
      <TopBar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        dateA={dateA}
        setDateA={setDateA}
        dateB={dateB}
        setDateB={setDateB}
        onRunAudit={handleRunAudit}
        auditing={auditing}
        mode={mode}
        setMode={setMode}
        isDemo={Boolean(summary?.demo_mode)}
        onGoHome={() => setView('landing')}
        mines={mines}
        onSelectMine={(id) => loadMine(id)}
      />

      {toast && (
        <div className="fixed bottom-12 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs shadow-xl">
          {toast}
        </div>
      )}

      <div className="flex-1 flex overflow-hidden">
        <LeftSidebar
          activeLayer={activeLayer}
          setActiveLayer={setActiveLayer}
          showRasterOverlay={showRasterOverlay}
          setShowRasterOverlay={setShowRasterOverlay}
          selectedDistrict={selectedDistrict}
          setSelectedDistrict={(d) => handleSelectDistrict(d, true)}
          selectedMineral={selectedMineral}
          setSelectedMineral={setSelectedMineral}
          selectedVerdict={selectedVerdict}
          setSelectedVerdict={setSelectedVerdict}
          districts={summary?.districts || []}
          mineralTypes={summary?.mineral_types || []}
          mode={mode}
          onOpenImportModal={() => setImportOpen(true)}
          onOpenAutoDetectModal={() => setAutoDetectOpen(true)}
        />

        <OdishaMap
          odishaBoundary={odishaBoundary}
          minesGeojson={minesGeojson}
          mines={mines}
          selectedMine={selectedMine}
          zonesGeojson={zonesGeojson}
          selectedZone={selectedZone}
          activeLayer={activeLayer}
          showRasterOverlay={showRasterOverlay}
          rasterMeta={rasterMeta}
          selectedDistrict={selectedDistrict}
          districts={summary?.districts || []}
          onSelectDistrict={(d) => handleSelectDistrict(d, true)}
          onSelectMine={(id) => loadMine(id)}
          onSelectZone={(zid) => setSelectedZone(zones.find((z) => z.id === zid) || null)}
          onResetStateView={handleResetStateView}
        />

        <RightPanel
          summary={summary}
          alerts={alerts}
          selectedMine={selectedMine}
          zones={zones}
          selectedZone={selectedZone}
          districts={summary?.districts || []}
          mode={mode}
          onSelectAlert={(al) => loadMine(al.mine_id, al.zone_id)}
          onSelectDistrict={(d) => handleSelectDistrict(d, true)}
          onVerifyMine={handleVerifyMine}
          verifying={verifying}
          onUpdateAssumptions={handleUpdateAssumptions}
        />
      </div>

      <HonestLimitsFooter isDemo={Boolean(summary?.demo_mode)} />

      <ImportLeaseModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImportJson={async (payload) => {
          const res = await api.importLeaseJson(payload)
          await refreshStateData()
          await loadMine(res.mine.id)
          showToast(`Imported & audited ${res.mine.name}`)
        }}
        onImportFile={async (fd) => {
          const res = await api.importLeaseFile(fd)
          await refreshStateData()
          await loadMine(res.mine.id)
          showToast(`Imported & audited ${res.mine.name}`)
        }}
      />

      <AutoDetectModal
        open={autoDetectOpen}
        onClose={() => setAutoDetectOpen(false)}
        onAutoDetect={async (payload) => {
          const res = await api.autoDetectMine(payload)
          await refreshStateData()
          await loadMine(res.mine.id)
          showToast(`Auto-detected ${res.mine.name} (lower confidence)`)
        }}
      />
    </div>
  )
}

