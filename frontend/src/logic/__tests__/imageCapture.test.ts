import { describe, expect, it } from 'vitest';
import { computeDownscaledDimensions } from '../imageCapture';

describe('imageCapture', () => {
  it('downscales landscape and portrait dimensions proportionally without upscaling', () => {
    expect(computeDownscaledDimensions(1280, 720, 640)).toEqual({ width: 640, height: 360 });
    expect(computeDownscaledDimensions(720, 1280, 640)).toEqual({ width: 360, height: 640 });
    expect(computeDownscaledDimensions(480, 320, 640)).toEqual({ width: 480, height: 320 });
    expect(computeDownscaledDimensions(0, 320, 640)).toEqual({ width: 0, height: 0 });
  });
});
