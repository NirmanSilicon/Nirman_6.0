import { AlertCircle, ArrowLeft, Layers, Volume2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { STATE_THEMES } from '../constants/designTokens';
import { formatFarmSplitVoiceCue, TRANSLATIONS } from '../constants/translations';
import { speakCue, unlockAudioOnGesture } from '../logic/feedbackEngine';
import { useIshiStore } from '../store/useIshiStore';
import type { RipenessClass } from '../types/detection';
import { PatternIcon } from './PatternIcon';

export function FarmSplitScreen() {
  const language = useIshiStore((s) => s.language);
  const audioEnabled = useIshiStore((s) => s.audioEnabled);
  const farmResult = useIshiStore((s) => s.farmResult);
  const farmTotalWeightKg = useIshiStore((s) => s.farmTotalWeightKg);
  const setScreen = useIshiStore((s) => s.setScreen);

  const lastSpokenResultRef = useRef<typeof farmResult>(null);
  const t = TRANSLATIONS[language];

  useEffect(() => {
    if (farmResult && audioEnabled && lastSpokenResultRef.current !== farmResult) {
      lastSpokenResultRef.current = farmResult;
      const cue = formatFarmSplitVoiceCue(language, farmResult);
      speakCue(cue, language, 'ripe', true, true);
    }
  }, [farmResult, audioEnabled, language]);

  if (!farmResult) {
    return (
      <main id="main-content" className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="field-card rounded-2xl p-8 text-center max-w-xl mx-auto space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#E4F2EB] text-[#124E3B] flex items-center justify-center border border-[#A7D4BE]">
            <Layers className="w-8 h-8" aria-hidden="true" />
          </div>
          <h2 className="font-display text-2xl font-bold text-[#124E3B]">
            {t.farmSplit.emptyTitle}
          </h2>
          <p className="text-sm text-[#516159] prose-measure mx-auto">{t.farmSplit.emptyBody}</p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setScreen('farm_scan')}
              className="min-h-11 px-5 rounded-xl bg-[#124E3B] hover:bg-[#0B382A] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer press-tactile"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>{t.farmSplit.goToFarmScan}</span>
            </button>
          </div>
        </div>
      </main>
    );
  }

  const handleSpeakSummary = () => {
    unlockAudioOnGesture();
    const cue = formatFarmSplitVoiceCue(language, farmResult);
    speakCue(cue, language, 'ripe', true, true);
  };

  const rows: {
    key: RipenessClass;
    label: string;
    stage: string;
    pattern: 'criss_cross_grid' | 'slanting_lines' | 'polka_dots';
    patternName: string;
    patternCss: string;
    theme: (typeof STATE_THEMES)['ripe'];
    count: number;
    sharePct: number;
    weightKg: number;
  }[] = [
    {
      key: 'ripe',
      label: t.batch.ripeLabel,
      stage: t.farmSplit.stageRipe,
      pattern: 'criss_cross_grid',
      patternName: t.scanner.patternRipeName,
      patternCss:
        'repeating-linear-gradient(45deg, rgba(255,255,255,0.28) 0 2px, transparent 2px 6px), repeating-linear-gradient(-45deg, rgba(255,255,255,0.28) 0 2px, transparent 2px 6px)',
      theme: STATE_THEMES.ripe,
      count: farmResult.counts.ripe ?? 0,
      sharePct: (farmResult.shares.ripe ?? 0) * 100,
      weightKg: farmResult.quantities_kg.ripe ?? 0,
    },
    {
      key: 'nearly_ripe',
      label: t.batch.nearRipeLabel,
      stage: t.farmSplit.stageNearRipe,
      pattern: 'slanting_lines',
      patternName: t.scanner.patternNearName,
      patternCss:
        'repeating-linear-gradient(-45deg, rgba(255,255,255,0.34) 0 2px, transparent 2px 6px)',
      theme: STATE_THEMES.near_ripe,
      count: farmResult.counts.nearly_ripe ?? 0,
      sharePct: (farmResult.shares.nearly_ripe ?? 0) * 100,
      weightKg: farmResult.quantities_kg.nearly_ripe ?? 0,
    },
    {
      key: 'unripe',
      label: t.batch.unripeLabel,
      stage: t.farmSplit.stageUnripe,
      pattern: 'polka_dots',
      patternName: t.scanner.patternUnripeName,
      patternCss: 'radial-gradient(rgba(255,255,255,0.45) 1.5px, transparent 1.5px)',
      theme: STATE_THEMES.unripe,
      count: farmResult.counts.unripe ?? 0,
      sharePct: (farmResult.shares.unripe ?? 0) * 100,
      weightKg: farmResult.quantities_kg.unripe ?? 0,
    },
  ];

  return (
    <main id="main-content" className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
      {/* Header Banner */}
      <section
        className="animate-panel-reveal relative overflow-hidden rounded-2xl border border-[#D6D3C4] p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        style={{
          background: 'linear-gradient(125deg, #FFFFFF 0%, #FAFBF7 58%, #EBF4EE 100%)',
          boxShadow:
            '0 10px 28px -12px rgba(18, 78, 59, 0.1), 0 2px 6px -1px rgba(18, 78, 59, 0.04)',
        }}
      >
        <div>
          <h2 className="font-display text-xl sm:text-[28px] font-extrabold text-[#124E3B]">
            {t.farmSplit.title}
          </h2>
          <p className="text-xs sm:text-sm text-[#516159] mt-1 prose-measure">
            {t.farmSplit.subtitle}
          </p>
          <p className="text-xs font-bold text-[#2E3D36] mt-2 font-numeric">
            {t.farmSplit.totalWeightLabel}:{' '}
            <span className="text-[#124E3B]">{farmTotalWeightKg} kg</span>
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleSpeakSummary}
            className="min-h-11 px-3 sm:px-4 py-2 rounded-xl border border-[#D6D3C4] bg-[#FAF8F2] hover:bg-[#EFECE2] text-xs sm:text-sm font-bold text-[#111C17] inline-flex items-center justify-center gap-2 cursor-pointer press-tactile"
          >
            <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{t.farmSplit.speakSummary}</span>
          </button>
          <button
            type="button"
            onClick={() => setScreen('farm_scan')}
            className="min-h-11 px-3 sm:px-4 py-2 rounded-xl bg-[#124E3B] hover:bg-[#0B382A] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer press-tactile"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{t.farmSplit.backToFarmScan}</span>
          </button>
        </div>
      </section>

      {/* Backend Warnings & Uncertain Detections Banner */}
      {farmResult.warnings.map((warning, idx) => (
        <div
          key={idx}
          role="alert"
          className="bg-[#FEF3C7] border border-[#D97706] text-[#854D0E] rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm font-bold"
        >
          <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{warning}</span>
        </div>
      ))}

      {farmResult.uncertain_share > 0 && (
        <div
          role="status"
          className="bg-[#EDF2F7] border border-[#64748B] text-[#0F172A] rounded-xl px-4 py-3 flex flex-wrap items-center gap-2.5 text-xs sm:text-sm font-bold"
        >
          <PatternIcon pattern="dashed_question" size={18} />
          <span>
            {t.farmSplit.uncertainBannerPrefix}{' '}
            {(farmResult.uncertain_share * 100).toFixed(1)}% ({farmResult.counts.uncertain}{' '}
            {t.farmSplit.uncertainBannerSuffix})
          </span>
        </div>
      )}

      {/* 3 Pattern-Coded Split & Weight Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3.5 font-numeric">
        {rows.map((row, idx) => (
          <div
            key={row.key}
            style={{
              backgroundColor: row.theme.badgeBgHex,
              borderColor: row.theme.badgeBorderHex,
              color: row.theme.badgeInkHex,
              ['--stagger-delay' as string]: `${idx * 40}ms`,
            }}
            className="animate-tile-stagger hover-lift-surface relative overflow-hidden border rounded-2xl p-4 sm:p-5 shadow-xs space-y-3"
          >
            <PatternIcon
              pattern={row.pattern}
              size={72}
              className="pointer-events-none absolute -right-2.5 -bottom-2.5 opacity-[0.08]"
            />
            <div className="relative flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide">{row.label}</p>
                <p className="text-xs font-semibold opacity-90 mt-0.5">{row.patternName}</p>
              </div>
              <PatternIcon pattern={row.pattern} size={22} className="hover-lift-target" />
            </div>

            <div className="relative flex items-baseline justify-between gap-2 pt-2 border-t border-black/10">
              <span className="text-3xl font-bold">{row.sharePct.toFixed(1)}%</span>
              <span className="text-sm font-bold px-2.5 py-1 rounded-full bg-white/80">
                {row.weightKg.toFixed(1)} kg
              </span>
            </div>

            <p className="relative text-xs font-semibold">
              {row.count} {t.farmScan.detectionsTag} · {row.stage}
            </p>
          </div>
        ))}
      </section>

      {/* Patterned Horizontal Stacked Bar */}
      <section className="field-card rounded-2xl p-4 sm:p-5 space-y-3.5">
        <div>
          <h3 className="font-display text-lg font-bold text-[#124E3B]">{t.farmSplit.chartTitle}</h3>
          <p className="text-xs text-[#516159] mt-0.5">{t.farmSplit.chartSubtitle}</p>
        </div>

        <figure className="space-y-3">
          <div
            role="img"
            aria-label={`${t.batch.ripeLabel}: ${rows[0].sharePct.toFixed(1)}%, ${t.batch.nearRipeLabel}: ${rows[1].sharePct.toFixed(1)}%, ${t.batch.unripeLabel}: ${rows[2].sharePct.toFixed(1)}%`}
            className="h-14 w-full rounded-xl overflow-hidden flex bg-[#EFECE2] border border-[#D6D3C4] shadow-2xs font-numeric"
          >
            {rows.map((row) =>
              row.sharePct > 0 ? (
                <div
                  key={row.key}
                  style={{
                    width: `${row.sharePct}%`,
                    backgroundColor: row.theme.chartHex,
                    backgroundImage: row.patternCss,
                    backgroundSize: row.key === 'unripe' ? '8px 8px' : undefined,
                  }}
                  title={`${row.label}: ${row.sharePct.toFixed(1)}% (${row.weightKg.toFixed(1)} kg)`}
                  className="h-full flex items-center justify-center border-r last:border-r-0 border-[#111C17]/30 overflow-hidden"
                >
                  {row.sharePct >= 14 && (
                    <span className="px-1.5 sm:px-2 py-0.5 rounded-md bg-white/95 text-[#111C17] text-[11px] sm:text-xs font-bold shadow-2xs whitespace-nowrap">
                      {row.sharePct.toFixed(1)}%
                    </span>
                  )}
                </div>
              ) : null
            )}
          </div>

          <figcaption className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#516159]">
            <span>
              {t.farmSplit.totalWeightLabel}: <strong className="text-[#124E3B]">{farmTotalWeightKg} kg</strong>
            </span>
            <div className="flex flex-wrap items-center gap-3 font-bold">
              {rows.map((row) => (
                <span
                  key={row.key}
                  className="inline-flex items-center gap-1.5"
                  style={{ color: row.theme.badgeInkHex }}
                >
                  <PatternIcon pattern={row.pattern} size={14} />
                  <span>
                    {row.label}: {row.sharePct.toFixed(1)}%
                  </span>
                </span>
              ))}
            </div>
          </figcaption>
        </figure>
      </section>

      {/* Accessible Data Table (Card rows on mobile, spreadsheet columns on sm+) */}
      <section className="field-card rounded-2xl p-4 sm:p-5 space-y-3">
        <h3 className="font-display text-lg font-bold text-[#124E3B]">{t.farmSplit.tableTitle}</h3>
        <div className="border border-[#D6D3C4] rounded-xl overflow-hidden">
          <table className="block sm:table w-full text-left border-collapse text-xs sm:text-sm tabular-nums">
            <caption className="sr-only">{t.farmSplit.tableCaption}</caption>
            <thead className="sr-only sm:table-header-group">
              <tr className="bg-[#EFECE2] text-[#111C17] border-b border-[#D6D3C4]">
                <th scope="col" className="py-2.5 px-3 font-bold">
                  {t.farmSplit.classCol}
                </th>
                <th scope="col" className="py-2.5 px-3 font-bold">
                  {t.farmSplit.patternCol}
                </th>
                <th scope="col" className="py-2.5 px-3 font-bold">
                  {t.farmSplit.stageCol}
                </th>
                <th scope="col" className="py-2.5 px-3 font-bold text-right">
                  {t.farmSplit.countCol}
                </th>
                <th scope="col" className="py-2.5 px-3 font-bold text-right">
                  {t.farmSplit.shareCol}
                </th>
                <th scope="col" className="py-2.5 px-3 font-bold text-right">
                  {t.farmSplit.weightCol}
                </th>
              </tr>
            </thead>
            <tbody className="block sm:table-row-group divide-y divide-[#E5E2D6]">
              {rows.map((row) => (
                <tr
                  key={row.key}
                  className="grid grid-cols-3 gap-x-2 gap-y-1.5 px-3 py-3 sm:p-0 bg-white sm:table-row"
                >
                  <th scope="row" className="col-span-2 sm:py-2.5 sm:px-3 font-bold text-[#111C17] sm:table-cell">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="sm:hidden" style={{ color: row.theme.badgeInkHex }}>
                        <PatternIcon pattern={row.pattern} size={15} />
                      </span>
                      <span>{row.label}</span>
                    </span>
                  </th>
                  <td className="hidden sm:table-cell py-2.5 px-3 text-[#2E3D36]">
                    <span className="inline-flex items-center gap-2">
                      <span style={{ color: row.theme.badgeInkHex }}>
                        <PatternIcon pattern={row.pattern} size={16} />
                      </span>
                      <span>{row.patternName}</span>
                    </span>
                  </td>
                  <td className="col-span-3 sm:py-2.5 sm:px-3 text-[11px] sm:text-sm text-[#516159] sm:table-cell">
                    {row.stage}
                  </td>
                  <td className="sm:py-2.5 sm:px-3 sm:text-right font-bold font-numeric sm:table-cell">
                    <span className="sm:hidden block text-[10px] font-semibold uppercase text-[#516159]">
                      {t.farmSplit.countCol}
                    </span>
                    {row.count}
                  </td>
                  <td className="sm:py-2.5 sm:px-3 sm:text-right font-bold font-numeric sm:table-cell">
                    <span className="sm:hidden block text-[10px] font-semibold uppercase text-[#516159]">
                      {t.farmSplit.shareCol}
                    </span>
                    {row.sharePct.toFixed(1)}%
                  </td>
                  <td className="row-start-1 col-start-3 text-right sm:row-start-auto sm:col-start-auto sm:py-2.5 sm:px-3 sm:text-right font-bold font-numeric text-[#124E3B] sm:text-[#111C17] sm:table-cell">
                    {row.weightKg.toFixed(1)} kg
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-xs text-[#516159] bg-[#FAF8F2] border border-[#E5E2D6] rounded-xl px-3.5 py-2.5">
          {t.farmSplit.disclaimer}
        </p>
      </section>
    </main>
  );
}
