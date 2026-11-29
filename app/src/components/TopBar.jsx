import React from 'react'
import { Search, Play, Loader2, Eye, ShieldCheck, Home } from 'lucide-react'

export default function TopBar({
  searchQuery,
  setSearchQuery,
  dateA,
  setDateA,
  dateB,
  setDateB,
  onRunAudit,
  auditing,
  mode,
  setMode,
  isDemo,
  onGoHome,
  mines,
  onSelectMine,
}) {
  const matches = searchQuery.trim()
    ? mines.filter(
        (m) =>
          m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (m.district_name || m.district_id).toLowerCase().includes(searchQuery.toLowerCase()) ||
          m.mineral_type.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : []

  return (
    <header className="h-14 bg-[#0b1120] border-b border-slate-800 px-3 sm:px-4 flex items-center justify-between gap-3 shrink-0 z-30">
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          onClick={onGoHome}
          title="Back to mineaudit.ai overview"
          className="flex items-center gap-2 hover:opacity-90 transition"
        >
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center text-slate-950 font-black text-sm">
            M
          </div>
          <span className="font-bold text-sm sm:text-base text-white tracking-tight">mineaudit.ai</span>
        </button>
        <span className="hidden xl:inline text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-cyan-300 border border-slate-700">
          Team NEXORA
        </span>
        {isDemo && (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/35">
            DEMO SAMPLE DATA
          </span>
        )}
      </div>

      {/* Odisha District / Mine Search */}
      <div className="relative flex-1 max-w-xs hidden md:block">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search Odisha district, mine, mineral..."
          className="w-full bg-slate-900 border border-slate-700/80 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
        />
        {matches.length > 0 && (
          <div className="absolute left-0 right-0 top-full mt-1 bg-[#0f172a] border border-slate-700 rounded-lg shadow-2xl overflow-hidden z-50 max-h-56 overflow-y-auto">
            {matches.slice(0, 6).map((m) => (
              <button
                key={m.id}
                onClick={() => {
                  onSelectMine(m.id)
                  setSearchQuery('')
                }}
                className="w-full text-left px-3 py-2 text-xs hover:bg-slate-800 flex items-center justify-between border-b border-slate-800/60 last:border-0"
              >
                <div>
                  <div className="font-semibold text-white">{m.name}</div>
                  <div className="text-[11px] text-slate-400">
                    {m.district_name || m.district_id} · {m.mineral_type}
                  </div>
                </div>
                <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                  {m.verdict}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Date A / Date B + Run Audit */}
      <div className="flex items-center gap-2">
        <div className="hidden lg:flex items-center gap-1.5 text-xs bg-slate-900 border border-slate-800 rounded-lg px-2 py-1">
          <span className="text-[10px] text-slate-400">Date A</span>
          <input
            type="date"
            value={dateA}
            onChange={(e) => setDateA(e.target.value)}
            className="bg-transparent text-slate-200 text-xs focus:outline-none"
          />
          <span className="text-slate-600">→</span>
          <span className="text-[10px] text-slate-400">Date B</span>
          <input
            type="date"
            value={dateB}
            onChange={(e) => setDateB(e.target.value)}
            className="bg-transparent text-slate-200 text-xs focus:outline-none"
          />
        </div>

        <button
          onClick={onRunAudit}
          disabled={auditing}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-bold text-xs transition"
        >
          {auditing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
          {auditing ? 'Auditing...' : 'Run Audit'}
        </button>

        {/* Public Read-Only vs Regulator Mode Toggle */}
        <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5 text-[11px]">
          <button
            onClick={() => setMode('public')}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-medium transition ${
              mode === 'public' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Eye className="w-3 h-3" />
            <span className="hidden sm:inline">Public</span>
          </button>
          <button
            onClick={() => setMode('regulator')}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-medium transition ${
              mode === 'regulator' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldCheck className="w-3 h-3" />
            <span className="hidden sm:inline">Regulator</span>
          </button>
        </div>

        <button
          onClick={onGoHome}
          title="Home"
          className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hidden sm:inline-flex"
        >
          <Home className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  )
}

