import {
  AlertCircle,
  BarChart3,
  Camera,
  CameraOff,
  CheckCircle2,
  FlaskConical,
  Loader2,
  Plus,
  Radio,
  RotateCcw,
  Sprout,
  Upload,
  Volume2,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { STATE_THEMES } from '../constants/designTokens';
import { DEMO_SAMPLES } from '../constants/mockSamples';
import { formatSummaryVoiceCue, TRANSLATIONS } from '../constants/translations';
import {
  acquireCameraOnGesture,
  releaseCameraStream,
  useCameraStream,
} from '../hooks/useCameraStream';
import { calculateBatchStats, formatPercentFormula } from '../logic/batchAnalytics';
import { speakCue, triggerHaptic, unlockAudioOnGesture } from '../logic/feedbackEngine';
import { captureVideoFrameToJpeg, downscaleImageFileToJpeg } from '../logic/imageCapture';
import { drawDetectionsOverlay } from '../logic/patternRenderer';
import { createResultProcessor } from '../logic/resultProcessor';
import { postFrameForDetection } from '../services/apiClient';
import { useIshiStore } from '../store/useIshiStore';
import type { DetectionLabel, ScanBatchRecord } from '../types/detection';
import { PatternIcon } from './PatternIcon';

export function ScannerPortalScreen() {
  const cameraActive = useIshiStore((s) => s.cameraActive);
  const demoSandbox = useIshiStore((s) => s.demoSandbox);
  const activeSampleIndex = useIshiStore((s) => s.activeSampleIndex);
  const language = useIshiStore((s) => s.language);
  const marketGoal = useIshiStore((s) => s.marketGoal);
  const audioEnabled = useIshiStore((s) => s.audioEnabled);
  const latestDetections = useIshiStore((s) => s.latestDetections);
  const summary = useIshiStore((s) => s.summary);
  const activeBatch = useIshiStore((s) => s.activeBatch);

  const setCameraActive = useIshiStore((s) => s.setCameraActive);
  const setDemoSandbox = useIshiStore((s) => s.setDemoSandbox);
  const setActiveSampleIndex = useIshiStore((s) => s.setActiveSampleIndex);
  const setScreen = useIshiStore((s) => s.setScreen);
  const pushFrameResult = useIshiStore((s) => s.pushFrameResult);
  const recordBatchScan = useIshiStore((s) => s.recordBatchScan);
  const addFarmCaptures = useIshiStore((s) => s.addFarmCaptures);

  const [cameraRetryKey, setCameraRetryKey] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [liveScanning, setLiveScanning] = useState(false);
  const [liveInferenceMs, setLiveInferenceMs] = useState<number | null>(null);
  const [lightingWarning, setLightingWarning] = useState(false);
  const [addedToFarm, setAddedToFarm] = useState(false);
  const [noticeText, setNoticeText] = useState<string | null>(null);
  const [highlightFilter, setHighlightFilter] = useState<DetectionLabel | null>(null);
  const [capturedPhoto, setCapturedPhoto] = useState<{
    url: string;
    width: number;
    height: number;
  } | null>(() =>
    !cameraActive && !demoSandbox && activeBatch && activeBatch.source !== 'demo' && activeBatch.imageUrl
      ? {
          url: activeBatch.imageUrl,
          width: activeBatch.imageWidth,
          height: activeBatch.imageHeight,
        }
      : null
  );

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCaptureInputRef = useRef<HTMLInputElement | null>(null);
  const capturedUrlRef = useRef<string | null>(capturedPhoto?.url ?? null);
  const liveInFlightRef = useRef(false);
  const liveFrameIdRef = useRef(0);
  const liveProcessorRef = useRef<ReturnType<typeof createResultProcessor> | null>(null);
  const lastLiveCueRef = useRef('');

  const streamActive = cameraActive && !demoSandbox && capturedPhoto === null;
  const { errorCode: cameraErrorCode } = useCameraStream(
    videoRef,
    streamActive,
    cameraRetryKey
  );

  const t = TRANSLATIONS[language];
  const activeSample = DEMO_SAMPLES[activeSampleIndex] ?? DEMO_SAMPLES[0];

  const safeRevokeIfUnreferenced = (url: string | null | undefined) => {
    if (!url?.startsWith('blob:')) return;
    const state = useIshiStore.getState();
    const stillUsed =
      state.activeBatch?.imageUrl === url || state.batchHistory.some((b) => b.imageUrl === url);
    if (!stillUsed) {
      URL.revokeObjectURL(url);
    }
  };

  useEffect(() => {
    capturedUrlRef.current = capturedPhoto?.url ?? null;
  }, [capturedPhoto?.url]);

  useEffect(() => {
    return () => {
      safeRevokeIfUnreferenced(capturedUrlRef.current);
    };
  }, []);

  useEffect(() => {
    const paint = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const state = useIshiStore.getState();
      const sample = DEMO_SAMPLES[state.activeSampleIndex] ?? DEMO_SAMPLES[0];

      const mediaW = state.demoSandbox
        ? sample.naturalWidth
        : capturedPhoto
        ? capturedPhoto.width
        : videoRef.current?.videoWidth || 1280;
      const mediaH = state.demoSandbox
        ? sample.naturalHeight
        : capturedPhoto
        ? capturedPhoto.height
        : videoRef.current?.videoHeight || 720;

      drawDetectionsOverlay(
        canvas,
        state.latestDetections,
        mediaW,
        mediaH,
        'contain',
        highlightFilter
      );
    };

    paint();

    const observer =
      typeof ResizeObserver !== 'undefined' && canvasRef.current
        ? new ResizeObserver(() => paint())
        : null;
    if (observer && canvasRef.current) {
      observer.observe(canvasRef.current);
    }

    return () => observer?.disconnect();
  }, [
    latestDetections,
    demoSandbox,
    activeSampleIndex,
    capturedPhoto,
    cameraActive,
    highlightFilter,
  ]);

  useEffect(() => {
    if (!streamActive || !liveScanning) {
      liveInFlightRef.current = false;
      return;
    }

    if (!liveProcessorRef.current) {
      liveProcessorRef.current = createResultProcessor();
    } else {
      liveProcessorRef.current.reset();
    }
    lastLiveCueRef.current = '';

    let cancelled = false;
    const timer = window.setInterval(async () => {
      if (cancelled || liveInFlightRef.current) return;
      const video = videoRef.current;
      if (!video || video.readyState < 2 || video.videoWidth === 0) return;

      liveInFlightRef.current = true;
      try {
        const frame = await captureVideoFrameToJpeg(video, 640);
        if (!frame) return;
        URL.revokeObjectURL(frame.previewUrl);
        if (cancelled) return;

        liveFrameIdRef.current += 1;
        const response = await postFrameForDetection(
          frame.blob,
          'both',
          liveFrameIdRef.current,
          frame.width,
          frame.height,
          5000
        );
        if (cancelled) return;

        const state = useIshiStore.getState();
        const processor = liveProcessorRef.current ?? createResultProcessor();
        liveProcessorRef.current = processor;

        const processed = processor.processFrame(response.detections, {
          language: state.language,
          marketGoal: state.marketGoal,
          scanMode: 'both',
        });

        pushFrameResult({
          detections: processed.detections,
          summary: processed.summary,
        });
        setLightingWarning(response.lighting_warning);
        setLiveInferenceMs(response.inference_ms);
        setNoticeText(null);

        const stats = calculateBatchStats(processed.detections);
        const priorityLabel: DetectionLabel =
          stats.ripeCount > 0
            ? 'ripe'
            : stats.nearRipeCount > 0
            ? 'near_ripe'
            : stats.unripeCount > 0
            ? 'unripe'
            : 'uncertain';

        const cue = processed.summary.primary_voice_cue;
        if (cue && cue !== lastLiveCueRef.current) {
          lastLiveCueRef.current = cue;
          triggerHaptic(priorityLabel, true, false);
          speakCue(cue, state.language, priorityLabel, state.audioEnabled, false);
        }
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : '';
          const isTimeoutOrAbort = err instanceof DOMException && err.name === 'AbortError';
          if (!isTimeoutOrAbort) {
            setNoticeText(message || t.scanner.backendOfflineNotice);
          }
        }
      } finally {
        liveInFlightRef.current = false;
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      liveInFlightRef.current = false;
    };
  }, [streamActive, liveScanning, pushFrameResult, t.scanner.backendOfflineNotice]);

  const applyDemoSample = (sampleIdx: number) => {
    unlockAudioOnGesture();
    setLiveScanning(false);
    setLiveInferenceMs(null);
    setAddedToFarm(false);
    releaseCameraStream();
    setCameraActive(false);
    safeRevokeIfUnreferenced(capturedPhoto?.url);
    setCapturedPhoto(null);
    setHighlightFilter(null);
    setNoticeText(null);
    setDemoSandbox(true);
    setActiveSampleIndex(sampleIdx);

    const sample = DEMO_SAMPLES[sampleIdx] ?? DEMO_SAMPLES[0];
    const frame = sample.frames[0];
    setLightingWarning(Boolean(frame.lighting_warning));
    const processor = createResultProcessor();
    const processed = processor.processFrame(frame.detections, {
      language,
      marketGoal,
      scanMode: 'both',
    });

    const stats = calculateBatchStats(processed.detections);
    pushFrameResult({
      detections: processed.detections,
      summary: processed.summary,
    });

    const sampleNames = [
      t.scanner.sampleFloorBatch,
      t.scanner.sampleMixed,
      t.scanner.sampleLeaf,
      t.scanner.sampleLowLight,
    ];

    const record: ScanBatchRecord = {
      id: `demo-${sample.id}-${Date.now()}`,
      timestampIso: new Date().toISOString(),
      source: 'demo',
      title: sampleNames[sampleIdx] ?? sample.id,
      imageUrl: sample.imageUrl,
      imageWidth: sample.naturalWidth,
      imageHeight: sample.naturalHeight,
      detections: processed.detections,
      stats,
      inferenceMs: frame.inference_ms,
    };
    recordBatchScan(record);

    const priorityLabel: DetectionLabel =
      stats.ripeCount > 0
        ? 'ripe'
        : stats.nearRipeCount > 0
        ? 'near_ripe'
        : stats.unripeCount > 0
        ? 'unripe'
        : 'uncertain';
    triggerHaptic(priorityLabel, true, true);
    speakCue(
      processed.summary.primary_voice_cue,
      language,
      priorityLabel,
      audioEnabled,
      true
    );
  };

  const runDetectionOnBlob = async (
    blob: Blob,
    previewUrl: string,
    width: number,
    height: number,
    source: 'camera' | 'upload',
    title: string
  ) => {
    setAnalyzing(true);
    setLiveScanning(false);
    setLiveInferenceMs(null);
    setAddedToFarm(false);
    setNoticeText(null);
    setHighlightFilter(null);
    setDemoSandbox(false);
    setCapturedPhoto((prev) => {
      if (prev?.url && prev.url !== previewUrl) {
        safeRevokeIfUnreferenced(prev.url);
      }
      return { url: previewUrl, width, height };
    });

    try {
      const response = await postFrameForDetection(
        blob,
        'both',
        Date.now(),
        width,
        height,
        8000
      );
      setLightingWarning(response.lighting_warning);
      const processor = createResultProcessor();
      const processed = processor.processFrame(response.detections, {
        language,
        marketGoal,
        scanMode: 'both',
      });
      const stats = calculateBatchStats(processed.detections);

      pushFrameResult({
        detections: processed.detections,
        summary: processed.summary,
      });

      recordBatchScan({
        id: `${source}-${Date.now()}`,
        timestampIso: new Date().toISOString(),
        source,
        title,
        imageUrl: previewUrl,
        imageWidth: width,
        imageHeight: height,
        detections: processed.detections,
        stats,
        inferenceMs: response.inference_ms,
      });

      const priorityLabel: DetectionLabel =
        stats.ripeCount > 0
          ? 'ripe'
          : stats.nearRipeCount > 0
          ? 'near_ripe'
          : stats.unripeCount > 0
          ? 'unripe'
          : 'uncertain';
      triggerHaptic(priorityLabel, true, true);
      speakCue(
        processed.summary.primary_voice_cue,
        language,
        priorityLabel,
        audioEnabled,
        true
      );
    } catch (err) {
      setLightingWarning(false);
      pushFrameResult({
        detections: [],
        summary: {
          ripe_count: 0,
          near_ripe_count: 0,
          unripe_count: 0,
          uncertain_count: 0,
          leaf_alert_count: 0,
          primary_voice_cue: '',
        },
      });
      const message = err instanceof Error ? err.message : '';
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      setNoticeText(!isAbort && message ? message : t.scanner.backendOfflineNotice);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleOpenCamera = () => {
    unlockAudioOnGesture();
    setLiveScanning(false);
    setLiveInferenceMs(null);
    setLightingWarning(false);
    setAddedToFarm(false);
    setNoticeText(null);
    setHighlightFilter(null);
    setDemoSandbox(false);
    safeRevokeIfUnreferenced(capturedPhoto?.url);
    setCapturedPhoto(null);
    pushFrameResult({
      detections: [],
      summary: {
        ripe_count: 0,
        near_ripe_count: 0,
        unripe_count: 0,
        uncertain_count: 0,
        leaf_alert_count: 0,
        primary_voice_cue: '',
      },
    });
    acquireCameraOnGesture();
    setCameraActive(true);
    setCameraRetryKey((k) => k + 1);
  };

  const handleStopCamera = () => {
    setLiveScanning(false);
    setLiveInferenceMs(null);
    releaseCameraStream();
    setCameraActive(false);
  };

  const handleToggleLiveScan = () => {
    unlockAudioOnGesture();
    setNoticeText(null);
    setLiveScanning((prev) => !prev);
  };

  const handleAddActiveToFarmScan = () => {
    if (latestDetections.length === 0) return;
    const thumbnail = capturedPhoto?.url ?? (demoSandbox ? activeSample.imageUrl : '');
    const title = activeBatch?.title ?? `Scan ${new Date().toLocaleTimeString()}`;
    addFarmCaptures([
      {
        id: `scanner-farm-${Date.now()}`,
        title,
        thumbnail,
        lightingWarning,
        detections: latestDetections
          .filter((d) => d.category === 'tomato')
          .map((d) => ({
            class: d.label,
            confidence: d.confidence,
            bbox: d.bbox_norm,
          })),
      },
    ]);
    setAddedToFarm(true);
  };

  const handleCapturePhoto = async () => {
    unlockAudioOnGesture();
    const video = videoRef.current;
    if (!video) return;
    const captured = await captureVideoFrameToJpeg(video, 960);
    if (!captured) return;

    releaseCameraStream();
    setCameraActive(false);

    await runDetectionOnBlob(
      captured.blob,
      captured.previewUrl,
      captured.width,
      captured.height,
      'camera',
      `Camera Scan ${new Date().toLocaleTimeString()}`
    );
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    unlockAudioOnGesture();
    releaseCameraStream();
    setCameraActive(false);

    const previewUrl = URL.createObjectURL(file);
    const prepared = await downscaleImageFileToJpeg(file, 960);

    await runDetectionOnBlob(
      prepared.blob,
      previewUrl,
      prepared.width,
      prepared.height,
      'upload',
      file.name
    );
  };

  const handleSpeakResult = () => {
    unlockAudioOnGesture();
    const cue =
      summary.primary_voice_cue ||
      formatSummaryVoiceCue(language, summary, marketGoal);
    const priority: DetectionLabel =
      summary.ripe_count > 0
        ? 'ripe'
        : summary.near_ripe_count > 0
        ? 'near_ripe'
        : summary.unripe_count > 0
        ? 'unripe'
        : 'uncertain';
    speakCue(cue, language, priority, true, true);
  };

  const toggleHighlight = (target: DetectionLabel) => {
    setHighlightFilter((curr) => (curr === target ? null : target));
  };

  const currentStats = calculateBatchStats(latestDetections);
  const hasVisibleMedia = demoSandbox || capturedPhoto !== null || cameraActive;
  const hasScannedResults = latestDetections.length > 0 || activeBatch !== null;

  const dispatchVerdict =
    currentStats.totalTomatoes === 0
      ? ''
      : currentStats.ripePercent >= 50
      ? t.farmerGuide.verdictImmediate
      : currentStats.ripePercent + currentStats.nearRipePercent >= 60
      ? t.farmerGuide.verdictSplit
      : t.farmerGuide.verdictHold;

  const batchRows = [
    {
      key: 'ripe' as const,
      label: t.batch.ripeLabel,
      pattern: 'criss_cross_grid' as const,
      patternName: t.scanner.patternRipeName,
      farmerAction: t.farmerGuide.crateRipeAction,
      count: currentStats.ripeCount,
      pct: currentStats.ripePercent,
      theme: STATE_THEMES.ripe,
    },
    {
      key: 'near_ripe' as const,
      label: t.batch.nearRipeLabel,
      pattern: 'slanting_lines' as const,
      patternName: t.scanner.patternNearName,
      farmerAction: t.farmerGuide.crateNearAction,
      count: currentStats.nearRipeCount,
      pct: currentStats.nearRipePercent,
      theme: STATE_THEMES.near_ripe,
    },
    {
      key: 'unripe' as const,
      label: t.batch.unripeLabel,
      pattern: 'polka_dots' as const,
      patternName: t.scanner.patternUnripeName,
      farmerAction: t.farmerGuide.crateUnripeAction,
      count: currentStats.unripeCount,
      pct: currentStats.unripePercent,
      theme: STATE_THEMES.unripe,
    },
  ];

  return (
    <main id="main-content" className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
      {/* Agriculture Field Command Station */}
      <section
        className="relative overflow-hidden rounded-2xl border border-[#D6D3C4] px-4 py-4 sm:px-7 sm:py-6"
        style={{
          background: 'linear-gradient(125deg, #FFFFFF 0%, #FAFBF7 55%, #EBF4EE 100%)',
          boxShadow:
            '0 12px 30px -14px rgba(18, 78, 59, 0.14), 0 2px 6px -1px rgba(18, 78, 59, 0.05)',
        }}
      >
        {/* Botanical Tomato Vine & Field Contour Backdrop Illustration */}
        <svg
          aria-hidden="true"
          viewBox="0 0 260 180"
          className="pointer-events-none absolute -right-4 -bottom-4 w-48 sm:w-64 h-36 sm:h-44 text-[#124E3B] opacity-[0.06]"
          fill="none"
        >
          <path
            d="M20 155 C70 115, 115 110, 165 75 C195 55, 220 35, 248 15"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M85 112 C62 88, 64 58, 92 48 C108 66, 108 94, 85 112 Z"
            stroke="currentColor"
            strokeWidth="2.5"
          />
          <path
            d="M150 82 C164 56, 194 52, 208 76 C188 94, 164 96, 150 82 Z"
            stroke="currentColor"
            strokeWidth="2.5"
          />
          <circle cx="118" cy="126" r="24" stroke="currentColor" strokeWidth="2.5" />
          <path
            d="M118 98 L112 106 M118 98 L124 106 M118 98 L118 108"
            stroke="currentColor"
            strokeWidth="2"
          />
          <circle
            cx="192"
            cy="122"
            r="19"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeDasharray="4 3"
          />
        </svg>

        <div className="relative flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 sm:gap-5">
          <div className="min-w-0 space-y-1.5 sm:space-y-2">
            <h2 className="font-display text-xl sm:text-[30px] font-extrabold text-[#124E3B] leading-tight">
              {t.scanner.sectionTitle}
            </h2>
            <p className="prose-measure text-xs sm:text-[15px] text-[#2E3D36] leading-relaxed">
              {t.scanner.sectionSubtitle}
            </p>
            <div className="hidden sm:flex pt-1 flex-wrap items-center gap-2 text-xs font-semibold text-[#124E3B]">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#E4F2EB] border border-[#A7D4BE]">
                <Sprout className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.scanner.unitBadge}</span>
              </span>
            </div>
          </div>

          {/* Tactile 3-Tile Harvest Input Dock (compact 3-across row on mobile, rich horizontal dock on sm+) */}
          <div className="bg-[#EFECE2]/90 backdrop-blur-xs p-1.5 sm:p-2 rounded-2xl border border-[#D6D3C4] grid grid-cols-3 gap-1.5 sm:gap-2.5 shrink-0 shadow-xs">
            {!streamActive ? (
              <button
                type="button"
                onClick={handleOpenCamera}
                className="hover-lift-surface min-w-0 min-h-[68px] sm:min-h-14 p-1.5 sm:px-4 sm:py-2.5 rounded-xl bg-[#124E3B] hover:bg-[#0B382A] text-white text-center sm:text-left flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1.5 sm:gap-3 shadow-xs cursor-pointer press-tactile"
              >
                <span className="hover-lift-target w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Camera className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[11px] sm:text-sm font-bold leading-tight sm:whitespace-nowrap">
                    {capturedPhoto ? t.scanner.retakePhoto : t.scanner.openCamera}
                  </span>
                  <span className="hidden sm:block text-[11px] font-medium text-[#D8EFE4] leading-tight mt-0.5 whitespace-nowrap">
                    {t.scanner.cameraSublabel}
                  </span>
                </span>
              </button>
            ) : (
              <div className="flex flex-col sm:flex-row items-stretch gap-1 sm:gap-1.5">
                <button
                  type="button"
                  onClick={handleCapturePhoto}
                  className="hover-lift-surface flex-1 min-h-10 sm:min-h-14 px-2 sm:px-4 py-1.5 sm:py-2.5 rounded-xl bg-[#138808] hover:bg-[#0F6E06] text-white text-center sm:text-left flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2.5 shadow-xs cursor-pointer press-tactile"
                >
                  <span className="hover-lift-target hidden sm:flex w-10 h-10 rounded-xl bg-white/15 items-center justify-center shrink-0">
                    <Camera className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] sm:text-sm font-bold leading-tight sm:whitespace-nowrap">
                      {t.scanner.capturePhoto}
                    </span>
                    <span className="hidden sm:block text-[11px] font-medium text-white/85 leading-tight mt-0.5 whitespace-nowrap">
                      {t.scanner.captureSublabel}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleStopCamera}
                  aria-label={t.scanner.stopCamera}
                  title={t.scanner.stopCamera}
                  className="min-h-8 sm:min-h-14 px-2 sm:px-3 rounded-lg sm:rounded-xl bg-white hover:bg-[#FEE2E2] border border-[#D6D3C4] hover:border-[#DC2626] text-[#2E3D36] hover:text-[#991B1B] flex items-center justify-center cursor-pointer press-tactile"
                >
                  <CameraOff className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="hover-lift-surface min-w-0 min-h-[68px] sm:min-h-14 p-1.5 sm:px-4 sm:py-2.5 rounded-xl bg-white hover:bg-[#FDFCF8] border border-[#D6D3C4] hover:border-[#124E3B] text-[#111C17] text-center sm:text-left flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1.5 sm:gap-3 shadow-2xs cursor-pointer press-tactile"
            >
              <span className="hover-lift-target w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#E4F2EB] text-[#124E3B] flex items-center justify-center shrink-0">
                <Upload className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-[11px] sm:text-sm font-bold leading-tight sm:whitespace-nowrap">
                  {t.scanner.uploadPhoto}
                </span>
                <span className="hidden sm:block text-[11px] font-medium text-[#516159] leading-tight mt-0.5 whitespace-nowrap">
                  {t.scanner.uploadSublabel}
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => applyDemoSample(0)}
              className="hover-lift-surface min-w-0 min-h-[72px] sm:min-h-14 p-2 sm:px-4 sm:py-2.5 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-white text-center sm:text-left flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1.5 sm:gap-3 shadow-xs cursor-pointer press-tactile"
            >
              <span className="hover-lift-target w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <FlaskConical className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-[11px] sm:text-sm font-bold leading-tight sm:whitespace-nowrap">
                  {t.scanner.demoButton}
                </span>
                <span className="hidden sm:block text-[11px] font-medium text-[#FEF3C7] leading-tight mt-0.5 whitespace-nowrap">
                  {t.scanner.demoSublabel}
                </span>
              </span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="sr-only"
              aria-label={t.scanner.uploadPhoto}
            />
            <input
              ref={nativeCaptureInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileUpload}
              className="sr-only"
              aria-hidden="true"
              tabIndex={-1}
            />
          </div>
        </div>
      </section>

      {/* Camera / Server Alerts */}
      {cameraErrorCode && (
        <div
          role="alert"
          className="bg-[#FEF3C7] border border-[#D97706] text-[#854D0E] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold">
            <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>
              {cameraErrorCode === 'insecure_context'
                ? t.scanner.insecureNotice
                : t.scanner.cameraErrorNotice}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => nativeCaptureInputRef.current?.click()}
              className="min-h-10 px-3 rounded-lg bg-white border border-[#D97706] text-[#854D0E] text-xs font-bold cursor-pointer press-tactile"
            >
              {t.scanner.uploadPhoto}
            </button>
            <button
              type="button"
              onClick={() => applyDemoSample(0)}
              className="min-h-10 px-3.5 rounded-lg bg-[#124E3B] text-white text-xs font-bold cursor-pointer press-tactile"
            >
              {t.scanner.demoButton}
            </button>
          </div>
        </div>
      )}

      {noticeText && (
        <div
          role="status"
          className="bg-[#FEF3C7] border border-[#D97706] text-[#854D0E] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-sm font-bold">
            <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{noticeText}</span>
          </div>
          <button
            type="button"
            onClick={() => applyDemoSample(0)}
            className="min-h-9 px-3.5 rounded-lg bg-[#124E3B] text-white text-xs font-bold cursor-pointer"
          >
            {t.scanner.demoButton}
          </button>
        </div>
      )}

      {/* Main Two-Column Field Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        {/* Left: Inspection Frame + Interactive Pattern Key */}
        <section className="lg:col-span-7 field-card rounded-2xl p-3 sm:p-5 space-y-3.5 sm:space-y-4">
          <div
            className={`relative w-full h-[46svh] min-h-[240px] max-h-[360px] sm:h-[420px] sm:max-h-none rounded-xl overflow-hidden border border-[#D6D3C4] flex items-center justify-center ${
              streamActive ? 'bg-[#0F172A]' : 'bg-[#ECE9DE]'
            }`}
          >
            {!hasVisibleMedia ? (
              <div className="relative w-full h-full flex items-center justify-center p-4 sm:p-6">
                {/* Optical Field Viewfinder SVG Reticle */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 400 280"
                  preserveAspectRatio="none"
                  className="animate-reticle-breathe pointer-events-none absolute inset-3 sm:inset-4 w-[calc(100%-1.5rem)] sm:w-[calc(100%-2rem)] h-[calc(100%-1.5rem)] sm:h-[calc(100%-2rem)] text-[#124E3B]"
                  fill="none"
                >
                  <path d="M2 24 V2 H24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                  <path d="M376 2 H398 V24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                  <path d="M2 256 V278 H24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                  <path d="M376 278 H398 V256" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                </svg>

                <div className="text-center max-w-md space-y-3 sm:space-y-4">
                  {/* Pattern Trio Preview Medallion */}
                  <div className="hover-lift-surface inline-flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-2xl bg-[#FDFCF8] border border-[#D6D3C4] shadow-xs">
                    <span
                      className="hover-lift-target w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center"
                      style={{
                        backgroundColor: STATE_THEMES.ripe.badgeBgHex,
                        color: STATE_THEMES.ripe.badgeInkHex,
                      }}
                    >
                      <PatternIcon pattern="criss_cross_grid" size={19} />
                    </span>
                    <span
                      className="hover-lift-target w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center"
                      style={{
                        backgroundColor: STATE_THEMES.near_ripe.badgeBgHex,
                        color: STATE_THEMES.near_ripe.badgeInkHex,
                      }}
                    >
                      <PatternIcon pattern="slanting_lines" size={19} />
                    </span>
                    <span
                      className="hover-lift-target w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center"
                      style={{
                        backgroundColor: STATE_THEMES.unripe.badgeBgHex,
                        color: STATE_THEMES.unripe.badgeInkHex,
                      }}
                    >
                      <PatternIcon pattern="polka_dots" size={19} />
                    </span>
                  </div>

                  <div className="space-y-1">
                    <p className="font-display text-base sm:text-xl font-bold text-[#124E3B]">
                      {t.scanner.sectionTitle}
                    </p>
                    <p className="text-xs sm:text-sm text-[#516159] leading-relaxed">
                      {t.scanner.idleHint}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={handleOpenCamera}
                      className="min-h-10 px-4 rounded-lg bg-[#124E3B] hover:bg-[#0B382A] text-white font-bold text-xs sm:text-sm cursor-pointer press-tactile"
                    >
                      {t.scanner.openCamera}
                    </button>
                    <button
                      type="button"
                      onClick={() => applyDemoSample(0)}
                      className="min-h-10 px-4 rounded-lg bg-[#B45309] hover:bg-[#92400E] text-white font-bold text-xs sm:text-sm cursor-pointer press-tactile"
                    >
                      {t.scanner.demoButton}
                    </button>
                  </div>
                </div>
              </div>
            ) : demoSandbox ? (
              <img
                data-testid="scanner-media-layer"
                src={activeSample.imageUrl}
                alt={t.scanner.sampleFloorBatch}
                className="w-full h-full object-contain select-none"
              />
            ) : capturedPhoto ? (
              <img
                data-testid="scanner-media-layer"
                src={capturedPhoto.url}
                alt="Captured tomato inspection photo"
                onLoad={(e) => {
                  const img = e.currentTarget;
                  if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                    setCapturedPhoto((prev) =>
                      prev &&
                      (prev.width !== img.naturalWidth || prev.height !== img.naturalHeight)
                        ? { ...prev, width: img.naturalWidth, height: img.naturalHeight }
                        : prev
                    );
                  }
                }}
                className="w-full h-full object-contain select-none"
              />
            ) : (
              <video
                ref={videoRef}
                data-testid="scanner-media-layer"
                autoPlay
                playsInline
                muted
                className="w-full h-full object-contain select-none"
              />
            )}

            <canvas
              ref={canvasRef}
              data-testid="scanner-overlay-canvas"
              className="absolute inset-0 w-full h-full pointer-events-none select-none"
            />

            {/* Live Scan Pill Stamp when continuous streaming detection is active */}
            {streamActive && liveScanning && (
              <div className="animate-verdict-arrive pointer-events-none absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#111C17]/85 text-white text-[11px] font-bold backdrop-blur-xs border border-white/15 shadow-xs">
                <span className="w-2 h-2 rounded-full bg-[#F59E0B] animate-pulse shrink-0" aria-hidden="true" />
                <span>
                  {t.scanner.liveActiveBadge}
                  {liveInferenceMs !== null ? ` · ${Math.round(liveInferenceMs)} ms` : ''}
                </span>
              </div>
            )}

            {/* Specimen Pill Stamp when scanned photo or demo is loaded */}
            {hasVisibleMedia && !streamActive && activeBatch && !analyzing && (
              <div className="animate-verdict-arrive pointer-events-none absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#111C17]/82 text-white text-[11px] font-bold backdrop-blur-xs border border-white/15 max-w-[85%] truncate shadow-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-[#86EFAC] shrink-0" aria-hidden="true" />
                <span className="truncate">{activeBatch.title}</span>
              </div>
            )}

            {/* In-Viewfinder Floating Thumb Shutter Bar on Live Camera */}
            {streamActive && !analyzing && (
              <div className="absolute bottom-2.5 sm:bottom-3 inset-x-2 sm:inset-x-3 z-20 flex flex-nowrap items-center justify-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={handleCapturePhoto}
                  className="hover-lift-surface min-h-11 sm:min-h-12 px-3 sm:px-5 rounded-full bg-[#138808] hover:bg-[#0F6E06] text-white font-bold text-xs sm:text-sm shadow-lg border border-white/25 inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap cursor-pointer press-tactile"
                >
                  <Camera className="hover-lift-target w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.scanner.capturePhoto}</span>
                </button>
                <button
                  type="button"
                  onClick={handleToggleLiveScan}
                  aria-pressed={liveScanning}
                  className={`hover-lift-surface min-h-11 sm:min-h-12 px-3 sm:px-4 rounded-full font-bold text-xs sm:text-sm shadow-lg border border-white/25 inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap cursor-pointer press-tactile ${
                    liveScanning
                      ? 'bg-[#991B1B] hover:bg-[#7F1D1D] text-white'
                      : 'bg-[#B45309] hover:bg-[#92400E] text-white'
                  }`}
                >
                  <Radio className="hover-lift-target w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{liveScanning ? t.scanner.stopLive : t.scanner.startLive}</span>
                </button>
                <button
                  type="button"
                  onClick={handleStopCamera}
                  aria-label={t.scanner.stopCamera}
                  title={t.scanner.stopCamera}
                  className="min-h-11 min-w-11 sm:min-h-12 sm:min-w-12 rounded-full bg-[#111C17]/85 hover:bg-[#991B1B] text-white border border-white/25 inline-flex items-center justify-center shrink-0 shadow-lg cursor-pointer press-tactile"
                >
                  <CameraOff className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}

            {analyzing && (
              <div className="absolute inset-0 bg-[#111C17]/70 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2.5 text-white z-30 overflow-hidden">
                {/* Optical Field Calibration Laser Sweep */}
                <div
                  aria-hidden="true"
                  className="animate-scan-beam pointer-events-none absolute inset-x-0 top-0 h-16"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(167,212,190,0) 0%, rgba(167,212,190,0.35) 75%, rgba(253,230,138,0.85) 98%, rgba(253,230,138,0) 100%)',
                  }}
                />
                <div className="relative z-10 inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#0B382A]/90 border border-[#A7D4BE]/45 shadow-md">
                  <Loader2 className="w-5 h-5 animate-spin text-[#FDE68A]" aria-hidden="true" />
                  <span className="text-sm font-bold">{t.scanner.analyzingLabel}</span>
                </div>
              </div>
            )}
          </div>

          {streamActive && (
            <div className="bg-[#E4F2EB] border border-[#A7D4BE] rounded-lg px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#124E3B]">
                {liveScanning ? t.scanner.liveActiveHint : t.scanner.cameraActiveHint}
              </p>
              <button
                type="button"
                onClick={handleToggleLiveScan}
                aria-pressed={liveScanning}
                className={`min-h-8 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer press-tactile shrink-0 ${
                  liveScanning
                    ? 'bg-[#991B1B] text-white'
                    : 'bg-[#124E3B] text-white hover:bg-[#0B382A]'
                }`}
              >
                <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{liveScanning ? t.scanner.stopLive : t.scanner.startLive}</span>
              </button>
            </div>
          )}

          {lightingWarning && hasVisibleMedia && !analyzing && (
            <div
              role="status"
              className="bg-[#FEF3C7] border border-[#D97706] text-[#854D0E] rounded-lg px-3.5 py-2 flex items-center gap-2 text-xs font-bold"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.scanner.lightingWarning}</span>
            </div>
          )}

          {/* Interactive Click-to-Filter Pattern Legend */}
          <div className="bg-[#FAF8F2] border border-[#D6D3C4] rounded-xl p-3 sm:p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#516159]">
                  {t.scanner.patternLegendTitle}
                </p>
                <p className="text-[11px] text-[#516159] mt-0.5">{t.farmerGuide.filterHint}</p>
              </div>
              {highlightFilter && (
                <button
                  type="button"
                  onClick={() => setHighlightFilter(null)}
                  className="min-h-8 px-2.5 py-1 rounded-md bg-[#124E3B] text-white text-xs font-bold cursor-pointer press-tactile"
                >
                  {t.farmerGuide.showAll}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-2.5">
              {batchRows.map((item) => {
                const selected = highlightFilter === item.key;
                const dimmed = highlightFilter !== null && !selected;
                return (
                  <button
                    key={item.pattern}
                    type="button"
                    onClick={() => toggleHighlight(item.key)}
                    aria-pressed={selected}
                    style={{
                      backgroundColor: item.theme.badgeBgHex,
                      borderColor: selected ? '#124E3B' : item.theme.badgeBorderHex,
                      color: item.theme.badgeInkHex,
                    }}
                    className={`hover-lift-surface border rounded-xl px-3 py-2 sm:py-2.5 flex items-center sm:items-start justify-between sm:justify-start gap-2.5 text-left cursor-pointer press-tactile ${
                      selected ? 'ring-2 ring-[#124E3B] shadow-xs' : ''
                    } ${dimmed ? 'opacity-55' : ''}`}
                  >
                    <div className="flex items-center sm:items-start gap-2.5 min-w-0">
                      <PatternIcon pattern={item.pattern} size={22} className="hover-lift-target sm:mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold leading-tight">{item.label}</p>
                        <p className="text-[11px] font-semibold opacity-90">{item.patternName}</p>
                        <p className="hidden sm:block text-[11px] opacity-80 mt-1 leading-tight">
                          {item.farmerAction}
                        </p>
                      </div>
                    </div>
                    <span className="sm:hidden text-xs font-numeric font-bold px-2 py-0.5 rounded-full bg-white/80 shrink-0">
                      {item.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right: Floor-Laid Count, Visual Split & Percentage Breakdown */}
        <section className="lg:col-span-5 field-card rounded-2xl p-3.5 sm:p-5 space-y-4 animate-panel-reveal">
          <div className="flex items-start justify-between gap-2 border-b border-[#E5E2D6] pb-3">
            <div>
              <h3 className="font-display text-lg sm:text-xl font-bold text-[#124E3B]">
                {t.batch.title}
              </h3>
              <p className="text-xs text-[#516159] mt-0.5">{t.scanner.resultsHeading}</p>
            </div>
            {hasScannedResults && (
              <button
                type="button"
                onClick={handleSpeakResult}
                className="min-h-10 sm:min-h-9 px-3 rounded-lg border border-[#D6D3C4] bg-[#FAF8F2] hover:bg-[#EFECE2] text-xs font-bold text-[#111C17] inline-flex items-center gap-1.5 sm:whitespace-nowrap shrink-0 cursor-pointer press-tactile"
              >
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.scanner.speakResult}</span>
              </button>
            )}
          </div>

          {/* 4 Click-to-Highlight KPI Tiles */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 font-numeric">
            {batchRows.map((item) => {
              const selected = highlightFilter === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => toggleHighlight(item.key)}
                  aria-pressed={selected}
                  style={{
                    backgroundColor: item.theme.badgeBgHex,
                    borderColor: selected ? '#124E3B' : item.theme.badgeBorderHex,
                    color: item.theme.badgeInkHex,
                  }}
                  className={`hover-lift-surface relative overflow-hidden border rounded-xl p-3 sm:p-3.5 text-left cursor-pointer press-tactile ${
                    selected ? 'ring-2 ring-[#124E3B] shadow-xs' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold leading-tight">{item.label}</span>
                    <PatternIcon pattern={item.pattern} size={18} className="hover-lift-target" />
                  </div>
                  <div className="flex items-baseline justify-between mt-1.5 sm:mt-2">
                    <span className="text-2xl sm:text-3xl font-bold">{item.count}</span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white/85">
                      {item.pct.toFixed(1)}%
                    </span>
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setHighlightFilter(null)}
              className="border border-[#A7D4BE] bg-[#E4F2EB] text-[#124E3B] rounded-xl p-3 sm:p-3.5 text-left cursor-pointer press-tactile"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold leading-tight">{t.batch.totalLabel}</span>
                <RotateCcw className="w-4 h-4 opacity-75" aria-hidden="true" />
              </div>
              <div className="flex items-baseline justify-between mt-1.5 sm:mt-2">
                <span className="text-2xl sm:text-3xl font-bold">{currentStats.totalTomatoes}</span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white/85">
                  {currentStats.totalTomatoes > 0 ? '100.0%' : '0.0%'}
                </span>
              </div>
            </button>
          </div>

          {/* Visual Pattern-Coded Maturity Proportion Bar + Farmer Readiness Verdict */}
          {currentStats.totalTomatoes > 0 && (
            <div className="space-y-2.5">
              <div
                className="h-4 w-full rounded-full overflow-hidden flex bg-[#EFECE2] border border-[#D6D3C4] shadow-2xs"
                aria-label="Maturity percentage distribution bar"
              >
                {currentStats.ripePercent > 0 && (
                  <div
                    style={{
                      width: `${currentStats.ripePercent}%`,
                      backgroundColor: STATE_THEMES.ripe.chartHex,
                      backgroundImage:
                        'repeating-linear-gradient(45deg, rgba(255,255,255,0.22) 0 2px, transparent 2px 5px), repeating-linear-gradient(-45deg, rgba(255,255,255,0.22) 0 2px, transparent 2px 5px)',
                    }}
                    title={`${t.batch.ripeLabel}: ${currentStats.ripePercent.toFixed(1)}%`}
                  />
                )}
                {currentStats.nearRipePercent > 0 && (
                  <div
                    style={{
                      width: `${currentStats.nearRipePercent}%`,
                      backgroundColor: STATE_THEMES.near_ripe.chartHex,
                      backgroundImage:
                        'repeating-linear-gradient(-45deg, rgba(255,255,255,0.28) 0 2px, transparent 2px 5px)',
                    }}
                    title={`${t.batch.nearRipeLabel}: ${currentStats.nearRipePercent.toFixed(1)}%`}
                  />
                )}
                {currentStats.unripePercent > 0 && (
                  <div
                    style={{
                      width: `${currentStats.unripePercent}%`,
                      backgroundColor: STATE_THEMES.unripe.chartHex,
                      backgroundImage: 'radial-gradient(rgba(255,255,255,0.38) 1.5px, transparent 1.5px)',
                      backgroundSize: '6px 6px',
                    }}
                    title={`${t.batch.unripeLabel}: ${currentStats.unripePercent.toFixed(1)}%`}
                  />
                )}
              </div>

              <div className="animate-verdict-arrive rounded-xl bg-[#E4F2EB] border border-[#A7D4BE] px-3.5 py-2.5 flex items-start gap-2 text-xs font-bold text-[#0B382A]">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{dispatchVerdict}</span>
              </div>
            </div>
          )}

          {/* Responsive Calculation Formula Table (Card Stack on Mobile, Columns on Desktop) */}
          <div className="border border-[#D6D3C4] rounded-xl overflow-hidden">
            <table className="block sm:table w-full text-left border-collapse text-xs tabular-nums">
              <thead className="sr-only sm:table-header-group">
                <tr className="bg-[#EFECE2] text-[#111C17] border-b border-[#D6D3C4]">
                  <th className="py-2.5 px-2.5 font-bold">{t.batch.categoryCol}</th>
                  <th className="py-2.5 px-2.5 font-bold">{t.batch.patternCol}</th>
                  <th className="py-2.5 px-2.5 font-bold text-right">{t.batch.countCol}</th>
                  <th className="py-2.5 px-2.5 font-bold">{t.batch.formulaCol}</th>
                </tr>
              </thead>
              <tbody className="block sm:table-row-group divide-y divide-[#E5E2D6]">
                {batchRows.map((row) => (
                  <tr
                    key={row.pattern}
                    className="grid grid-cols-[1fr_auto] gap-x-2 gap-y-1.5 px-3 py-2.5 sm:p-0 bg-white sm:table-row"
                  >
                    <td className="sm:py-2.5 sm:px-2.5 font-bold text-[#111C17] sm:table-cell">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="sm:hidden" style={{ color: row.theme.badgeInkHex }}>
                          <PatternIcon pattern={row.pattern} size={14} />
                        </span>
                        <span>{row.label}</span>
                      </span>
                    </td>
                    <td className="hidden sm:table-cell py-2.5 px-2.5 text-[#2E3D36]">
                      <span className="inline-flex items-center gap-1.5">
                        <span style={{ color: row.theme.badgeInkHex }}>
                          <PatternIcon pattern={row.pattern} size={15} />
                        </span>
                        <span>{row.patternName}</span>
                      </span>
                    </td>
                    <td className="sm:py-2.5 sm:px-2.5 font-bold text-right font-numeric sm:table-cell">
                      {row.count}
                    </td>
                    <td className="col-span-2 bg-[#FAF8F2] sm:bg-transparent px-2 py-1 sm:py-2.5 sm:px-2.5 rounded sm:rounded-none font-mono text-[11px] font-medium text-[#2E3D36] sm:table-cell">
                      {formatPercentFormula(row.count, currentStats.totalTomatoes)}
                    </td>
                  </tr>
                ))}
                <tr className="grid grid-cols-[1fr_auto] gap-x-2 gap-y-1 px-3 py-2.5 sm:p-0 bg-[#FAF8F2] font-bold text-[#124E3B] sm:table-row">
                  <td className="sm:py-2.5 sm:px-2.5 sm:table-cell" colSpan={2}>
                    {t.batch.totalLabel}
                  </td>
                  <td className="sm:py-2.5 sm:px-2.5 text-right font-numeric sm:table-cell">
                    {currentStats.totalTomatoes}
                  </td>
                  <td className="col-span-2 sm:py-2.5 sm:px-2.5 font-mono text-[11px] sm:table-cell">
                    {currentStats.totalTomatoes > 0 ? '100.0%' : '0.0%'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {!hasScannedResults && (
            <p className="text-xs text-[#516159] bg-[#FAF8F2] border border-[#E5E2D6] rounded-xl p-3">
              {t.scanner.noScanYet}
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={() => {
                setLiveScanning(false);
                releaseCameraStream();
                setCameraActive(false);
                setScreen('dashboard');
              }}
              className="flex-1 min-h-12 px-4 rounded-xl bg-[#124E3B] hover:bg-[#0B382A] text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer press-tactile shadow-xs"
            >
              <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.scanner.openDashboard}</span>
            </button>

            {hasScannedResults && latestDetections.length > 0 && !streamActive && (
              <button
                type="button"
                onClick={handleAddActiveToFarmScan}
                disabled={addedToFarm}
                className={`min-h-12 px-4 rounded-xl border text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer press-tactile ${
                  addedToFarm
                    ? 'bg-[#E4F2EB] border-[#86EFAC] text-[#0B382A]'
                    : 'bg-[#FAF8F2] hover:bg-[#EFECE2] border-[#D6D3C4] text-[#124E3B]'
                }`}
              >
                {addedToFarm ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{addedToFarm ? t.scanner.addedToFarmScan : t.scanner.addToFarmScan}</span>
              </button>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
