import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Clock, CheckCircle2 } from 'lucide-react';
import { useRailStore } from '../../stores/useRailStore';
import { TRANSLATIONS } from './translations';

type FocusedSide = 'standard' | 'railpulse' | null;

export const ValueComparison: React.FC = () => {
  const { language } = useRailStore();
  const t = TRANSLATIONS[language].comparison;
  const [focusedSide, setFocusedSide] = useState<FocusedSide>(null);

  const toggleSide = (side: Exclude<FocusedSide, null>) => {
    setFocusedSide((prev) => (prev === side ? null : side));
  };

  const standardDimmed = focusedSide === 'railpulse';
  const railpulseDimmed = focusedSide === 'standard';

  return (
    <section aria-label="Tracker comparison" className="w-full">
      <div className="w-full rounded-2xl border border-slate-200/90 bg-white/95 backdrop-blur-xs overflow-hidden grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200/80 shadow-sm">
        {/* Left Half: Standard Trackers */}
        <motion.button
          type="button"
          onClick={() => toggleSide('standard')}
          aria-pressed={focusedSide === 'standard'}
          whileHover={{ backgroundColor: 'rgba(241, 245, 249, 0.95)' }}
          whileTap={{ scale: 0.995 }}
          transition={{ duration: 0.18 }}
          className={`text-left bg-slate-50/85 px-5 py-5 sm:px-7 sm:py-6 flex flex-col justify-between cursor-pointer transition-opacity duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#A5B4FC] ${
            focusedSide === 'standard' ? 'ring-2 ring-inset ring-slate-300/90' : ''
          } ${standardDimmed ? 'opacity-65' : 'opacity-100'}`}
        >
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-500 uppercase">
              <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{t.standardLabel}</span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-slate-800 leading-snug">
              {t.standardTitle}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {t.standardDesc}
            </p>
          </div>
        </motion.button>

        {/* Right Half: Rail-Pulse */}
        <motion.button
          type="button"
          onClick={() => toggleSide('railpulse')}
          aria-pressed={focusedSide === 'railpulse'}
          whileHover={{ backgroundColor: 'rgba(227, 240, 254, 0.95)' }}
          whileTap={{ scale: 0.995 }}
          transition={{ duration: 0.18 }}
          className={`text-left bg-[#EFF6FF]/85 px-5 py-5 sm:px-7 sm:py-6 flex flex-col justify-between cursor-pointer transition-opacity duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#93C5FD] ${
            focusedSide === 'railpulse' ? 'ring-2 ring-inset ring-[#A6CCF5]' : ''
          } ${railpulseDimmed ? 'opacity-65' : 'opacity-100'}`}
        >
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#3B6790] uppercase">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#5A89B8] shrink-0" />
              <span>{t.rpLabel}</span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-slate-800 leading-snug">
              {t.rpTitle}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {t.rpDesc}
            </p>
          </div>
        </motion.button>
      </div>
    </section>
  );
};
