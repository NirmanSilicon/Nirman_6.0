import {
  AlertCircle,
  Camera,
  FlaskConical,
  Loader2,
  Plus,
  Scale,
  Sprout,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { STATE_THEMES } from '../constants/designTokens';
import { TRANSLATIONS } from '../constants/translations';
import { speakCue, triggerHaptic, unlockAudioOnGesture } from '../logic/feedbackEngine';
import { downscaleImageFileToJpeg } from '../logic/imageCapture';
import { analyzeFarm, postFrameForDetection } from '../services/apiClient';
import { useIshiStore } from '../store/useIshiStore';
import type { FarmScanCapture, FarmScanDetection } from '../types/detection';
import { PatternIcon } from './PatternIcon';

function createDemoThumbnail(title: string, bg: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="120" viewBox="0 0 160 120"><rect width="160" height="120" fill="${bg}"/><text x="80" y="64" font-family="sans-serif" font-size="13" font-weight="bold" fill="#fff" text-anchor="middle">${title}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => resolve('');
    reader.readAsDataURL(blob);
  });
}

export function FarmScanScreen() {
  const language = useIshiStore((s) => s.language);
  const audioEnabled = useIshiStore((s) => s.audioEnabled);
  const activeBatch = useIshiStore((s) => s.activeBatch);
  const farmCaptures = useIshiStore((s) => s.farmCaptures);
  const farmTotalWeightKg = useIshiStore((s) => s.farmTotalWeightKg);

  const addFarmCaptures = useIshiStore((s) => s.addFarmCaptures);
  const removeFarmCapture = useIshiStore((s) => s.removeFarmCapture);
  const setFarmCaptures = useIshiStore((s) => s.setFarmCaptures);
  const setFarmTotalWeightKg = useIshiStore((s) => s.setFarmTotalWeightKg);
  const setFarmResult = useIshiStore((s) => s.setFarmResult);
  const setScreen = useIshiStore((s) => s.setScreen);

  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [weightInput, setWeightInput] = useState<string>(String(farmTotalWeightKg));
  const [weightError, setWeightError] = useState<string | null>(null);

  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const cameraCaptureInputRef = useRef<HTMLInputElement | null>(null);
  const weightInputRef = useRef<HTMLInputElement | null>(null);

  const t = TRANSLATIONS[language];

  // Match backend aggregate_detections thresholds:
  // >= 0.50 confident, [0.35, 0.50) uncertain, < 0.35 discarded
  const runningCounts = farmCaptures.reduce(
    (acc, cap) => {
      for (const det of cap.detections) {
        if (det.confidence < 0.35) continue;
        const normalized = det.class === 'near_ripe' ? 'nearly_ripe' : det.class;
        if (
          det.confidence < 0.5 ||
          (normalized !== 'unripe' && normalized !== 'nearly_ripe' && normalized !== 'ripe')
        ) {
          acc.uncertain += 1;
        } else {
          acc[normalized] += 1;
        }
      }
      return acc;
    },
    { unripe: 0, nearly_ripe: 0, ripe: 0, uncertain: 0 }
  );

  const totalDetected =
    runningCounts.unripe +
    runningCounts.nearly_ripe +
    runningCounts.ripe +
    runningCounts.uncertain;

  const handleFilesSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    unlockAudioOnGesture();
    setLoadingPhotos(true);
    setError(null);

    try {
      const nextCaptures: FarmScanCapture[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const prepared = await downscaleImageFileToJpeg(file, 960);
        const detectResp = await postFrameForDetection(
          prepared.blob,
          'both',
          farmCaptures.length + i + 1,
          prepared.width,
          prepared.height,
          8000
        );
        const thumbnail = await blobToDataUrl(prepared.blob);
        nextCaptures.push({
          id: `farm-scan-${Date.now()}-${i}`,
          title: file.name || `Crate ${farmCaptures.length + i + 1}`,
          thumbnail,
          lightingWarning: detectResp.lighting_warning,
          detections: detectResp.detections
            .filter((d) => d.category === 'tomato')
            .map((d) => ({
              class: d.label,
              confidence: d.confidence,
              bbox: d.bbox_norm,
            })),
        });
      }
      addFarmCaptures(nextCaptures);
      triggerHaptic('ripe', true, true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      setError(!isAbort && msg ? msg : t.scanner.backendOfflineNotice);
    } finally {
      setLoadingPhotos(false);
    }
  };

  const handleLoadDemoFarmScan = () => {
    unlockAudioOnGesture();
    setError(null);
    const makeList = (cls: string, conf: number, count: number): FarmScanDetection[] =>
      Array.from({ length: count }, () => ({
        class: cls,
        confidence: conf,
        bbox: [0.1, 0.1, 0.3, 0.3],
      }));

    const demoCaptures: FarmScanCapture[] = [
      {
        id: 'demo-crate-1',
        title: 'Crate 1',
        thumbnail: createDemoThumbnail('Crate 1 (Unripe)', '#0284C7'),
        detections: [...makeList('unripe', 0.88, 4), ...makeList('near_ripe', 0.81, 2)],
      },
      {
        id: 'demo-crate-2',
        title: 'Crate 2',
        thumbnail: createDemoThumbnail('Crate 2 (Nearly Ripe)', '#D97706'),
        detections: [...makeList('near_ripe', 0.85, 8), ...makeList('ripe', 0.79, 2)],
      },
      {
        id: 'demo-crate-3',
        title: 'Crate 3',
        thumbnail: createDemoThumbnail('Crate 3 (Ripe)', '#C2410C'),
        detections: [...makeList('ripe', 0.9, 4), ...makeList('unripe', 0.42, 1)],
      },
    ];

    setFarmCaptures(demoCaptures);
    triggerHaptic('ripe', true, true);
    speakCue(t.farmScan.demoLoadedCue, language, 'ripe', audioEnabled, true);
  };

  const handleImportLatestScannerBatch = () => {
    if (!activeBatch || activeBatch.detections.length === 0) return;
    unlockAudioOnGesture();
    setError(null);
    addFarmCaptures([
      {
        id: `imported-${activeBatch.id}-${Date.now()}`,
        title: activeBatch.title,
        thumbnail: activeBatch.imageUrl ?? createDemoThumbnail('Scanner Batch', '#124E3B'),
        detections: activeBatch.detections
          .filter((d) => d.category === 'tomato')
          .map((d) => ({
            class: d.label,
            confidence: d.confidence,
            bbox: d.bbox_norm,
          })),
      },
    ]);
  };

  const handleAnalyze = async (e: FormEvent) => {
    e.preventDefault();
    const parsedWeight = Number(weightInput);
    if (!Number.isFinite(parsedWeight) || parsedWeight <= 0) {
      setWeightError(t.farmScan.weightErrorPositive);
      weightInputRef.current?.focus();
      return;
    }
    setWeightError(null);
    setFarmTotalWeightKg(parsedWeight);

    if (farmCaptures.length === 0) {
      setError(t.farmScan.noCapturesError);
      return;
    }

    setAnalyzing(true);
    setError(null);

    try {
      const response = await analyzeFarm({
        scans: farmCaptures.map((c) => ({ detections: c.detections })),
        total_weight_kg: parsedWeight,
      });
      setFarmResult(response);
      triggerHaptic('ripe', true, true);
      setScreen('farm_split');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      setError(!isAbort && msg ? msg : t.scanner.backendOfflineNotice);
    } finally {
      setAnalyzing(false);
    }
  };

  const countRows = [
    {
      key: 'ripe',
      label: t.batch.ripeLabel,
      pattern: 'criss_cross_grid' as const,
      patternName: t.scanner.patternRipeName,
      count: runningCounts.ripe,
      theme: STATE_THEMES.ripe,
    },
    {
      key: 'nearly_ripe',
      label: t.batch.nearRipeLabel,
      pattern: 'slanting_lines' as const,
      patternName: t.scanner.patternNearName,
      count: runningCounts.nearly_ripe,
      theme: STATE_THEMES.near_ripe,
    },
    {
      key: 'unripe',
      label: t.batch.unripeLabel,
      pattern: 'polka_dots' as const,
      patternName: t.scanner.patternUnripeName,
      count: runningCounts.unripe,
      theme: STATE_THEMES.unripe,
    },
    {
      key: 'uncertain',
      label: t.farmScan.uncertainLabel,
      pattern: 'dashed_question' as const,
      patternName: t.farmScan.uncertainPatternName,
      count: runningCounts.uncertain,
      theme: STATE_THEMES.uncertain,
    },
  ];

  return (
    <main id="main-content" className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
      {/* Header Command Banner */}
      <section
        className="animate-panel-reveal relative overflow-hidden rounded-2xl border border-[#D6D3C4] px-4 py-4 sm:px-7 sm:py-6"
        style={{
          background: 'linear-gradient(125deg, #FFFFFF 0%, #FAFBF7 55%, #EBF4EE 100%)',
          boxShadow:
            '0 12px 30px -14px rgba(18, 78, 59, 0.14), 0 2px 6px -1px rgba(18, 78, 59, 0.05)',
        }}
      >
        <div className="relative flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 sm:gap-5">
          <div className="min-w-0 space-y-1.5 sm:space-y-2">
            <h2 className="font-display text-xl sm:text-[30px] font-extrabold text-[#124E3B] leading-tight">
              {t.farmScan.title}
            </h2>
            <p className="prose-measure text-xs sm:text-[15px] text-[#2E3D36] leading-relaxed">
              {t.farmScan.subtitle}
            </p>
            <div className="hidden sm:flex pt-1 flex-wrap items-center gap-2 text-xs font-semibold text-[#124E3B]">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#E4F2EB] border border-[#A7D4BE]">
                <Sprout className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.farmScan.unitBadge}</span>
              </span>
            </div>
          </div>

          {/* 3-Tile Input Dock */}
          <div className="bg-[#EFECE2]/90 backdrop-blur-xs p-1.5 sm:p-2 rounded-2xl border border-[#D6D3C4] grid grid-cols-3 gap-1.5 sm:gap-2.5 shrink-0 shadow-xs">
            <button
              type="button"
              disabled={loadingPhotos}
              onClick={() => cameraCaptureInputRef.current?.click()}
              className="hover-lift-surface min-w-0 min-h-[68px] sm:min-h-14 p-1.5 sm:px-4 sm:py-2.5 rounded-xl bg-[#124E3B] hover:bg-[#0B382A] disabled:opacity-60 text-white text-center sm:text-left flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1.5 sm:gap-3 shadow-xs cursor-pointer press-tactile"
            >
              <span className="hover-lift-target w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Camera className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-[11px] sm:text-sm font-bold leading-tight sm:whitespace-nowrap">
                  {t.farmScan.takePhoto}
                </span>
                <span className="hidden sm:block text-[11px] font-medium text-[#D8EFE4] leading-tight mt-0.5 whitespace-nowrap">
                  {t.farmScan.takePhotoSublabel}
                </span>
              </span>
            </button>

            <button
              type="button"
              disabled={loadingPhotos}
              onClick={() => uploadInputRef.current?.click()}
              className="hover-lift-surface min-w-0 min-h-[68px] sm:min-h-14 p-1.5 sm:px-4 sm:py-2.5 rounded-xl bg-white hover:bg-[#FDFCF8] disabled:opacity-60 border border-[#D6D3C4] hover:border-[#124E3B] text-[#111C17] text-center sm:text-left flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1.5 sm:gap-3 shadow-2xs cursor-pointer press-tactile"
            >
              <span className="hover-lift-target w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#E4F2EB] text-[#124E3B] flex items-center justify-center shrink-0">
                <Upload className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-[11px] sm:text-sm font-bold leading-tight sm:whitespace-nowrap">
                  {t.farmScan.uploadPhotos}
                </span>
                <span className="hidden sm:block text-[11px] font-medium text-[#516159] leading-tight mt-0.5 whitespace-nowrap">
                  {t.farmScan.uploadSublabel}
                </span>
              </span>
            </button>

            <button
              type="button"
              disabled={loadingPhotos}
              onClick={handleLoadDemoFarmScan}
              className="hover-lift-surface min-w-0 min-h-[68px] sm:min-h-14 p-1.5 sm:px-4 sm:py-2.5 rounded-xl bg-[#B45309] hover:bg-[#92400E] disabled:opacity-60 text-white text-center sm:text-left flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1.5 sm:gap-3 shadow-xs cursor-pointer press-tactile"
            >
              <span className="hover-lift-target w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <FlaskConical className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-[11px] sm:text-sm font-bold leading-tight sm:whitespace-nowrap">
                  {t.farmScan.loadDemo}
                </span>
                <span className="hidden sm:block text-[11px] font-medium text-[#FEF3C7] leading-tight mt-0.5 whitespace-nowrap">
                  {t.farmScan.loadDemoSublabel}
                </span>
              </span>
            </button>

            <input
              ref={uploadInputRef}
              type="file"
              accept="image/jpeg,image/png,image/*"
              multiple
              onChange={handleFilesSelected}
              className="sr-only"
              aria-label={t.farmScan.uploadPhotos}
            />
            <input
              ref={cameraCaptureInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFilesSelected}
              className="sr-only"
              aria-label={t.farmScan.takePhoto}
            />
          </div>
        </div>
      </section>

      {/* Avoid double counting note */}
      <div
        role="note"
        className="bg-[#E4F2EB] border border-[#A7D4BE] text-[#0B382A] rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm font-semibold"
      >
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
        <span>{t.farmScan.doubleCountNote}</span>
      </div>

      {error && (
        <div
          role="alert"
          className="bg-[#FEF3C7] border border-[#D97706] text-[#854D0E] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold">
            <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={handleLoadDemoFarmScan}
            className="min-h-9 px-3.5 rounded-lg bg-[#124E3B] text-white text-xs font-bold cursor-pointer press-tactile"
          >
            {t.farmScan.loadDemo}
          </button>
        </div>
      )}

      {/* Step 1: Captured Crate Photos */}
      <section className="field-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E2D6] pb-3">
          <h3 className="font-display text-lg font-bold text-[#124E3B]">{t.farmScan.step1Title}</h3>
          <div className="flex flex-wrap items-center gap-2">
            {activeBatch && activeBatch.detections.length > 0 && (
              <button
                type="button"
                onClick={handleImportLatestScannerBatch}
                className="min-h-9 px-3 rounded-lg border border-[#A7D4BE] bg-[#E4F2EB] hover:bg-[#D4EBD9] text-xs font-bold text-[#124E3B] inline-flex items-center gap-1.5 cursor-pointer press-tactile"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.farmScan.importLatestScan}</span>
              </button>
            )}
            {farmCaptures.length > 0 && (
              <button
                type="button"
                onClick={() => setFarmCaptures([])}
                className="min-h-9 px-3 rounded-lg border border-[#D6D3C4] hover:bg-[#FEF2F2] hover:border-[#DC2626] text-xs font-bold text-[#516159] hover:text-[#991B1B] inline-flex items-center gap-1.5 cursor-pointer press-tactile"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.farmScan.clearCaptures}</span>
              </button>
            )}
          </div>
        </div>

        {loadingPhotos && (
          <div
            role="status"
            className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#E4F2EB] border border-[#A7D4BE] text-xs sm:text-sm font-bold text-[#124E3B]"
          >
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>{t.farmScan.detectingPhotos}</span>
          </div>
        )}

        {farmCaptures.length > 0 ? (
          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#516159]">
              {t.farmScan.capturedPhotosTitle} ({farmCaptures.length})
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {farmCaptures.map((cap, idx) => (
                <div
                  key={cap.id}
                  className="relative rounded-xl overflow-hidden border border-[#D6D3C4] bg-[#FAF8F2] shadow-2xs"
                >
                  <img
                    src={cap.thumbnail}
                    alt={`${cap.title} (${cap.detections.length} ${t.farmScan.detectionsTag})`}
                    className="w-full h-28 object-cover"
                  />
                  <div className="px-2.5 py-2 flex items-center justify-between gap-1 text-xs">
                    <span className="font-bold text-[#111C17] truncate">{cap.title}</span>
                    <span className="px-1.5 py-0.5 rounded-full bg-[#E4F2EB] text-[#124E3B] font-bold font-numeric shrink-0">
                      {cap.detections.length} {t.farmScan.detectionsTag}
                    </span>
                  </div>
                  {cap.lightingWarning && (
                    <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-[#FEF3C7] border border-[#D97706] text-[#854D0E] text-[10px] font-bold">
                      {t.farmScan.lowLightTag}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeFarmCapture(cap.id)}
                    aria-label={`${t.farmScan.deleteCaptureLabel} ${idx + 1}`}
                    className="absolute top-1.5 right-1.5 min-w-9 min-h-9 w-9 h-9 sm:min-w-7 sm:min-h-7 sm:w-7 sm:h-7 rounded-full bg-[#111C17]/85 hover:bg-[#991B1B] text-white border border-white/25 inline-flex items-center justify-center cursor-pointer press-tactile"
                  >
                    <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          !loadingPhotos && (
            <p className="text-xs sm:text-sm text-[#516159] bg-[#FAF8F2] border border-[#E5E2D6] rounded-xl p-3.5">
              {t.farmScan.noCapturesError}
            </p>
          )
        )}
      </section>

      {/* Step 2 & Step 3 Two-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        {/* Step 2: Running Counts Across Captures */}
        <section className="lg:col-span-7 field-card rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E2D6] pb-3">
            <h3 className="font-display text-lg font-bold text-[#124E3B]">{t.farmScan.step2Title}</h3>
            <span className="px-2.5 py-1 rounded-full bg-[#E4F2EB] text-[#124E3B] text-xs font-bold font-numeric">
              {totalDetected} {t.farmScan.detectionsTag}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-numeric">
            {countRows.map((row) => (
              <div
                key={row.key}
                style={{
                  backgroundColor: row.theme.badgeBgHex,
                  borderColor: row.theme.badgeBorderHex,
                  color: row.theme.badgeInkHex,
                }}
                className="border rounded-xl p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-bold leading-tight">{row.label}</span>
                  <PatternIcon pattern={row.pattern} size={16} />
                </div>
                <p className="text-2xl font-bold">{row.count}</p>
                <p className="text-[11px] font-semibold opacity-90">{row.patternName}</p>
              </div>
            ))}
          </div>

          <div className="border border-[#D6D3C4] rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm tabular-nums">
              <caption className="sr-only">{t.farmScan.runningCountsCaption}</caption>
              <thead>
                <tr className="bg-[#EFECE2] text-[#111C17] border-b border-[#D6D3C4]">
                  <th scope="col" className="py-2 px-2.5 sm:py-2.5 sm:px-3 font-bold">
                    {t.batch.categoryCol}
                  </th>
                  <th scope="col" className="py-2 px-2.5 sm:py-2.5 sm:px-3 font-bold">
                    {t.batch.patternCol}
                  </th>
                  <th scope="col" className="py-2 px-2.5 sm:py-2.5 sm:px-3 font-bold text-right whitespace-nowrap">
                    {t.batch.countCol}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E2D6]">
                {countRows.map((row) => (
                  <tr key={row.key} className="bg-white">
                    <th scope="row" className="py-2 px-2.5 sm:py-2.5 sm:px-3 font-bold text-[#111C17]">
                      {row.label}
                    </th>
                    <td className="py-2 px-2.5 sm:py-2.5 sm:px-3 text-[#2E3D36]">
                      <span className="inline-flex items-center gap-1.5 sm:gap-2">
                        <span style={{ color: row.theme.badgeInkHex }}>
                          <PatternIcon pattern={row.pattern} size={15} />
                        </span>
                        <span>{row.patternName}</span>
                      </span>
                    </td>
                    <td className="py-2 px-2.5 sm:py-2.5 sm:px-3 text-right font-bold font-numeric whitespace-nowrap">
                      {row.count}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-[#FAF8F2] font-bold text-[#124E3B] border-t border-[#D6D3C4]">
                  <th scope="row" colSpan={2} className="py-2 px-2.5 sm:py-2.5 sm:px-3">
                    {t.farmScan.totalDetectionsLabel}
                  </th>
                  <td className="py-2 px-2.5 sm:py-2.5 sm:px-3 text-right font-numeric whitespace-nowrap">
                    {totalDetected}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        {/* Step 3: Total Harvest Weight & Analyse */}
        <form
          onSubmit={handleAnalyze}
          noValidate
          aria-labelledby="farm-weight-heading"
          className="lg:col-span-5 field-card rounded-2xl p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center gap-2 border-b border-[#E5E2D6] pb-3">
            <Scale className="w-5 h-5 text-[#124E3B] shrink-0" aria-hidden="true" />
            <h3 id="farm-weight-heading" className="font-display text-lg font-bold text-[#124E3B]">
              {t.farmScan.step3Title}
            </h3>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="farm-total-weight"
              className="block text-sm font-bold text-[#111C17]"
            >
              {t.farmScan.weightLabel} <span aria-hidden="true">*</span>
            </label>
            <p id="farm-weight-hint" className="text-xs text-[#516159] leading-relaxed">
              {t.farmScan.weightHint}
            </p>
            <input
              ref={weightInputRef}
              id="farm-total-weight"
              name="total_weight_kg"
              type="number"
              min="1"
              step="any"
              inputMode="decimal"
              enterKeyHint="done"
              required
              value={weightInput}
              aria-describedby={weightError ? 'farm-weight-hint farm-weight-error' : 'farm-weight-hint'}
              aria-invalid={weightError ? 'true' : undefined}
              onChange={(e) => {
                setWeightInput(e.target.value);
                if (weightError) setWeightError(null);
              }}
              className="w-full min-h-12 px-3.5 py-2.5 rounded-xl border border-[#787465] bg-white text-[#111C17] text-base font-bold font-numeric focus:outline-none focus-visible:outline-2 focus-visible:outline-[#124E3B]"
            />
            {weightError && (
              <p
                id="farm-weight-error"
                role="alert"
                className="text-xs font-bold text-[#991B1B] bg-[#FEE2E2] border border-[#DC2626] rounded-lg px-3 py-2"
              >
                {weightError}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={analyzing || loadingPhotos}
            className="w-full min-h-12 px-5 rounded-xl bg-[#124E3B] hover:bg-[#0B382A] disabled:opacity-60 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer press-tactile shadow-xs"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>{t.farmScan.analyzingButton}</span>
              </>
            ) : (
              <span>{t.farmScan.analyzeButton}</span>
            )}
          </button>
        </form>
      </div>
    </main>
  );
}
