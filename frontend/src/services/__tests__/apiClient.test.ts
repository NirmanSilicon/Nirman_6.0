import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  analyzeFarm,
  checkBackendHealth,
  normalizeDetectResponse,
  postFrameForDetection,
} from '../apiClient';

describe('apiClient', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('uploads binary JPEG FormData to /api/detect with mode and frame_id', async () => {
    const mockPayload = {
      frame_id: 7,
      inference_ms: 45,
      lighting_warning: false,
      detections: [],
      summary: {
        ripe_count: 0,
        near_ripe_count: 0,
        unripe_count: 0,
        uncertain_count: 0,
        leaf_alert_count: 0,
        primary_voice_cue: '',
      },
    };

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(mockPayload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const blob = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' });
    const result = await postFrameForDetection(blob, 'both', 7);

    expect(result).toEqual(mockPayload);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe('/api/detect?mode=both&frame_id=7');
    expect(init?.method).toBe('POST');
    expect(init?.body).toBeInstanceOf(FormData);
    const formData = init?.body;
    if (!(formData instanceof FormData)) {
      throw new Error('Expected FormData body');
    }
    const fileEntry = formData.get('file') as File;
    expect(fileEntry).toBeInstanceOf(Blob);
    expect(fileEntry.name).toBe('frame_7.jpg');
  });

  it('throws when server returns non-2xx status', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('Server Error', { status: 500 }));
    const blob = new Blob([new Uint8Array([1])], { type: 'image/jpeg' });

    await expect(postFrameForDetection(blob, 'tomato', 1)).rejects.toThrow(/HTTP 500/);
  });

  it('aborts request after 2500ms timeout', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((_url, init) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'));
        });
      });
    });

    const blob = new Blob([new Uint8Array([1])], { type: 'image/jpeg' });
    const promise = postFrameForDetection(blob, 'both', 3);
    const rejectionAssertion = expect(promise).rejects.toThrow(/Aborted/);

    await vi.advanceTimersByTimeAsync(2500);
    await rejectionAssertion;
  });

  it('checks /api/health and returns false on network failure or offline proxy sentinel', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('{"status":"ok"}', { status: 200 }));
    await expect(checkBackendHealth()).resolves.toBe(true);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('{"status":"offline"}', { status: 200 })
    );
    await expect(checkBackendHealth()).resolves.toBe(false);

    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Network down'));
    await expect(checkBackendHealth()).resolves.toBe(false);
  });

  it('normalizes variant backend labels and pixel bboxes into canonical pattern types', () => {
    const normalized = normalizeDetectResponse(
      {
        predictions: [
          { class_name: 'ripe', confidence: 0.91, bbox: [100, 100, 300, 300] },
          { class_name: 'nearly_ripe', confidence: 0.85, bbox: [400, 100, 600, 300] },
          { class_name: 'unripe', confidence: 0.88, bbox: [700, 100, 900, 300] },
        ],
      },
      1000,
      1000
    );

    expect(normalized.detections[0].label).toBe('ripe');
    expect(normalized.detections[0].pattern_type).toBe('criss_cross_grid');
    expect(normalized.detections[0].bbox_norm).toEqual([0.1, 0.1, 0.3, 0.3]);

    expect(normalized.detections[1].label).toBe('near_ripe');
    expect(normalized.detections[1].pattern_type).toBe('slanting_lines');

    expect(normalized.detections[2].label).toBe('unripe');
    expect(normalized.detections[2].pattern_type).toBe('polka_dots');
    expect(normalized.summary.ripe_count).toBe(1);
    expect(normalized.summary.near_ripe_count).toBe(1);
    expect(normalized.summary.unripe_count).toBe(1);
  });

  it('posts Farm Scan batch payload to /api/farm/analyze and surfaces FastAPI detail errors', async () => {
    const mockResult = {
      counts: { unripe: 4, nearly_ripe: 10, ripe: 6, uncertain: 1 },
      shares: { unripe: 0.2, nearly_ripe: 0.5, ripe: 0.3 },
      uncertain_share: 0.0476,
      quantities_kg: { unripe: 200, nearly_ripe: 500, ripe: 300 },
      warnings: [],
    };

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify(mockResult), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const res = await analyzeFarm({
      scans: [{ detections: [{ class: 'ripe', confidence: 0.9 }] }],
      total_weight_kg: 1000,
    });
    expect(res).toEqual(mockResult);
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/farm/analyze',
      expect.objectContaining({ method: 'POST' })
    );

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ detail: 'total_weight_kg must be greater than 0.' }), {
        status: 422,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    await expect(
      analyzeFarm({ scans: [{ detections: [] }], total_weight_kg: 0 })
    ).rejects.toThrow(/total_weight_kg must be greater than 0/);
  });
});
