import { describe, expect, it, vi } from 'vitest';
import type { DetectionBox } from '../../types/detection';
import { drawDetectionsOverlay } from '../patternRenderer';

function createMockCtx() {
  const strokes: string[] = [];
  const fills: string[] = [];
  let _strokeStyle = '';
  let _fillStyle = '';

  const ctx = {
    get strokeStyle() {
      return _strokeStyle;
    },
    set strokeStyle(v: string) {
      _strokeStyle = v;
    },
    get fillStyle() {
      return _fillStyle;
    },
    set fillStyle(v: string) {
      _fillStyle = v;
    },
    lineWidth: 1,
    globalAlpha: 1,
    font: '',
    textBaseline: 'alphabetic',
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    roundRect: vi.fn(),
    closePath: vi.fn(),
    rect: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(() => {
      if (typeof _fillStyle === 'string') fills.push(_fillStyle);
    }),
    stroke: vi.fn(() => {
      if (typeof _strokeStyle === 'string') strokes.push(_strokeStyle);
    }),
    setLineDash: vi.fn(),
    measureText: vi.fn(() => ({ width: 64 })),
    fillText: vi.fn(),
    createPattern: vi.fn(() => ({} as CanvasPattern)),
    __recorded: { strokes, fills },
  };
  return ctx as unknown as CanvasRenderingContext2D & {
    __recorded: { strokes: string[]; fills: string[] };
  };
}

describe('patternRenderer', () => {
  it('draws criss_cross_grid for RIPE with #0F172A pill/border, #FF7F3F accent, and caches 16x16 tiles', () => {
    const mainCtx = createMockCtx();
    const tileCtx = createMockCtx();

    const origCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      if (tagName === 'canvas') {
        return {
          width: 0,
          height: 0,
          getContext: () => tileCtx,
        } as unknown as HTMLCanvasElement;
      }
      return origCreateElement(tagName);
    });

    const canvas = {
      width: 0,
      height: 0,
      clientWidth: 400,
      clientHeight: 600,
      getContext: () => mainCtx,
    } as unknown as HTMLCanvasElement;

    const det: DetectionBox = {
      id: 'd1',
      category: 'tomato',
      label: 'ripe',
      display_label: 'RIPE',
      action_text: 'Pick Now',
      nhb_stage_hint: null,
      pattern_type: 'criss_cross_grid',
      confidence: 0.92,
      is_uncertain: false,
      bbox_norm: [0.2, 0.2, 0.6, 0.6],
    };

    drawDetectionsOverlay(canvas, [det], 400, 600);
    drawDetectionsOverlay(canvas, [det], 400, 600);

    expect(mainCtx.createPattern).toHaveBeenCalledTimes(1);
    expect(mainCtx.font).toContain('14px');
    expect(mainCtx.fillText).toHaveBeenCalledWith('RIPE', expect.any(Number), expect.any(Number));
    expect(mainCtx.__recorded.strokes).toContain('#0F172A');
    expect(mainCtx.__recorded.strokes).toContain('#FF7F3F');
    expect(mainCtx.__recorded.fills).toContain('#0F172A');

    // Highlight filter hides pill label for non-matching detections
    vi.mocked(mainCtx.fillText).mockClear();
    drawDetectionsOverlay(canvas, [det], 400, 600, 'contain', 'unripe');
    expect(mainCtx.fillText).not.toHaveBeenCalled();
  });
});
