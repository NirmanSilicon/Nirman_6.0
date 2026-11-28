import React from 'react';
import { X } from 'lucide-react';
import type { ArrivalPrediction } from '../dashboard/passengerUtils';

export type MobileMapSelection =
  | { kind: 'delay' }
  | {
      kind: 'station';
      name: string;
      code: string;
      km: number;
      roleBadge?: string;
      explanation?: string;
      showExpectedArrival: boolean;
    }
  | {
      kind: 'train';
      trainNo: string;
      trainName: string;
      delayMins: number;
      speedKmph: number;
      currentStation?: string | null;
      nextStation?: string | null;
      isTarget: boolean;
    };

interface DelayCauseSummary {
  title: string;
  tag: string;
  tagType: 'confirmed' | 'projected' | 'clear';
  explanation: string;
  locationName?: string;
  popupTitle?: string;
  popupMessage?: string;
}

interface MobileMapDetailCardProps {
  selection: MobileMapSelection | null;
  primaryDelayCause: DelayCauseSummary | null;
  prediction: ArrivalPrediction;
  isKolkata: boolean;
  onClose: () => void;
  onTrackTrain: (trainNo: string) => void;
}

export const MobileMapDetailCard: React.FC<MobileMapDetailCardProps> = ({
  selection,
  primaryDelayCause,
  prediction,
  isKolkata,
  onClose,
  onTrackTrain,
}) => {
  if (!selection || (selection.kind === 'delay' && !primaryDelayCause)) {
    return null;
  }

  return (
    <div className="md:hidden fixed bottom-16 left-3 right-3 z-20 p-3.5 rounded-2xl bg-white/95 backdrop-blur-sm border border-slate-200/90 shadow-lg">
      {selection.kind === 'delay' && primaryDelayCause && (
        <>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  primaryDelayCause.tagType === 'clear' ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold border whitespace-nowrap ${
                  primaryDelayCause.tagType === 'clear'
                    ? 'bg-emerald-100 text-emerald-900 border-emerald-200'
                    : 'bg-amber-100 text-amber-900 border-amber-200'
                }`}
              >
                {primaryDelayCause.tag || '~14 min delay'}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 -mr-1 -mt-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              aria-label="Close delay details"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <h4 className="font-bold text-[15px] leading-snug text-slate-900 mt-2">
            {primaryDelayCause.popupTitle || primaryDelayCause.title || 'Goods Train Ahead'}
          </h4>
          <div className="mt-1.5 pt-1.5 border-t border-slate-100">
            <div className="text-xs font-semibold text-slate-500 mb-0.5">
              {primaryDelayCause.locationName || 'Between Cuttack & Barang'}
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              {primaryDelayCause.popupMessage ||
                primaryDelayCause.explanation ||
                'A slow goods train is ahead of you toward Bhubaneswar, adding about 14 mins to your journey.'}
            </p>
          </div>
        </>
      )}

      {selection.kind === 'station' && (
        <>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-wrap">
              <h4 className="font-bold text-[15px] leading-snug text-[#0F294A]">
                {selection.name} ({selection.code})
              </h4>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-slate-100 text-slate-700 whitespace-nowrap">
                km {selection.km.toFixed(1)}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 -mr-1 -mt-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              aria-label="Close station details"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-2 pt-2 border-t border-slate-100 space-y-1.5">
            {selection.roleBadge && (
              <div className="text-xs font-bold text-[#0F294A]">{selection.roleBadge}</div>
            )}
            {selection.explanation && (
              <p className="text-xs text-slate-600 leading-relaxed">{selection.explanation}</p>
            )}
            {selection.showExpectedArrival && (
              <div className="bg-slate-50 px-2.5 py-2 rounded-lg border border-slate-200 text-xs text-slate-700 font-medium leading-snug">
                Expected Arrival:{' '}
                <strong className="text-[#0F294A] font-bold">{prediction.expectedTime}</strong>{' '}
                (Window: {prediction.likelyWindow})
              </div>
            )}
          </div>
        </>
      )}

      {selection.kind === 'train' && (
        <>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-wrap">
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  selection.isTarget ? 'bg-orange-500 ring-2 ring-orange-200' : 'bg-blue-600'
                }`}
              />
              <h4 className="font-bold text-[15px] leading-snug text-[#0F294A]">
                {selection.trainNo} • {selection.trainName}
              </h4>
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-bold whitespace-nowrap ${
                  selection.isTarget
                    ? 'bg-orange-50 text-orange-800 border border-orange-200/70'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {selection.isTarget ? 'Your Train' : 'Corridor Train'}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 -mr-1 -mt-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              aria-label="Close train details"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-2 pt-2 border-t border-slate-100 space-y-1.5 text-xs text-slate-600 font-medium">
            <div className="flex items-center justify-between gap-2">
              <span>Running Status:</span>
              <strong
                className={`font-bold ${
                  selection.delayMins > 5 ? 'text-amber-800' : 'text-emerald-700'
                }`}
              >
                {selection.delayMins > 0 ? `+${selection.delayMins}m late` : 'On Time'} •{' '}
                {selection.speedKmph > 0 ? `${selection.speedKmph} km/h` : 'At Station'}
              </strong>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span>Position:</span>
              <span className="text-slate-800 font-bold">
                {selection.currentStation
                  ? `Platform ${selection.currentStation}`
                  : `En route to ${selection.nextStation || (isKolkata ? 'KGP' : 'BBS')}`}
              </span>
            </div>
            {!selection.isTarget && (
              <button
                type="button"
                onClick={() => onTrackTrain(selection.trainNo)}
                className="w-full mt-1 py-2 px-3 bg-[#0F294A] hover:bg-slate-800 text-white font-bold rounded-xl text-center transition-colors cursor-pointer text-xs"
              >
                Track this train
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
};
