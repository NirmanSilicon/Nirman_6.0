import { create } from 'zustand';
import type {
  CorridorSnapshot,
  ForecastResponse,
  RescueEvaluationResponse,
} from '../types/corridor';
import { switchCorridorApi } from '../services/api';
import { MOCK_SNAPSHOT, getMockSnapshot } from '../services/mockFallback';

interface ConnectionTargetState {
  station_code: string;
  deadline_time: string;
  transfer_buffer_mins: number;
  isCustom?: boolean;
}

function getDefaultConnectionTarget(corridorId: string): ConnectionTargetState {
  const isKolkata = corridorId === 'SER_HWH_KGP';
  return {
    station_code: isKolkata ? 'KGP' : 'BBS',
    deadline_time: isKolkata ? '13:00' : '12:15',
    transfer_buffer_mins: 15,
    isCustom: false,
  };
}

interface RailStore {
  // Navigation & View Flow
  currentView: 'landing' | 'dashboard';
  language: 'EN' | 'HI' | 'OR';
  theme: 'light' | 'dark';
  themeWaveNonce: number;
  targetWaveTheme: 'light' | 'dark';
  selectedTrain: string;
  passengerStatus: 'PRE_BOARDING' | 'ON_BOARD';
  drawerOpen: boolean;
  cabModalOpen: boolean;

  // Real-Time Corridor Data
  activeCorridorId: string;
  corridorEpoch: number;
  activeSnapshot: CorridorSnapshot;
  forecast: ForecastResponse | null;
  rescue: RescueEvaluationResponse | null;
  connectionTarget: ConnectionTargetState;

  // Map Interactive State (Stage 2)
  activeMapView: 'my_train' | 'delays_ahead' | 'alternative_route' | 'full_journey';
  selectedDelayId: string | null;

  // Refresh & Causes
  refreshNonce: number;
  activeCausesByTrain: Record<string, string[]>;

  // Actions
  setCurrentView: (view: 'landing' | 'dashboard') => void;
  setLanguage: (lang: 'EN' | 'HI' | 'OR') => void;
  toggleTheme: () => void;
  commitTheme: (mode: 'light' | 'dark') => void;
  navigateToDashboardWithTrain: (trainNo?: string) => void;
  setSelectedTrain: (trainNo: string) => void;
  setPassengerStatus: (status: 'PRE_BOARDING' | 'ON_BOARD') => void;
  setDrawerOpen: (open: boolean) => void;
  setCabModalOpen: (open: boolean) => void;
  setConnectionTarget: (target: Partial<ConnectionTargetState>) => void;
  setActiveMapView: (view: 'my_train' | 'delays_ahead' | 'alternative_route' | 'full_journey') => void;
  setSelectedDelayId: (id: string | null) => void;
  updateSnapshot: (snapshot: CorridorSnapshot) => void;
  setForecast: (forecast: ForecastResponse) => void;
  setRescue: (rescue: RescueEvaluationResponse) => void;
  setTrainCauses: (trainNo: string, causes: string[]) => void;
  clearAllCauses: () => void;
  triggerRefresh: () => void;
  switchCorridor: (corridorId: string) => Promise<void>;
}

function buildCorridorSwitchState(
  corridorId: string,
  snapshot: CorridorSnapshot,
  currentTrain: string,
  prevRefreshNonce: number,
  prevCorridorEpoch: number
) {
  const trainExists = snapshot.trains.some((t) => t.train_no === currentTrain);
  const nextTrain = trainExists ? currentTrain : (snapshot.trains[0]?.train_no ?? '12821');
  return {
    activeCorridorId: corridorId,
    corridorEpoch: prevCorridorEpoch + 1,
    activeSnapshot: snapshot,
    selectedTrain: nextTrain,
    forecast: null,
    rescue: null,
    selectedDelayId: null,
    activeMapView: 'my_train' as const,
    cabModalOpen: false,
    connectionTarget: getDefaultConnectionTarget(corridorId),
    refreshNonce: prevRefreshNonce + 1,
  };
}

export const useRailStore = create<RailStore>((set, get) => ({
  currentView: 'landing',
  language: 'EN',
  theme: 'light',
  themeWaveNonce: 0,
  targetWaveTheme: 'light',
  selectedTrain: '12821',
  passengerStatus: 'ON_BOARD',
  drawerOpen: false,
  cabModalOpen: false,

  activeCorridorId: 'ECoR_BHC_PURI',
  corridorEpoch: 0,

  activeMapView: 'my_train',
  selectedDelayId: null,

  activeSnapshot: MOCK_SNAPSHOT,
  forecast: null,
  rescue: null,
  connectionTarget: getDefaultConnectionTarget('ECoR_BHC_PURI'),

  refreshNonce: 0,
  activeCausesByTrain: {},

  setCurrentView: (view) => set({ currentView: view }),
  setLanguage: (lang) => set({ language: lang }),
  toggleTheme: () =>
    set((state) => ({
      themeWaveNonce: state.themeWaveNonce + 1,
      targetWaveTheme: state.theme === 'dark' ? 'light' : 'dark',
    })),
  commitTheme: (mode) => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', mode === 'dark');
    }
    set({ theme: mode });
  },
  navigateToDashboardWithTrain: (trainNo) =>
    set((state) => {
      const nextTrain = trainNo || state.selectedTrain;
      const changed = nextTrain !== state.selectedTrain;
      return {
        currentView: 'dashboard',
        selectedTrain: nextTrain,
        ...(changed ? { forecast: null, rescue: null, selectedDelayId: null } : {}),
      };
    }),
  setSelectedTrain: (trainNo) =>
    set((state) => {
      const changed = trainNo !== state.selectedTrain;
      return {
        selectedTrain: trainNo,
        connectionTarget: { ...state.connectionTarget, isCustom: false },
        ...(changed ? { forecast: null, rescue: null, selectedDelayId: null } : {}),
      };
    }),
  setPassengerStatus: (status) => set({ passengerStatus: status }),
  setDrawerOpen: (open) => set({ drawerOpen: open }),
  setCabModalOpen: (open) => set({ cabModalOpen: open }),
  setConnectionTarget: (target) =>
    set((state) => ({
      connectionTarget: { ...state.connectionTarget, ...target },
    })),
  setActiveMapView: (view) => set({ activeMapView: view }),
  setSelectedDelayId: (id) => set({ selectedDelayId: id }),
  updateSnapshot: (snapshot) => {
    const activeCorridorId = snapshot.corridor_id || get().activeCorridorId;
    set({ activeCorridorId, activeSnapshot: snapshot });
  },
  setForecast: (forecast) => set({ forecast }),
  setRescue: (rescue) => set({ rescue }),
  setTrainCauses: (trainNo, causes) =>
    set((state) => ({
      activeCausesByTrain: { ...state.activeCausesByTrain, [trainNo]: causes },
    })),
  clearAllCauses: () => set({ activeCausesByTrain: {} }),
  triggerRefresh: () => set((state) => ({ refreshNonce: state.refreshNonce + 1 })),
  switchCorridor: async (targetCorridorId: string) => {
    const { activeSnapshot, selectedTrain, refreshNonce, corridorEpoch } = get();
    const currentSpeed = activeSnapshot.speed_multiplier || 1;
    const switchEpoch = corridorEpoch + 1;
    set({ corridorEpoch: switchEpoch });

    const snap = await switchCorridorApi(targetCorridorId, currentSpeed);
    if (get().corridorEpoch !== switchEpoch) {
      // A newer corridor switch superseded this request
      return;
    }

    if (snap) {
      set(
        buildCorridorSwitchState(
          targetCorridorId,
          snap,
          selectedTrain,
          get().refreshNonce,
          switchEpoch
        )
      );
      return;
    }

    // Fallback update with corridor-matched snapshot
    const fallbackSnap = getMockSnapshot(targetCorridorId);
    set(
      buildCorridorSwitchState(
        targetCorridorId,
        {
          ...fallbackSnap,
          corridor_id: targetCorridorId,
          speed_multiplier: currentSpeed || fallbackSnap.speed_multiplier,
        },
        selectedTrain,
        refreshNonce,
        switchEpoch
      )
    );
  },
}));
