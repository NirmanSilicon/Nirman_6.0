import axios from 'axios';
import {
  ANALYTICS_COMPARISONS,
  ENERGY_SERIES_BY_RANGE,
  FACTORY_INFO,
  INITIAL_AGENTS,
  INITIAL_AGENT_LOGS,
  INITIAL_ALERTS,
  INITIAL_BATTERY_STATE,
  INITIAL_SCHEDULES,
  KPI_BY_RANGE,
} from '../data/mockData';

/**
 * VidyutSync API Client
 * ─────────────────────
 * Set VITE_USE_MOCK_DATA=false and VITE_API_BASE_URL=http://localhost:8000
 * in .env to connect to the live FastAPI backend.
 *
 * When VITE_USE_MOCK_DATA=false every call goes to the backend.
 * On network error the client gracefully falls back to mock data so the
 * UI never breaks during development.
 */
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';
const USE_MOCK_DATA = import.meta.env.VITE_USE_MOCK_DATA !== 'false' || !API_BASE_URL;
const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8001/ws/live';

export const apiClient = axios.create({
  baseURL: API_BASE_URL || undefined,
  timeout: 12000,
  headers: { 'Content-Type': 'application/json' },
});

// ── interceptor: log errors to console in dev ──────────────────────────────
apiClient.interceptors.response.use(
  (res) => res,
  (err) => {
    if (import.meta.env.DEV) {
      console.warn('[VidyutSync API]', err?.config?.url, err?.message);
    }
    return Promise.reject(err);
  }
);

const simulateLatency = (ms = 220) => new Promise((r) => setTimeout(r, ms));

/**
 * Calls the live endpoint when configured; falls back to mock on error.
 */
async function fetchWithFallback(endpoint, mockResolver) {
  if (USE_MOCK_DATA) {
    await simulateLatency();
    return mockResolver();
  }
  try {
    const res = await apiClient.get(endpoint);
    return res.data;
  } catch (err) {
    console.warn(`[VidyutSync] Falling back to mock for ${endpoint}:`, err?.message);
    return mockResolver();
  }
}

/**
 * POSTs to the live backend; swallows network errors gracefully.
 */
async function postToBackend(endpoint, payload = {}) {
  if (USE_MOCK_DATA) {
    await simulateLatency(300);
    return { status: 'mock_ok' };
  }
  try {
    const res = await apiClient.post(endpoint, payload);
    return res.data;
  } catch (err) {
    console.warn(`[VidyutSync] POST ${endpoint} failed:`, err?.message);
    return { status: 'error', message: err?.message };
  }
}

// ═══════════════════════════════════════════════════════════════════════════
//  READ endpoints — consumed by VidyutContext.jsx loadDashboardData
// ═══════════════════════════════════════════════════════════════════════════
export const vidyutService = {
  isMockMode: () => USE_MOCK_DATA,

  // ── Overview / Energy Monitoring ─────────────────────────────────────────
  getFactoryInfo: () =>
    fetchWithFallback('/factory', () => FACTORY_INFO),

  getOverviewKpis: (range = 'Today') =>
    fetchWithFallback(`/energy/kpis?range=${range}`, () => KPI_BY_RANGE[range] || KPI_BY_RANGE.Today),

  getEnergySeries: (range = 'Today') =>
    fetchWithFallback(`/energy/series?range=${range}`, () => ENERGY_SERIES_BY_RANGE[range] || ENERGY_SERIES_BY_RANGE.Today),

  // ── Multi-Agent system ────────────────────────────────────────────────────
  getAgents: () =>
    fetchWithFallback('/agents', () => INITIAL_AGENTS),

  getAgentLogs: () =>
    fetchWithFallback('/agents/logs', () => INITIAL_AGENT_LOGS),

  // ── Production Scheduling ─────────────────────────────────────────────────
  getSchedules: () =>
    fetchWithFallback('/schedules', () => INITIAL_SCHEDULES),

  // ── Battery / BESS ────────────────────────────────────────────────────────
  getBatteryState: () =>
    fetchWithFallback('/battery', () => INITIAL_BATTERY_STATE),

  // ── Analytics & Reporting ─────────────────────────────────────────────────
  getAnalytics: () =>
    fetchWithFallback('/analytics', () => ANALYTICS_COMPARISONS),

  // ── Alerts ────────────────────────────────────────────────────────────────
  getAlerts: () =>
    fetchWithFallback('/alerts', () => INITIAL_ALERTS),

  // ── Orchestrator health & status ─────────────────────────────────────────
  getHealth: () =>
    fetchWithFallback('/api/v1/health', () => ({ status: 'healthy (mock)', mode: 'shadow' })),

  getOrchestratorStatus: () =>
    fetchWithFallback('/api/v1/orchestrator/status', () => ({
      mode: 'shadow',
      telemetry: {},
      active_orders: [],
      kpis: {},
    })),

  getRewards: (limit = 50) =>
    fetchWithFallback(`/api/v1/metrics/rewards?limit=${limit}`, () => []),

  getMetricsSummary: () =>
    fetchWithFallback('/api/v1/metrics/summary', () => ({
      mode: 'shadow',
      kpis: {},
      active_overrides_count: 0,
    })),

  // ═════════════════════════════════════════════════════════════════════════
  //  WRITE endpoints — user actions trigger backend mutations
  // ═════════════════════════════════════════════════════════════════════════

  /**
   * Approve a production schedule shift.
   * Sends a manual override for the given machine to the backend
   * and also triggers an orchestration tick to reflect the approval.
   */
  approveSchedule: (scheduleId, machineId) =>
    postToBackend('/api/v1/orchestrator/override', {
      asset_id: machineId,
      setpoints: { schedule_approved: true, recommendation_id: scheduleId },
      notes: `Operator approved recommendation ${scheduleId}`,
    }),

  /**
   * Reject a schedule recommendation.
   */
  rejectSchedule: (scheduleId, machineId) =>
    postToBackend('/api/v1/orchestrator/override', {
      asset_id: machineId,
      setpoints: { schedule_approved: false, recommendation_id: scheduleId },
      notes: `Operator rejected recommendation ${scheduleId}`,
    }),

  /**
   * Manual override — set a custom schedule window for a machine.
   */
  overrideSchedule: (scheduleId, machineId, startHour, endHour) =>
    postToBackend('/api/v1/orchestrator/override', {
      asset_id: machineId,
      setpoints: {
        schedule_approved: false,
        manual_override: true,
        recommended_start: startHour,
        recommended_end: endHour,
        recommendation_id: scheduleId,
      },
      notes: `Operator manual override for ${machineId}: ${startHour}:00–${endHour}:00`,
    }),

  /**
   * Update BESS reserve threshold on the backend.
   */
  updateReserveThreshold: (thresholdPct) =>
    postToBackend('/api/v1/orchestrator/override', {
      asset_id: 'bess',
      setpoints: { reserve_threshold_pct: thresholdPct },
      notes: `Operator updated BESS minimum reserve to ${thresholdPct}%`,
    }),

  /**
   * Trigger an immediate Dec-POMDP orchestration tick.
   */
  triggerTick: (stateOverride = null) =>
    postToBackend('/api/v1/orchestrator/tick', stateOverride ? { state_override: stateOverride } : {}),

  /**
   * Switch orchestration mode: 'shadow' | 'live_pilot'
   */
  switchMode: (mode) =>
    postToBackend('/api/v1/orchestrator/mode', { mode }),

  /**
   * Ingest a telemetry reading.
   */
  ingestTelemetry: (assetId, metric, value, unit = '') =>
    postToBackend('/api/v1/telemetry', { asset_id: assetId, metric, value, unit }),

  /**
   * Post a new ERP work order.
   */
  createWorkOrder: (payload) =>
    postToBackend('/api/v1/workorders', payload),

  /**
   * Clear an operator override for an asset.
   */
  clearOverride: async (assetId) => {
    if (USE_MOCK_DATA) return { status: 'mock_ok' };
    try {
      const res = await apiClient.delete(`/api/v1/orchestrator/override/${assetId}`);
      return res.data;
    } catch (err) {
      console.warn(`[VidyutSync] DELETE override/${assetId} failed:`, err?.message);
      return { status: 'error', message: err?.message };
    }
  },

  // ═════════════════════════════════════════════════════════════════════════
  //  WebSocket — real-time orchestration events streamed to dashboard
  // ═════════════════════════════════════════════════════════════════════════

  /**
   * Opens a WebSocket connection to /ws/live.
   * @param {(data: object) => void} onMessage - called with parsed JSON payload
   * @param {() => void}             onOpen    - called on connection open
   * @param {() => void}             onClose   - called on connection close
   * @returns {WebSocket}
   */
  connectWebSocket: (onMessage, onOpen, onClose) => {
    if (USE_MOCK_DATA) {
      console.info('[VidyutSync] Mock mode — WebSocket skipped.');
      return null;
    }
    const wsUrl = WS_URL;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.info('[VidyutSync] WebSocket connected to', wsUrl);
      onOpen?.();
      // Send periodic ping to keep alive
      ws._pingInterval = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) ws.send('ping');
      }, 25_000);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data !== 'pong') onMessage?.(data);
      } catch {
        // ignore non-JSON frames
      }
    };

    ws.onclose = () => {
      clearInterval(ws._pingInterval);
      console.info('[VidyutSync] WebSocket disconnected.');
      onClose?.();
    };

    ws.onerror = (err) => {
      console.warn('[VidyutSync] WebSocket error:', err);
    };

    return ws;
  },
};
