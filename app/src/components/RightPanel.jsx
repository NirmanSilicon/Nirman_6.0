import React, { useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  History,
  RefreshCw,
  Sliders,
  ShieldAlert,
  TrendingDown,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import { api } from '../api'

const VERDICT_BADGE = {
  illegal: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  'over-mined': 'bg-orange-500/20 text-orange-300 border-orange-500/40',
  depleted: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
  caution: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  safe: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
}

const STATUS_BADGE = {
  open: 'bg-rose-500/20 text-rose-300',
  escalated: 'bg-red-600/30 text-red-200',
  persisting: 'bg-amber-500/20 text-amber-300',
  resolved: 'bg-emerald-500/20 text-emerald-300',
}

export default function RightPanel({
  summary,
  alerts,
  selectedMine,
  zones,
  selectedZone,
  districts,
  mode,
  onSelectAlert,
  onSelectDistrict,
  onVerifyMine,
  verifying,
  onUpdateAssumptions,
}) {
  const [tab, setTab] = useState('alerts')
  const [trailAlertId, setTrailAlertId] = useState(null)
  const [trailData, setTrailData] = useState([])
  const [bulkDensity, setBulkDensity] = useState(3.4)
  const [worthwhileT, setWorthwhileT] = useState(180000)
  const [ndviThresh, setNdviThresh] = useState(-0.15)
  const [savingAssump, setSavingAssump] = useState(false)

  useEffect(() => {
    if (selectedMine?.assumptions) {
      setBulkDensity(selectedMine.assumptions.bulk_density_t_m3 ?? 2.5)
      setWorthwhileT(selectedMine.assumptions.worthwhile_threshold_t ?? 150000)
      setNdviThresh(selectedMine.assumptions.ndvi_loss_threshold ?? -0.15)
    }
    if (selectedMine && tab === 'alerts') {
      // Keep user in control, or let them inspect ledger tab easily
    }
  }, [selectedMine?.id])

  const loadTrail = async (alertId) => {
    if (trailAlertId === alertId) {
      setTrailAlertId(null)
      return
    }
    try {
      const res = await api.getAlertTrail(alertId)
      setTrailAlertId(alertId)
      setTrailData(res.trail || [])
    } catch {
      setTrailData([])
    }
  }

  const handleSaveAssumptions = async (e) => {
    e.preventDefault()
    if (!selectedMine) return
    setSavingAssump(true)
    try {
      await onUpdateAssumptions(selectedMine.id, {
        bulk_density_t_m3: Number(bulkDensity),
        worthwhile_threshold_t: Number(worthwhileT),
        ndvi_loss_threshold: Number(ndviThresh),
        max_permitted_overage_pct: 0.1,
      })
    } finally {
      setSavingAssump(false)
    }
  }

  const kpis = summary?.kpis || {}
  const activeScopeLabel = selectedMine ? selectedMine.name : 'All Odisha'
  const scopedForestLoss = selectedMine ? selectedMine.forest_loss_ha : kpis.forest_loss_ha
  const scopedExtracted = selectedMine ? selectedMine.extracted_m3 : kpis.extracted_m3
  const scopedRemaining = selectedMine ? selectedMine.remaining_t : kpis.remaining_t
  const scopedVerdict = selectedMine ? selectedMine.verdict : kpis.state_verdict

  const targetZone = selectedZone || (zones && zones[0]) || null

  const ledgerChartData = selectedMine
    ? [
        { name: 'Start', tonnes: Math.round((selectedMine.reserve_start_t || 0) / 1000), color: '#38bdf8' },
        { name: 'Extracted', tonnes: Math.round((selectedMine.extracted_t || 0) / 1000), color: '#f97316' },
        { name: 'Remaining', tonnes: Math.round((selectedMine.remaining_t || 0) / 1000), color: '#10b981' },
      ]
    : []

  const zoneExtChartData = (zones || []).slice(0, 8).map((z) => ({
    zone: z.id.split('__').pop().replace('z_', ''),
    extracted: Math.round(z.vol_extracted_m3 / 1000),
    permitted: Math.round(z.vol_permitted_m3 / 1000),
  }))

  return (
    <aside className="w-[370px] xl:w-[410px] bg-[#0b1120] border-l border-slate-800 flex flex-col overflow-hidden shrink-0">
      {/* KPI Header Cards */}
      <div className="p-3 border-b border-slate-800 space-y-2.5 bg-[#0d1424]">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Scope KPI Roll-up</div>
            <div className="text-xs font-bold text-white truncate">{activeScopeLabel}</div>
          </div>
          {scopedVerdict && (
            <span
              className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${
                VERDICT_BADGE[scopedVerdict] || VERDICT_BADGE.safe
              }`}
            >
              {scopedVerdict}
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="p-2 rounded-lg bg-slate-900/90 border border-slate-800">
            <div className="text-[10px] text-slate-400">Forest Lost</div>
            <div className="text-sm font-bold text-amber-300">{scopedForestLoss ?? 0} ha</div>
          </div>
          <div className="p-2 rounded-lg bg-slate-900/90 border border-slate-800">
            <div className="text-[10px] text-slate-400">Extracted</div>
            <div className="text-sm font-bold text-cyan-300">
              {scopedExtracted ? `${(scopedExtracted / 1e6).toFixed(2)}M m³` : '0 m³'}
            </div>
          </div>
          <div className="p-2 rounded-lg bg-slate-900/90 border border-slate-800">
            <div className="text-[10px] text-slate-400">Remaining</div>
            <div className="text-sm font-bold text-emerald-300">
              {scopedRemaining ? `${(scopedRemaining / 1e6).toFixed(2)}M t` : '0 t'}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-3 gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800 text-[11px]">
          <button
            onClick={() => setTab('alerts')}
            className={`py-1 rounded-md font-semibold transition ${
              tab === 'alerts' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Alerts ({alerts.length})
          </button>
          <button
            onClick={() => setTab('ledger')}
            className={`py-1 rounded-md font-semibold transition ${
              tab === 'ledger' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Zone &amp; Ledger
          </button>
          <button
            onClick={() => setTab('districts')}
            className={`py-1 rounded-md font-semibold transition ${
              tab === 'districts' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Districts ({districts.length})
          </button>
        </div>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {tab === 'alerts' && (
          <div className="space-y-2.5">
            <div className="text-[11px] text-slate-400 flex items-center justify-between">
              <span>Statewide Ranked Queue (worst first)</span>
              <span className="text-[10px] text-cyan-400">Sorted by Risk Score</span>
            </div>

            {alerts.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-400 text-center">
                No alerts match the current filter.
              </div>
            ) : (
              alerts.slice(0, 25).map((al, idx) => (
                <div
                  key={al.id}
                  className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition space-y-2"
                >
                  <div
                    onClick={() => {
                      onSelectAlert(al)
                      setTab('ledger')
                    }}
                    className="cursor-pointer space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono text-slate-400">
                        #{idx + 1} · {al.district_name}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${STATUS_BADGE[al.status] || 'bg-slate-800 text-slate-300'}`}>
                          {al.status}
                        </span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300">
                          Risk {al.risk_score}
                        </span>
                      </div>
                    </div>
                    <div className="text-xs font-semibold text-white leading-snug">{al.title}</div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>{al.mineral_type} · Confidence {al.confidence}%</span>
                      <span>Verified {al.last_verified_at}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
                    <button
                      onClick={() => loadTrail(al.id)}
                      className="inline-flex items-center gap-1 text-[10px] text-cyan-300 hover:text-cyan-200 font-medium"
                    >
                      <History className="w-3 h-3" />
                      {trailAlertId === al.id ? 'Hide Trail' : 'Alert Trail'}
                    </button>

                    {mode === 'regulator' ? (
                      <div className="flex items-center gap-1.5">
                        <a
                          href={api.evidencePackUrl(al.id, 'pdf', mode)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-200 border border-slate-700"
                        >
                          <FileText className="w-3 h-3 text-rose-300" />
                          PDF
                        </a>
                        <a
                          href={api.evidencePackUrl(al.id, 'zip', mode)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 hover:bg-emerald-500/25 text-[10px] text-emerald-300 border border-emerald-500/30"
                        >
                          <Download className="w-3 h-3" />
                          Evidence ZIP
                        </a>
                      </div>
                    ) : (
                      <span className="text-[10px] text-slate-500">Regulator export locked</span>
                    )}
                  </div>

                  {trailAlertId === al.id && (
                    <div className="bg-[#080d17] border border-slate-800 rounded-lg p-2 space-y-1.5 text-[10px]">
                      <div className="font-semibold text-slate-300">Closed-Loop Status Trail</div>
                      {trailData.map((t) => (
                        <div key={t.id} className="text-slate-400 leading-snug">
                          <span className="text-slate-500">[{t.observed_date}]</span>{' '}
                          <span className="text-cyan-300 font-semibold uppercase">{t.new_status}</span> — {t.note}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'ledger' && (
          selectedMine ? (
            <div className="space-y-3.5">
              {/* Mine Header + Closed-Loop Verify */}
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-white">{selectedMine.name}</div>
                    <div className="text-[11px] text-slate-400">
                      {selectedMine.mineral_type} · {selectedMine.lease_area_ha} ha ·{' '}
                      <span className="text-amber-300">{selectedMine.boundary_source}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => onVerifyMine(selectedMine.id)}
                    disabled={verifying}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-[11px] font-semibold shrink-0"
                  >
                    <RefreshCw className={`w-3 h-3 ${verifying ? 'animate-spin' : ''}`} />
                    {verifying ? 'Verifying...' : 'Verify 2025-11'}
                  </button>
                </div>

                {/* Confidence Breakdown */}
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="text-slate-400">Audit Confidence Score</span>
                    <span className="font-bold text-white">{selectedMine.confidence}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${
                        selectedMine.confidence >= 75
                          ? 'bg-emerald-400'
                          : selectedMine.confidence >= 55
                          ? 'bg-amber-400'
                          : 'bg-rose-400'
                      }`}
                      style={{ width: `${selectedMine.confidence}%` }}
                    />
                  </div>
                  <ul className="mt-1.5 space-y-0.5 text-[10px] text-slate-400">
                    {(selectedMine.confidence_reasons || []).map((r, i) => (
                      <li key={i}>• {r}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Selected 250m Zone Inspector */}
              {targetZone && (
                <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-200">
                      250 m Zone: <span className="font-mono text-cyan-300">{targetZone.id.split('__').pop()}</span>
                    </span>
                    <span
                      className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${
                        VERDICT_BADGE[targetZone.verdict] || VERDICT_BADGE.safe
                      }`}
                    >
                      {targetZone.verdict}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="bg-slate-950/60 p-2 rounded border border-slate-800/80">
                      <div className="text-[10px] text-slate-400">NDVI Δ / Forest Loss</div>
                      <div className="font-semibold text-amber-300">
                        {targetZone.ndvi_delta} / {targetZone.forest_loss_ha} ha
                      </div>
                    </div>
                    <div className="bg-slate-950/60 p-2 rounded border border-slate-800/80">
                      <div className="text-[10px] text-slate-400">Extraction Status</div>
                      <div className="font-semibold text-cyan-300">{targetZone.extraction_status}</div>
                    </div>
                    <div className="bg-slate-950/60 p-2 rounded border border-slate-800/80">
                      <div className="text-[10px] text-slate-400">Slope Safety (InSAR Roadmap)</div>
                      <div className="font-semibold text-slate-100">
                        {targetZone.slope_deg}° ({targetZone.safety_tier.toUpperCase()})
                      </div>
                    </div>
                    <div className="bg-slate-950/60 p-2 rounded border border-slate-800/80">
                      <div className="text-[10px] text-slate-400">Depleted?</div>
                      <div className="font-semibold text-purple-300">
                        {targetZone.is_depleted ? 'YES (Below threshold)' : 'No'}
                      </div>
                    </div>
                  </div>
                  <div className="p-2 rounded bg-amber-500/10 border border-amber-500/25 text-[10px] text-amber-200">
                    <strong>RF Mineral-Indicative:</strong> {targetZone.mineral_class} ({Math.round(targetZone.mineral_score * 100)}%) ·
                    Ferric {targetZone.ferric_index} · Ferrous {targetZone.ferrous_index} · Laterite {targetZone.laterite_index}.
                    <em> Mineral-indicative, not sub-surface proof.</em>
                  </div>
                </div>
              )}

              {/* Live Reserve Ledger Chart */}
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <div className="text-xs font-bold text-white mb-2 flex items-center gap-1.5">
                  <TrendingDown className="w-3.5 h-3.5 text-emerald-400" />
                  Live Reserve Ledger (Thousand Tonnes)
                </div>
                <div className="h-36">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={ledgerChartData}>
                      <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                      <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: 11 }}
                      />
                      <Bar dataKey="tonnes" radius={[4, 4, 0, 0]}>
                        {ledgerChartData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Zone Extraction vs Permitted Chart */}
              {zoneExtChartData.length > 0 && (
                <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                  <div className="text-xs font-bold text-white mb-2">
                    Zone Extraction vs Permitted (k m³)
                  </div>
                  <div className="h-36">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={zoneExtChartData}>
                        <XAxis dataKey="zone" tick={{ fill: '#94a3b8', fontSize: 9 }} />
                        <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: 11 }}
                        />
                        <Bar dataKey="permitted" fill="#334155" name="Permitted" radius={[3, 3, 0, 0]} />
                        <Bar dataKey="extracted" fill="#f97316" name="Extracted" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {/* Assumptions Panel */}
              <form
                onSubmit={handleSaveAssumptions}
                className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2.5"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                  <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                  Reserve &amp; Depletion Assumptions
                </div>
                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Density (t/m³)</label>
                    <input
                      type="number"
                      step="0.05"
                      value={bulkDensity}
                      disabled={mode !== 'regulator'}
                      onChange={(e) => setBulkDensity(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-100 disabled:opacity-60"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Depleted &lt; (t)</label>
                    <input
                      type="number"
                      step="10000"
                      value={worthwhileT}
                      disabled={mode !== 'regulator'}
                      onChange={(e) => setWorthwhileT(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-100 disabled:opacity-60"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">NDVI Loss Δ</label>
                    <input
                      type="number"
                      step="0.02"
                      value={ndviThresh}
                      disabled={mode !== 'regulator'}
                      onChange={(e) => setNdviThresh(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-100 disabled:opacity-60"
                    />
                  </div>
                </div>
                {mode === 'regulator' && (
                  <button
                    type="submit"
                    disabled={savingAssump}
                    className="w-full py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-cyan-300 border border-slate-700 transition"
                  >
                    {savingAssump ? 'Recomputing...' : 'Apply Assumptions & Recompute'}
                  </button>
                )}
              </form>
            </div>
          ) : (
            <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-400 text-center space-y-2">
              <AlertTriangle className="w-5 h-5 text-amber-400 mx-auto" />
              <p>Select any mine on the Odisha map or click an alert to inspect its 250 m zone grid, reserve ledger, and confidence breakdown.</p>
            </div>
          )
        )}

        {tab === 'districts' && (
          <div className="space-y-2">
            {districts.map((d) => (
              <button
                key={d.id}
                onClick={() => onSelectDistrict(d.id, true)}
                className="w-full text-left p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">{d.name}</span>
                  <span
                    className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded border ${
                      VERDICT_BADGE[d.rolled_verdict] || VERDICT_BADGE.safe
                    }`}
                  >
                    {d.rolled_verdict}
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 mt-1">
                  Belts: {(d.mineral_belts || []).join(', ')}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-300 mt-1.5">
                  <span>Mines: {d.total_mines} · Alerts: {d.active_alerts}</span>
                  <span>Forest lost: {d.forest_loss_ha} ha</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </aside>
  )
}

