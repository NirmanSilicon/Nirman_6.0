export interface DiagnosticsResult {
  health_index: number;
  anomaly_score: number;
  prediction: string;
  severity: "NORMAL" | "WARNING" | "CRITICAL";
  probable_fault: string | null;
  confidence: number;
}

export interface WorkerSafetyStatus {
  persons_detected: number;
  missing_ppe: string[];
  zone_violation: boolean;
  unsafe_proximity: boolean;
  details: any[];
}

export interface RiskBreakdown {
  score: number;
  level: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  factors: string[];
  machine_component: number;
  ppe_component: number;
  zone_component: number;
  correlation_bonus: number;
  active_rules: string[];
}

export interface ActionRecommendation {
  action: string;
  instruction: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
}

export interface UnifiedState {
  machine_id: string;
  timestamp: string;
  source: string;
  protocol: string;
  sensor_status: "CONNECTED" | "STALE" | "DISCONNECTED";
  model_version: string;
  temperature_c: number;
  vibration_rms_g: number;
  vibration_peak_g: number;
  dominant_frequency_hz: number;
  motor_current_a: number;
  diagnostics: DiagnosticsResult;
  safety: WorkerSafetyStatus;
  risk: RiskBreakdown;
  recommendation: ActionRecommendation;
}

export interface AlertItem {
  id: string;
  timestamp: string;
  machine_id: string;
  incident_type: string;
  severity: "WARNING" | "CRITICAL";
  risk_score: number;
  recommendation: string;
  status: "NEW" | "ACKNOWLEDGED" | "RESOLVED";
  evidence_frame_url?: string;
}
