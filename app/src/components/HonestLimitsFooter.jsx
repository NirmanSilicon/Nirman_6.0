import React from 'react'
import { Info } from 'lucide-react'

export default function HonestLimitsFooter({ isDemo }) {
  return (
    <footer className="bg-[#090e1a] border-t border-slate-800 px-4 py-1.5 text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2 shrink-0">
      <div className="flex items-center gap-2">
        <Info className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span>
          <strong className="text-slate-200">Honest limits:</strong> Satellites see surface signatures, not
          sub-surface reserves; free 10–30 m imagery is coarser than drones; depletion alerts are a
          hypothesis to field-test.
        </span>
      </div>
      <div className="flex items-center gap-3 text-[10px]">
        {isDemo && (
          <span className="text-amber-300 font-semibold">
            DEMO_MODE=true · Synthetic sample rasters &amp; seeded Odisha mines
          </span>
        )}
        <span className="text-slate-500">mineaudit.ai · Team NEXORA</span>
      </div>
    </footer>
  )
}

