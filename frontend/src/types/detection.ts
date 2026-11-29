export type CropCategory = 'tomato' | 'leaf';

export type DetectionLabel =
  | 'unripe'
  | 'near_ripe'
  | 'ripe'
  | 'healthy_leaf'
  | 'spot_or_blight_leaf'
  | 'yellowing_or_viral_leaf'
  | 'uncertain';

export type PatternType =
  | 'criss_cross_grid'
  | 'slanting_lines'
  | 'polka_dots'
  | 'dashed_warning_triangle'
  | 'solid_healthy_ring'
  | 'dashed_question';

export type ScanMode = 'tomato' | 'leaf' | 'both';
export type AppLanguage = 'en-IN' | 'hi-IN' | 'or-IN';
export type MarketGoal = 'local_mandi' | 'long_distance';
export type AppScreen = 'scanner' | 'dashboard' | 'farm_scan' | 'farm_split';
export type LightingTone = 'bright' | 'dark';
export type ScanSource = 'camera' | 'upload' | 'demo';
export type RipenessClass = 'unripe' | 'nearly_ripe' | 'ripe';

export interface DetectionBox {
  id: string;
  category: CropCategory;
  label: DetectionLabel;
  display_label: string;
  action_text: string;
  nhb_stage_hint: string | null;
  pattern_type: PatternType;
  confidence: number;
  is_uncertain: boolean;
  /** Normalized [x1, y1, x2, y2] in range [0.0, 1.0] */
  bbox_norm: [number, number, number, number];
}

export interface SceneSummary {
  ripe_count: number;
  near_ripe_count: number;
  unripe_count: number;
  uncertain_count: number;
  leaf_alert_count: number;
  primary_voice_cue: string;
}

export interface DetectResponse {
  frame_id: number;
  inference_ms: number;
  lighting_warning: boolean;
  detections: DetectionBox[];
  summary: SceneSummary;
}

export interface BatchSummaryStats {
  ripeCount: number;
  nearRipeCount: number;
  unripeCount: number;
  uncertainCount: number;
  leafAlertCount: number;
  totalTomatoes: number;
  ripePercent: number;
  nearRipePercent: number;
  unripePercent: number;
}

export interface ScanBatchRecord {
  id: string;
  timestampIso: string;
  source: ScanSource;
  title: string;
  imageUrl: string | null;
  imageWidth: number;
  imageHeight: number;
  detections: DetectionBox[];
  stats: BatchSummaryStats;
  inferenceMs: number | null;
}

export interface FarmScanDetection {
  class: string;
  confidence: number;
  bbox?: [number, number, number, number];
}

export interface FarmScanCapture {
  id: string;
  title: string;
  detections: FarmScanDetection[];
  thumbnail: string;
  lightingWarning?: boolean;
}

export interface FarmAnalyzeRequest {
  scans: { detections: FarmScanDetection[] }[];
  total_weight_kg: number;
}

export interface FarmAnalyzeResponse {
  counts: {
    unripe: number;
    nearly_ripe: number;
    ripe: number;
    uncertain: number;
  };
  shares: Record<RipenessClass, number>;
  uncertain_share: number;
  quantities_kg: Record<RipenessClass, number>;
  warnings: string[];
}
