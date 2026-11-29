import { create } from 'zustand';
import { DEMO_SAMPLES } from '../constants/mockSamples';
import { formatSummaryVoiceCue, getLabelCopy } from '../constants/translations';
import type {
  AppLanguage,
  AppScreen,
  DetectionBox,
  FarmAnalyzeResponse,
  FarmScanCapture,
  MarketGoal,
  ScanBatchRecord,
  ScanMode,
  SceneSummary,
} from '../types/detection';

const HISTORY_STORAGE_KEY = 'ishilens_batch_history_v1';

function revokeBatchBlobUrls(records: ScanBatchRecord[]) {
  if (typeof URL === 'undefined' || typeof URL.revokeObjectURL !== 'function') return;
  for (const rec of records) {
    if (rec.imageUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(rec.imageUrl);
    }
  }
}

function loadStoredHistory(): ScanBatchRecord[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ScanBatchRecord[]) : [];
  } catch {
    return [];
  }
}

function saveStoredHistory(records: ScanBatchRecord[]) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    // Store metadata and detections without huge blob/object URLs
    const serializable = records.slice(0, 20).map((item) => ({
      ...item,
      imageUrl: item.imageUrl?.startsWith('blob:') ? null : item.imageUrl,
    }));
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(serializable));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

interface IshiState {
  // Navigation & Connection
  screen: AppScreen;
  cameraActive: boolean;
  demoSandbox: boolean;
  activeSampleIndex: number;
  backendOnline: boolean;

  // Farmer Controls
  scanMode: ScanMode;
  language: AppLanguage;
  marketGoal: MarketGoal;
  audioEnabled: boolean;

  // Active Result & Batch History
  summary: SceneSummary;
  latestDetections: DetectionBox[];
  activeBatch: ScanBatchRecord | null;
  batchHistory: ScanBatchRecord[];

  // Farm Scan & Farm Split Session
  farmCaptures: FarmScanCapture[];
  farmTotalWeightKg: number;
  farmResult: FarmAnalyzeResponse | null;

  // Actions
  setScreen: (screen: AppScreen) => void;
  setCameraActive: (active: boolean) => void;
  setDemoSandbox: (enabled: boolean) => void;
  setActiveSampleIndex: (index: number) => void;
  setBackendOnline: (online: boolean) => void;
  setScanMode: (mode: ScanMode) => void;
  setLanguage: (lang: AppLanguage) => void;
  setMarketGoal: (goal: MarketGoal) => void;
  toggleAudio: () => void;
  pushFrameResult: (payload: {
    detections: DetectionBox[];
    summary: SceneSummary;
  }) => void;
  recordBatchScan: (batch: ScanBatchRecord) => void;
  selectBatchFromHistory: (id: string) => void;
  clearBatchHistory: () => void;
  addFarmCaptures: (captures: FarmScanCapture[]) => void;
  removeFarmCapture: (id: string) => void;
  setFarmCaptures: (captures: FarmScanCapture[]) => void;
  setFarmTotalWeightKg: (weight: number) => void;
  setFarmResult: (result: FarmAnalyzeResponse | null) => void;
  resetSession: () => void;
}

const EMPTY_SUMMARY: SceneSummary = {
  ripe_count: 0,
  near_ripe_count: 0,
  unripe_count: 0,
  uncertain_count: 0,
  leaf_alert_count: 0,
  primary_voice_cue: '',
};

const EMPTY_FRAME_STATE = {
  summary: EMPTY_SUMMARY,
  latestDetections: [] as DetectionBox[],
};

const INITIAL_STATE = {
  screen: 'scanner' as AppScreen,
  cameraActive: false,
  demoSandbox: false,
  activeSampleIndex: 0,
  backendOnline: false,
  scanMode: 'both' as ScanMode,
  language: 'en-IN' as AppLanguage,
  marketGoal: 'local_mandi' as MarketGoal,
  audioEnabled: true,
  activeBatch: null as ScanBatchRecord | null,
  farmCaptures: [] as FarmScanCapture[],
  farmTotalWeightKg: 1000,
  farmResult: null as FarmAnalyzeResponse | null,
  ...EMPTY_FRAME_STATE,
};

function relocalizeFrame(
  detections: DetectionBox[],
  summary: SceneSummary,
  language: AppLanguage,
  marketGoal: MarketGoal
): { latestDetections: DetectionBox[]; summary: SceneSummary } {
  if (detections.length === 0) {
    return { latestDetections: detections, summary };
  }

  const nextDetections = detections.map((det) => {
    const copy = getLabelCopy(language, det.label, marketGoal);
    return {
      ...det,
      display_label: copy.displayLabel,
      action_text: copy.actionText,
      nhb_stage_hint: copy.nhbHint,
    };
  });

  return {
    latestDetections: nextDetections,
    summary: {
      ...summary,
      primary_voice_cue: formatSummaryVoiceCue(language, summary, marketGoal),
    },
  };
}

export const useIshiStore = create<IshiState>((set) => ({
  ...INITIAL_STATE,
  batchHistory: loadStoredHistory(),

  setScreen: (screen) => set({ screen }),
  setCameraActive: (cameraActive) => set({ cameraActive }),
  setDemoSandbox: (demoSandbox) =>
    set((s) => (s.demoSandbox === demoSandbox ? s : { demoSandbox, ...EMPTY_FRAME_STATE })),
  setActiveSampleIndex: (activeSampleIndex) =>
    set({ activeSampleIndex, ...EMPTY_FRAME_STATE }),
  setBackendOnline: (backendOnline) => set({ backendOnline }),
  setScanMode: (scanMode) => set({ scanMode }),
  setLanguage: (language) =>
    set((s) => ({
      language,
      ...relocalizeFrame(s.latestDetections, s.summary, language, s.marketGoal),
    })),
  setMarketGoal: (marketGoal) =>
    set((s) => ({
      marketGoal,
      ...relocalizeFrame(s.latestDetections, s.summary, s.language, marketGoal),
    })),
  toggleAudio: () => set((s) => ({ audioEnabled: !s.audioEnabled })),

  pushFrameResult: ({ detections, summary }) =>
    set({
      latestDetections: detections,
      summary,
    }),

  recordBatchScan: (batch) =>
    set((s) => {
      const latest = s.batchHistory[0];
      const isDuplicateDemo =
        batch.source === 'demo' &&
        latest?.source === 'demo' &&
        latest.title === batch.title &&
        latest.stats.totalTomatoes === batch.stats.totalTomatoes &&
        latest.stats.ripeCount === batch.stats.ripeCount &&
        latest.stats.nearRipeCount === batch.stats.nearRipeCount &&
        latest.stats.unripeCount === batch.stats.unripeCount;

      if (isDuplicateDemo && latest) {
        const updatedLatest: ScanBatchRecord = {
          ...latest,
          timestampIso: batch.timestampIso,
          detections: batch.detections,
        };
        const nextHistory = [updatedLatest, ...s.batchHistory.slice(1)];
        saveStoredHistory(nextHistory);
        return {
          activeBatch: updatedLatest,
          batchHistory: nextHistory,
        };
      }

      const nextHistory = [batch, ...s.batchHistory.filter((b) => b.id !== batch.id)].slice(0, 20);
      saveStoredHistory(nextHistory);
      return {
        activeBatch: batch,
        batchHistory: nextHistory,
      };
    }),

  selectBatchFromHistory: (id) =>
    set((s) => {
      const found = s.batchHistory.find((b) => b.id === id);
      if (!found) return s;

      const sampleIdx =
        found.source === 'demo'
          ? Math.max(0, DEMO_SAMPLES.findIndex((smp) => smp.imageUrl === found.imageUrl))
          : s.activeSampleIndex;

      const baseSummary: SceneSummary = {
        ripe_count: found.stats.ripeCount,
        near_ripe_count: found.stats.nearRipeCount,
        unripe_count: found.stats.unripeCount,
        uncertain_count: 0,
        leaf_alert_count: 0,
        primary_voice_cue: '',
      };
      const localized = relocalizeFrame(found.detections, baseSummary, s.language, s.marketGoal);

      return {
        activeBatch: found,
        demoSandbox: found.source === 'demo',
        activeSampleIndex: sampleIdx,
        ...localized,
      };
    }),

  clearBatchHistory: () =>
    set((s) => {
      revokeBatchBlobUrls(s.batchHistory);
      saveStoredHistory([]);
      return {
        batchHistory: [],
        activeBatch: null,
        demoSandbox: false,
        ...EMPTY_FRAME_STATE,
      };
    }),

  addFarmCaptures: (captures) =>
    set((s) => ({
      farmCaptures: [...s.farmCaptures, ...captures],
    })),

  removeFarmCapture: (id) =>
    set((s) => ({
      farmCaptures: s.farmCaptures.filter((c) => c.id !== id),
    })),

  setFarmCaptures: (farmCaptures) => set({ farmCaptures }),
  setFarmTotalWeightKg: (farmTotalWeightKg) => set({ farmTotalWeightKg }),
  setFarmResult: (farmResult) => set({ farmResult }),

  resetSession: () =>
    set((s) => {
      revokeBatchBlobUrls(s.batchHistory);
      saveStoredHistory([]);
      return { ...INITIAL_STATE, batchHistory: [] };
    }),
}));
