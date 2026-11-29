import { create } from 'zustand';
import { UnifiedState, AlertItem } from '../types';

interface TelemetryPoint {
  time: string;
  temperature: number;
  vibration: number;
  current: number;
  dominant_freq: number;
  risk: number;
}

interface MechGuardStore {
  state: UnifiedState;
  history: TelemetryPoint[];
  alerts: AlertItem[];
  activeTab: string;
  wsConnected: boolean;
  
  // Actions
  setState: (newState: UnifiedState) => void;
  setWsConnected: (connected: boolean) => void;
  setActiveTab: (tab: string) => void;
  addAlert: (alert: AlertItem) => void;
  updateAlertStatus: (id: string, status: "ACKNOWLEDGED" | "RESOLVED") => void;
}

const defaultState: UnifiedState = {
  machine_id: "MOTOR_01",
  timestamp: new Date().toISOString(),
  source: "hardware",
  protocol: "mqtt",
  sensor_status: "CONNECTED",
  model_version: "1.0.0",
  temperature_c: 32.4,
  vibration_rms_g: 0.44,
  vibration_peak_g: 0.62,
  dominant_frequency_hz: 25.0,
  motor_current_a: 0.85,
  diagnostics: {
    health_index: 96,
    anomaly_score: 0.04,
    prediction: "NORMAL",
    severity: "NORMAL",
    probable_fault: null,
    confidence: 0.96
  },
  safety: {
    persons_detected: 1,
    missing_ppe: [],
    zone_violation: false,
    unsafe_proximity: false,
    details: []
  },
  risk: {
    score: 0,
    level: "LOW",
    factors: ["Optimal baseline operations"],
    machine_component: 0,
    ppe_component: 0,
    zone_component: 0,
    correlation_bonus: 0,
    active_rules: []
  },
  recommendation: {
    action: "CONTINUE_MONITORING",
    instruction: "Machine and worker safety parameters within operational baseline. Continue standard monitoring.",
    priority: "LOW"
  }
};

export const useMechGuardStore = create<MechGuardStore>((set) => ({
  state: defaultState,
  history: [],
  alerts: [
    {
      id: "ALT-INIT-01",
      timestamp: new Date(Date.now() - 1000 * 60 * 12).toLocaleTimeString(),
      machine_id: "MOTOR_01",
      incident_type: "Operational Startup Check",
      severity: "WARNING",
      risk_score: 30,
      recommendation: "System booted. All ESP32 sensor lines validated.",
      status: "RESOLVED",
      evidence_frame_url: ""
    }
  ],
  activeTab: "live-ops",
  wsConnected: false,

  setState: (newState) => set((prev) => {
    const timeLabel = new Date(newState.timestamp || Date.now()).toLocaleTimeString();
    const newPoint: TelemetryPoint = {
      time: timeLabel,
      temperature: newState.temperature_c,
      vibration: newState.vibration_rms_g,
      current: newState.motor_current_a,
      dominant_freq: newState.dominant_frequency_hz,
      risk: newState.risk.score
    };

    const updatedHistory = [...prev.history, newPoint].slice(-40);

    // Auto-create alert if severity is Warning or Critical and risk >= 60
    let updatedAlerts = [...prev.alerts];
    if (newState.risk.score >= 60 && prev.alerts.length > 0 && prev.alerts[0].risk_score !== newState.risk.score) {
      const newAlert: AlertItem = {
        id: `ALT-${Date.now().toString().slice(-6)}`,
        timestamp: timeLabel,
        machine_id: newState.machine_id,
        incident_type: newState.diagnostics.prediction !== "NORMAL" 
          ? `Machine Fault + Worker Safety Risk` 
          : `Hazard Zone Breach`,
        severity: newState.risk.score >= 80 ? "CRITICAL" : "WARNING",
        risk_score: newState.risk.score,
        recommendation: newState.recommendation.instruction,
        status: "NEW",
        evidence_frame_url: "/static/incidents/incident_latest.jpg"
      };
      updatedAlerts = [newAlert, ...updatedAlerts].slice(0, 50);
    }

    return {
      state: newState,
      history: updatedHistory,
      alerts: updatedAlerts
    };
  }),

  setWsConnected: (connected) => set({ wsConnected: connected }),
  setActiveTab: (tab) => set({ activeTab: tab }),
  addAlert: (alert) => set((prev) => ({ alerts: [alert, ...prev.alerts] })),
  updateAlertStatus: (id, status) => set((prev) => ({
    alerts: prev.alerts.map((a) => (a.id === id ? { ...a, status } : a))
  }))
}));
