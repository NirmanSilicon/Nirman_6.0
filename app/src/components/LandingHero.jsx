import React from 'react'
import {
  ShieldAlert,
  Trees,
  Mountain,
  Layers,
  ArrowRight,
  Eye,
  Lock,
  Sparkles,
} from 'lucide-react'

export default function LandingHero({ summary, onEnterDashboard }) {
  const kpis = summary?.kpis || {}
  const isDemo = summary?.demo_mode

  const questions = [
    {
      icon: Sparkles,
      q: 'Are minerals there?',
      desc: 'Sentinel-2 ferric, ferrous & laterite ratios + Random Forest classifier (indicative, not sub-surface proof).',
      color: 'text-amber-400',
    },
    {
      icon: Mountain,
      q: 'How much has been mined?',
      desc: 'Multi-date terrain DEM differencing per 250 m zone compared against uploaded approved mining plans.',
      color: 'text-cyan-400',
    },
    {
      icon: ShieldAlert,
      q: 'Exhausted, over-mined or safe?',
      desc: 'Live reserve ledger, worthwhile depletion thresholds, outside-lease checks, and statewide risk ranking.',
      color: 'text-rose-400',
    },
    {
      icon: Trees,
      q: 'What forest was lost?',
      desc: 'Pixel-level NDVI change detection reporting hectares of vegetation & canopy lost per zone.',
      color: 'text-emerald-400',
    },
  ]

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col justify-between">
      <header className="border-b border-slate-800/80 px-6 py-4 flex items-center justify-between max-w-7xl w-full mx-auto">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center text-slate-950 font-black text-lg shadow-lg shadow-emerald-500/20">
            M
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg tracking-tight text-white">mineaudit.ai</span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                Team NEXORA
              </span>
            </div>
            <p className="text-xs text-slate-400">Odisha Satellite Mine Audit Intelligence</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {isDemo && (
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
              DEMO_MODE · Sample Odisha Dataset
            </span>
          )}
          <span className="text-xs text-slate-400 hidden sm:inline">
            Free Open Data · Sentinel-2 + Copernicus DEM + OSM
          </span>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-6 py-12 flex-1 flex flex-col justify-center gap-10">
        <div className="grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
              <Layers className="w-3.5 h-3.5" />
              State (Odisha) → District → Mine/Lease → 250 m Zone Grid
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
              One state. Every mine.{' '}
              <span className="bg-gradient-to-r from-emerald-400 via-cyan-400 to-amber-300 bg-clip-text text-transparent">
                One verdict.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
              An AI-powered satellite audit platform covering Odisha&apos;s iron, manganese, chromite
              (Sukinda), coal (Talcher &amp; IB Valley), and bauxite belts — helping scarce
              inspectors prioritize the highest-risk mines first using zero new ground hardware.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => onEnterDashboard('regulator')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition shadow-lg shadow-emerald-500/25"
              >
                <Lock className="w-4 h-4" />
                Enter Regulator Dashboard
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onEnterDashboard('public')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-sm border border-slate-700 transition"
              >
                <Eye className="w-4 h-4 text-cyan-400" />
                Open Public Read-Only Map
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#0f172a] border border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Odisha Live Roll-up
              </span>
              {isDemo && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                  SAMPLE DATA
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="text-xs text-slate-400">Audited Mines</div>
                <div className="text-2xl font-bold text-white mt-1">{kpis.total_mines ?? 6}</div>
                <div className="text-[11px] text-cyan-400 mt-0.5">{kpis.total_zones_250m ?? '—'} zones (250 m)</div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="text-xs text-slate-400">Active Ranked Alerts</div>
                <div className="text-2xl font-bold text-rose-400 mt-1">{kpis.active_alerts ?? '—'}</div>
                <div className="text-[11px] text-emerald-400 mt-0.5">{kpis.resolved_alerts ?? 0} closed-loop resolved</div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="text-xs text-slate-400">Forest / Veg Lost</div>
                <div className="text-2xl font-bold text-amber-300 mt-1">{kpis.forest_loss_ha ?? '—'} ha</div>
                <div className="text-[11px] text-slate-400 mt-0.5">NDVI change audit</div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="text-xs text-slate-400">Est. Remaining Reserve</div>
                <div className="text-2xl font-bold text-emerald-300 mt-1">
                  {kpis.remaining_t ? `${(kpis.remaining_t / 1e6).toFixed(1)}M t` : '—'}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">{kpis.depleted_zones ?? 0} depleted zones</div>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed border-t border-slate-800 pt-3">
              Covers Keonjhar, Sundargarh, Jajpur (Sukinda), Angul (Talcher), Jharsuguda (IB Valley),
              Koraput, Rayagada &amp; Kalahandi.
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {questions.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.q}
                className="p-4 rounded-xl bg-[#0f172a]/90 border border-slate-800 hover:border-slate-700 transition"
              >
                <Icon className={`w-5 h-5 ${item.color} mb-2.5`} />
                <h3 className="font-semibold text-sm text-white">{item.q}</h3>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{item.desc}</p>
              </div>
            )
          })}
        </div>
      </main>

      <footer className="border-t border-slate-800/80 px-6 py-3 text-[11px] text-slate-400 text-center">
        <strong className="text-slate-300">Honest limits:</strong> Satellites see surface signatures, not sub-surface reserves;
        free 10–30 m imagery is coarser than drones; depletion alerts are a hypothesis to field-test.
      </footer>
    </div>
  )
}

