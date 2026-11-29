import React from 'react';
import { ArrowRight, Clock } from 'lucide-react';
import type { AllPilotTrain } from './searchConstants';

export const TrainCardIcon: React.FC<{ className?: string }> = ({
  className = 'w-6 h-6 sm:w-7 sm:h-7',
}) => (
  <svg
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    <defs>
      <linearGradient id="rpTrainGrad" x1="5" y1="10" x2="43" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F0FDFF" />
        <stop offset="100%" stopColor="#A5F3FC" />
      </linearGradient>
    </defs>
    <path
      d="M5 10H16C27 10 39 18 43.5 27.5C45 30.8 42.8 34 39.2 34H5V10Z"
      fill="url(#rpTrainGrad)"
    />
    <path
      d="M10 10H5.5C4.7 10 4 10.7 4 11.5V34"
      stroke="#00C4DC"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M15.5 10C27 10 39 18 43.5 27.5C45 30.8 42.8 34 39.2 34H31"
      stroke="#00C4DC"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M22 12C25 18 30 22 36 22.5"
      stroke="#00C4DC"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path
      d="M4.5 17.5H16C18.5 17.5 21 19.5 21.5 22C21.8 24 20 26 17.5 26H4.5"
      stroke="#00C4DC"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M11.5 18V25.5" stroke="#00C4DC" strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="9.5" cy="36.5" r="4" fill="#FFFFFF" stroke="#00C4DC" strokeWidth="3" />
    <circle cx="17.5" cy="36.5" r="4" fill="#FFFFFF" stroke="#00C4DC" strokeWidth="3" />
    <path
      d="M21.5 36.5C23.5 38.5 26 39 28.5 39"
      stroke="#00C4DC"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <path d="M30 39H41" stroke="#00C4DC" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

interface TrainResultRowProps {
  train: AllPilotTrain;
  isSelected: boolean;
  onSelect: () => void;
}

export const TrainResultRow: React.FC<TrainResultRowProps> = ({ train, isSelected, onSelect }) => {
  const statusBadgeClass =
    train.statusColor === 'emerald'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : 'bg-amber-50 text-amber-700 border-amber-200';

  const corridorBadgeClass =
    train.corridorId === 'SER_HWH_KGP'
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : 'bg-indigo-50 text-indigo-800 border-indigo-200';

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full text-left p-3 sm:p-3.5 rounded-xl border transition-all duration-200 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 group shadow-2xs hover:shadow-xs ${
        isSelected
          ? 'border-[#0F294A]/40 bg-slate-50/90 hover:border-[#0F294A]'
          : 'border-slate-200 bg-white hover:border-[#0F294A] hover:bg-slate-50/80'
      }`}
    >
      <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center shrink-0 p-1.5 shadow-2xs transition-transform duration-200 group-hover:translate-x-0.5 group-hover:scale-105">
          <TrainCardIcon className="w-6 h-6 sm:w-7 sm:h-7" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <span className="font-mono font-bold text-sm sm:text-base text-[#0F294A] shrink-0">
              {train.no}
            </span>
            <span className="text-slate-300 font-bold hidden sm:inline">•</span>
            <span className="font-bold text-sm sm:text-base text-slate-800">{train.name}</span>
            <span
              className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border whitespace-nowrap shrink-0 ${corridorBadgeClass}`}
            >
              {train.corridorName}
            </span>
            <span
              className={`hidden sm:inline-flex text-xs font-mono font-bold px-2 py-0.5 rounded-full border whitespace-nowrap shrink-0 ${statusBadgeClass}`}
            >
              {train.delayStatus}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium mt-1">
            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="leading-snug">
              Departs {train.departureTime} • {train.origin.replace(/ \([A-Z]+\)/g, '')} →{' '}
              {train.destination.replace(/ \([A-Z]+\)/g, '')}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0 sm:ml-2">
        <span
          className={`sm:hidden text-xs font-mono font-bold px-2 py-0.5 rounded-full border whitespace-nowrap ${statusBadgeClass}`}
        >
          {train.delayStatus}
        </span>
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0F294A]/5 group-hover:bg-[#0F294A] group-hover:text-white text-[#0F294A] text-xs font-bold transition-all duration-200 shrink-0 shadow-2xs whitespace-nowrap ml-auto sm:ml-0">
          <span>Live ETA</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-200" />
        </div>
      </div>
    </button>
  );
};
