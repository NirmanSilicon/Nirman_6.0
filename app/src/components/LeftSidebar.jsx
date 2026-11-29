import React, { useState } from 'react'
import {
  Layers,
  ShieldAlert,
  Trees,
  Mountain,
  Sparkles,
  Activity,
  Upload,
  Radar,
  Filter,
  Image as ImageIcon,
} from 'lucide-react'

const LAYERS = [
  { id: 'verdict', label: 'Overall Verdict', desc: 'Safe / Caution / Depleted / Over-mined / Illegal', icon: ShieldAlert },
  { id: 'ndvi', label: 'NDVI Change', desc: 'Forest & vegetation loss (ha)', icon: Trees },
  { id: 'extraction', label: 'Extraction Audit', desc: 'DEM volume vs approved plan (m³)', icon: Mountain },
  {
    id: 'mineral',
    label: 'Mineral-Indicative',
    desc: 'Band ratios + RF (not sub-surface proof)',
    icon: Sparkles,
  },
  {
    id: 'safety',
    label: 'Safety Slope Map',
    desc: 'Green/Yellow/Red · InSAR Roadmap',
    icon: Activity,
  },
]

export default function LeftSidebar({
  activeLayer,
  setActiveLayer,
  showRasterOverlay,
  setShowRasterOverlay,
  selectedDistrict,
  setSelectedDistrict,
  selectedMineral,
  setSelectedMineral,
  selectedVerdict,
  setSelectedVerdict,
  districts,
  mineralTypes,
  mode,
  onOpenImportModal,
  onOpenAutoDetectModal,
}) {
  const [collapsedTools, setCollapsedTools] = useState(false)

  return (
    <aside className="w-64 bg-[#0b1120] border-r border-slate-800 flex flex-col justify-between overflow-y-auto shrink-0">
      <div className="p-3.5 space-y-5">
        {/* Layer Toggles */}
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            Audit Map Layers
          </div>
          <div className="space-y-1.5">
            {LAYERS.map((l) => {
              const Icon = l.icon
              const active = activeLayer === l.id
              return (
                <button
                  key={l.id}
                  onClick={() => setActiveLayer(l.id)}
                  className={`w-full text-left p-2 rounded-lg border transition flex items-start gap-2.5 ${
                    active
                      ? 'bg-cyan-500/12 border-cyan-500/50 text-white'
                      : 'bg-slate-900/60 border-slate-800/90 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${active ? 'text-cyan-400' : 'text-slate-400'}`} />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      {l.label}
                      {l.id === 'safety' && (
                        <span className="text-[9px] px-1 py-0.2 rounded bg-slate-800 text-amber-300 border border-slate-700">
                          InSAR Roadmap
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 leading-tight mt-0.5">{l.desc}</div>
                  </div>
                </button>
              )
            })}
          </div>

          {activeLayer === 'mineral' && (
            <div className="mt-2 p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[10px] text-amber-200 leading-snug">
              <strong>Notice:</strong> Mineral-indicative, not sub-surface proof. Based on Sentinel-2 surface
              band ratios + Random Forest.
            </div>
          )}

          <label className="mt-2.5 flex items-center gap-2 text-xs text-slate-300 cursor-pointer bg-slate-900/60 border border-slate-800 rounded-lg px-2.5 py-2">
            <input
              type="checkbox"
              checked={showRasterOverlay}
              onChange={(e) => setShowRasterOverlay(e.target.checked)}
              className="accent-cyan-400"
            />
            <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
            <span>Overlay Satellite Raster PNG</span>
          </label>
        </div>

        {/* Odisha Scope Filters */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <Filter className="w-3.5 h-3.5 text-emerald-400" />
            Odisha Scope Filters
          </div>

          <div>
            <label className="block text-[10px] text-slate-400 mb-1">District (Odisha)</label>
            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
            >
              <option value="">All Odisha Districts</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.total_mines})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Mineral Belt</label>
            <select
              value={selectedMineral}
              onChange={(e) => setSelectedMineral(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
            >
              <option value="">All Minerals</option>
              {mineralTypes.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] text-slate-400 mb-1">Verdict Filter</label>
            <select
              value={selectedVerdict}
              onChange={(e) => setSelectedVerdict(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
            >
              <option value="">All Verdicts</option>
              <option value="illegal">Illegal (Outside Lease)</option>
              <option value="over-mined">Over-mined</option>
              <option value="depleted">Depleted</option>
              <option value="caution">Caution</option>
              <option value="safe">Safe</option>
            </select>
          </div>
        </div>

        {/* Regulator-only Boundary / AOI Tools */}
        <div className="pt-1 border-t border-slate-800">
          <button
            onClick={() => setCollapsedTools(!collapsedTools)}
            className="w-full flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2"
          >
            <span>Boundary &amp; AOI Tools</span>
            <span className="text-[10px] text-slate-500">{collapsedTools ? '+' : '−'}</span>
          </button>

          {!collapsedTools && (
            mode === 'regulator' ? (
              <div className="space-y-2">
                <button
                  onClick={onOpenImportModal}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-100 font-medium transition"
                >
                  <Upload className="w-3.5 h-3.5 text-emerald-400" />
                  Import Lease &amp; Plan
                </button>
                <button
                  onClick={onOpenAutoDetectModal}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-100 font-medium transition"
                >
                  <Radar className="w-3.5 h-3.5 text-amber-400" />
                  Auto-Detect Mine Footprint
                </button>
                <p className="text-[10px] text-slate-500 leading-snug">
                  All boundaries are strictly clipped to Odisha. Auto-detected pits receive lower confidence.
                </p>
              </div>
            ) : (
              <div className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 text-[11px] text-slate-400">
                Public Read-Only Mode active. Switch to <strong className="text-slate-200">Regulator</strong> in the
                top bar to upload lease polygons, tune assumptions, or export Evidence Packs.
              </div>
            )
          )}
        </div>
      </div>
    </aside>
  )
}

