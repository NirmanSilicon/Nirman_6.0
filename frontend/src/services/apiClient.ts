import { API_TIMEOUT_MS, STATE_THEMES } from '../constants/designTokens';
import type {
  DetectResponse,
  DetectionBox,
  DetectionLabel,
  FarmAnalyzeRequest,
  FarmAnalyzeResponse,
  ScanMode,
} from '../types/detection';

function normalizeLabel(rawLabel: unknown): DetectionLabel {
  const val = String(rawLabel ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (val === 'ripe' || val === 'mature' || val === 'full_ripe') return 'ripe';
  if (
    val === 'near_ripe' ||
    val === 'nearly_ripe' ||
    val === 'breaker' ||
    val === 'turning' ||
    val === 'semi_ripe' ||
    val === 'half_ripe'
  ) {
    return 'near_ripe';
  }
  if (val === 'unripe' || val === 'raw' || val === 'immature') return 'unripe';
  if (val === 'healthy_leaf' || val === 'healthy') return 'healthy_leaf';
  if (val === 'spot_or_blight_leaf' || val === 'blight' || val === 'leaf_alert') {
    return 'spot_or_blight_leaf';
  }
  if (val === 'yellowing_or_viral_leaf' || val === 'viral_leaf') {
    return 'yellowing_or_viral_leaf';
  }
  return 'uncertain';
}

function normalizeBoxArray(
  rawBox: unknown,
  imgW?: number,
  imgH?: number
): [number, number, number, number] {
  if (!Array.isArray(rawBox) || rawBox.length < 4) return [0, 0, 0, 0];
  let [x1, y1, x2, y2] = rawBox.map((n) => Number(n) || 0);
  const looksPixel = x1 > 1 || y1 > 1 || x2 > 1 || y2 > 1;
  if (looksPixel && imgW && imgH && imgW > 0 && imgH > 0) {
    x1 /= imgW;
    x2 /= imgW;
    y1 /= imgH;
    y2 /= imgH;
  }
  return [x1, y1, x2, y2];
}

/**
 * Normalizes backend responses (canonical IshiLens format or variant YOLO keys)
 * and enforces the frontend's pattern mapping (Ripe -> criss_cross_grid,
 * Near Ripe -> slanting_lines, Unripe -> polka_dots).
 */
export function normalizeDetectResponse(
  raw: unknown,
  imageWidth?: number,
  imageHeight?: number
): DetectResponse {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const rawList = Array.isArray(obj.detections)
    ? obj.detections
    : Array.isArray(obj.predictions)
    ? obj.predictions
    : Array.isArray(obj.boxes)
    ? obj.boxes
    : [];

  const detections: DetectionBox[] = rawList.map((item, index) => {
    const det = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const label = normalizeLabel(det.label ?? det.class_name ?? det.class ?? det.name);
    const category =
      det.category === 'leaf' ||
      label === 'healthy_leaf' ||
      label === 'spot_or_blight_leaf' ||
      label === 'yellowing_or_viral_leaf'
        ? 'leaf'
        : 'tomato';

    const patternType = STATE_THEMES[label].pattern;
    const confidence = typeof det.confidence === 'number' ? det.confidence : Number(det.score ?? 0.9);
    const bboxNorm = normalizeBoxArray(
      det.bbox_norm ?? det.bbox ?? det.box,
      imageWidth,
      imageHeight
    );

    return {
      id: typeof det.id === 'string' && det.id ? det.id : `det-${index + 1}`,
      category,
      label,
      display_label:
        typeof det.display_label === 'string' && det.display_label
          ? det.display_label
          : label.replace(/_/g, ' ').toUpperCase(),
      action_text: typeof det.action_text === 'string' ? det.action_text : '',
      nhb_stage_hint: typeof det.nhb_stage_hint === 'string' ? det.nhb_stage_hint : null,
      pattern_type: patternType,
      confidence: Number.isFinite(confidence) ? confidence : 0.9,
      is_uncertain: Boolean(det.is_uncertain) || label === 'uncertain',
      bbox_norm: bboxNorm,
    };
  });

  const existingSummary =
    obj.summary && typeof obj.summary === 'object'
      ? (obj.summary as DetectResponse['summary'])
      : null;

  const summary: DetectResponse['summary'] = existingSummary ?? {
    ripe_count: detections.filter((d) => d.label === 'ripe').length,
    near_ripe_count: detections.filter((d) => d.label === 'near_ripe').length,
    unripe_count: detections.filter((d) => d.label === 'unripe').length,
    uncertain_count: detections.filter((d) => d.label === 'uncertain').length,
    leaf_alert_count: detections.filter(
      (d) => d.label === 'spot_or_blight_leaf' || d.label === 'yellowing_or_viral_leaf'
    ).length,
    primary_voice_cue: '',
  };

  return {
    frame_id: typeof obj.frame_id === 'number' ? obj.frame_id : 1,
    inference_ms: typeof obj.inference_ms === 'number' ? obj.inference_ms : 0,
    lighting_warning: Boolean(obj.lighting_warning),
    detections,
    summary,
  };
}

async function extractErrorDetail(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as {
      detail?: string | Array<{ msg?: string }>;
    };
    if (Array.isArray(body.detail)) {
      const joined = body.detail
        .map((d) => d?.msg)
        .filter(Boolean)
        .join('; ');
      if (joined) return joined;
    } else if (typeof body.detail === 'string' && body.detail.trim()) {
      return body.detail;
    }
  } catch {
    // Non-JSON error body; fall back to default message
  }
  return fallback;
}

/**
 * Uploads a single resized JPEG frame as binary multipart FormData
 * to avoid Base64 inflation (+33.3%) and enforces an AbortController timeout.
 */
export async function postFrameForDetection(
  jpegBlob: Blob,
  mode: ScanMode,
  frameId: number,
  imageWidth?: number,
  imageHeight?: number,
  timeoutMs = API_TIMEOUT_MS
): Promise<DetectResponse> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const formData = new FormData();
    formData.append('file', jpegBlob, `frame_${frameId}.jpg`);
    formData.append('frame_id', String(frameId));

    const response = await fetch(`/api/detect?mode=${mode}&frame_id=${frameId}`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });

    if (!response.ok) {
      const detail = await extractErrorDetail(
        response,
        `Detection server returned HTTP ${response.status}`
      );
      throw new Error(detail);
    }

    const raw = await response.json();
    return normalizeDetectResponse(raw, imageWidth, imageHeight);
  } finally {
    window.clearTimeout(timeout);
  }
}

/**
 * Sends accumulated Farm Scan captures and total harvest weight to FastAPI
 * POST /api/farm/analyze to compute farm-wide ripeness shares and weights.
 */
export async function analyzeFarm(
  payload: FarmAnalyzeRequest,
  timeoutMs = 8000
): Promise<FarmAnalyzeResponse> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch('/api/farm/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      const detail = await extractErrorDetail(
        response,
        `Farm analysis failed (HTTP ${response.status})`
      );
      throw new Error(detail);
    }

    return (await response.json()) as FarmAnalyzeResponse;
  } finally {
    window.clearTimeout(timeout);
  }
}

/**
 * Pings FastAPI /api/health to power the header connection indicator.
 * Treats the Vite dev proxy's offline sentinel `{ status: 'offline' }` as false.
 */
export async function checkBackendHealth(timeoutMs = 2000): Promise<boolean> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch('/api/health', {
      method: 'GET',
      signal: controller.signal,
    });
    if (!response.ok) return false;
    try {
      const payload = (await response.json()) as { status?: string };
      return payload.status !== 'offline';
    } catch {
      return true;
    }
  } catch {
    return false;
  } finally {
    window.clearTimeout(timeout);
  }
}
