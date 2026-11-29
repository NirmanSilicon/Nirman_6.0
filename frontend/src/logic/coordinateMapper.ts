export interface ScreenRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Projects normalized [x1, y1, x2, y2] coordinates onto a container using
 * CSS `object-fit: cover`, subtracting center-cropped overhang offsets.
 */
export function mapNormBoxToCoverScreen(
  bboxNorm: [number, number, number, number],
  videoW: number,
  videoH: number,
  dispW: number,
  dispH: number
): ScreenRect {
  if (videoW <= 0 || videoH <= 0 || dispW <= 0 || dispH <= 0) {
    return { x: 0, y: 0, w: 0, h: 0 };
  }

  const scale = Math.max(dispW / videoW, dispH / videoH);
  const renderedW = videoW * scale;
  const renderedH = videoH * scale;
  const offsetX = (renderedW - dispW) / 2;
  const offsetY = (renderedH - dispH) / 2;

  const x1 = bboxNorm[0] * renderedW - offsetX;
  const y1 = bboxNorm[1] * renderedH - offsetY;
  const x2 = bboxNorm[2] * renderedW - offsetX;
  const y2 = bboxNorm[3] * renderedH - offsetY;

  return {
    x: x1,
    y: y1,
    w: Math.max(0, x2 - x1),
    h: Math.max(0, y2 - y1),
  };
}

/**
 * Projects normalized [x1, y1, x2, y2] coordinates onto a container using
 * CSS `object-fit: contain`, adding letterbox offsets so edge tomatoes in
 * floor-laid batch photos are never cropped.
 */
export function mapNormBoxToContainScreen(
  bboxNorm: [number, number, number, number],
  mediaW: number,
  mediaH: number,
  dispW: number,
  dispH: number
): ScreenRect {
  if (mediaW <= 0 || mediaH <= 0 || dispW <= 0 || dispH <= 0) {
    return { x: 0, y: 0, w: 0, h: 0 };
  }

  const scale = Math.min(dispW / mediaW, dispH / mediaH);
  const renderedW = mediaW * scale;
  const renderedH = mediaH * scale;
  const offsetX = (dispW - renderedW) / 2;
  const offsetY = (dispH - renderedH) / 2;

  const x1 = bboxNorm[0] * renderedW + offsetX;
  const y1 = bboxNorm[1] * renderedH + offsetY;
  const x2 = bboxNorm[2] * renderedW + offsetX;
  const y2 = bboxNorm[3] * renderedH + offsetY;

  return {
    x: x1,
    y: y1,
    w: Math.max(0, x2 - x1),
    h: Math.max(0, y2 - y1),
  };
}
