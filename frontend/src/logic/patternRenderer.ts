import { HUD_STYLES, SURFACE_DARK_HEX } from '../constants/designTokens';
import type { DetectionBox, DetectionLabel, PatternType } from '../types/detection';
import { mapNormBoxToContainScreen, mapNormBoxToCoverScreen } from './coordinateMapper';

const contextPatternCache = new WeakMap<
  CanvasRenderingContext2D,
  Map<PatternType, CanvasPattern | null>
>();

interface PillRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function rectsOverlap(a: PillRect, b: PillRect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function getPattern(ctx: CanvasRenderingContext2D, type: PatternType): CanvasPattern | null {
  let ctxMap = contextPatternCache.get(ctx);
  if (!ctxMap) {
    ctxMap = new Map<PatternType, CanvasPattern | null>();
    contextPatternCache.set(ctx, ctxMap);
  }
  if (ctxMap.has(type)) return ctxMap.get(type) ?? null;

  const tile = document.createElement('canvas');
  tile.width = 16;
  tile.height = 16;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  const color = HUD_STYLES[type].stroke;
  tctx.strokeStyle = color;
  tctx.fillStyle = color;

  if (type === 'criss_cross_grid') {
    tctx.lineWidth = 2;
    tctx.beginPath();
    tctx.moveTo(0, 0);
    tctx.lineTo(16, 16);
    tctx.moveTo(16, 0);
    tctx.lineTo(0, 16);
    tctx.moveTo(8, 0);
    tctx.lineTo(16, 8);
    tctx.moveTo(0, 8);
    tctx.lineTo(8, 16);
    tctx.moveTo(8, 0);
    tctx.lineTo(0, 8);
    tctx.moveTo(16, 8);
    tctx.lineTo(8, 16);
    tctx.stroke();
  } else if (type === 'slanting_lines') {
    tctx.lineWidth = 2.4;
    tctx.beginPath();
    tctx.moveTo(-4, 12);
    tctx.lineTo(12, -4);
    tctx.moveTo(0, 16);
    tctx.lineTo(16, 0);
    tctx.moveTo(4, 20);
    tctx.lineTo(20, 4);
    tctx.stroke();
  } else if (type === 'polka_dots') {
    tctx.beginPath();
    tctx.arc(4, 4, 2.5, 0, Math.PI * 2);
    tctx.arc(12, 12, 2.5, 0, Math.PI * 2);
    tctx.fill();
  } else {
    ctxMap.set(type, null);
    return null;
  }

  const created = ctx.createPattern(tile, 'repeat');
  ctxMap.set(type, created);
  return created;
}

function drawPillMedallion(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  patternType: PatternType,
  accent: string
) {
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  ctx.lineWidth = 1.8;

  const r = size / 2;
  const cx = x + r;
  const cy = y + r;

  if (patternType === 'criss_cross_grid') {
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, size - 4, size - 4, 4);
    ctx.moveTo(x + 4, y + 4);
    ctx.lineTo(x + size - 4, y + size - 4);
    ctx.moveTo(x + size - 4, y + 4);
    ctx.lineTo(x + 4, y + size - 4);
    ctx.moveTo(cx, y + 3);
    ctx.lineTo(x + size - 3, cy);
    ctx.moveTo(x + 3, cy);
    ctx.lineTo(cx, y + size - 3);
    ctx.stroke();
  } else if (patternType === 'slanting_lines') {
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, size - 4, size - 4, 4);
    ctx.moveTo(x + 4, y + 11);
    ctx.lineTo(x + 11, y + 4);
    ctx.moveTo(x + 4, y + size - 4);
    ctx.lineTo(x + size - 4, y + 4);
    ctx.moveTo(x + 9, y + size - 4);
    ctx.lineTo(x + size - 4, y + 9);
    ctx.stroke();
  } else if (patternType === 'polka_dots') {
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, size - 4, size - 4, 4);
    ctx.stroke();
    const dotPositions: [number, number][] = [
      [x + 6.5, y + 6.5],
      [x + 13.5, y + 6.5],
      [cx, cy],
      [x + 6.5, y + 13.5],
      [x + 13.5, y + 13.5],
    ];
    for (const [dx, dy] of dotPositions) {
      ctx.beginPath();
      ctx.arc(dx, dy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (patternType === 'dashed_warning_triangle') {
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    ctx.moveTo(cx, y + 2.5);
    ctx.lineTo(x + size - 2.5, y + size - 3);
    ctx.lineTo(x + 2.5, y + size - 3);
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(cx, y + size - 6, 1.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (patternType === 'solid_healthy_ring') {
    ctx.beginPath();
    ctx.arc(cx, cy, r - 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 3.5, cy);
    ctx.lineTo(cx - 1, cy + 2.5);
    ctx.lineTo(cx + 3.8, cy - 2.5);
    ctx.stroke();
  } else {
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, size - 4, size - 4, 4);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = '700 12px "Atkinson Hyperlegible", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', cx - 3, cy + 0.5);
  }

  ctx.restore();
}

export function drawDetectionsOverlay(
  canvas: HTMLCanvasElement,
  detections: DetectionBox[],
  videoW: number,
  videoH: number,
  fitMode: 'contain' | 'cover' = 'contain',
  highlightLabel: DetectionLabel | null = null
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = window.devicePixelRatio || 1;
  const dispW = canvas.clientWidth;
  const dispH = canvas.clientHeight;
  if (dispW <= 0 || dispH <= 0) return;

  const targetW = Math.round(dispW * dpr);
  const targetH = Math.round(dispH * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, dispW, dispH);

  const placedPills: PillRect[] = [];

  for (const det of detections) {
    const rect =
      fitMode === 'cover'
        ? mapNormBoxToCoverScreen(det.bbox_norm, videoW, videoH, dispW, dispH)
        : mapNormBoxToContainScreen(det.bbox_norm, videoW, videoH, dispW, dispH);
    if (rect.w < 12 || rect.h < 12) continue;

    const dimmed = highlightLabel !== null && det.label !== highlightLabel;
    const style = HUD_STYLES[det.pattern_type];

    // 1. 16x16 cached geometric pattern fill inside box
    const pat = getPattern(ctx, det.pattern_type);
    if (pat) {
      ctx.save();
      ctx.globalAlpha = dimmed ? 0.1 : 0.36;
      ctx.fillStyle = pat;
      ctx.beginPath();
      ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
      ctx.fill();
      ctx.restore();
    }

    // 2. Crisp double-stroke border (#0F172A outer + pattern accent inner)
    ctx.save();
    if (dimmed) ctx.globalAlpha = 0.25;
    if (style.dashed) ctx.setLineDash([8, 6]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = SURFACE_DARK_HEX;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
    ctx.stroke();

    ctx.lineWidth = 2.5;
    ctx.strokeStyle = style.stroke;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
    ctx.stroke();
    ctx.restore();

    if (dimmed) continue;

    // 3. Collision-aware #0F172A Pill Label >= 14px bold + 20x20 pattern medallion
    const labelText = (det.display_label || style.shortTag).toUpperCase();
    ctx.font = '700 14px "Atkinson Hyperlegible", sans-serif';
    const textW = ctx.measureText(labelText).width;
    const medallionSize = 20;
    const pillW = medallionSize + textW + 20;
    const pillH = 26;
    const pillX = Math.max(6, Math.min(rect.x, dispW - pillW - 6));

    const candidatesY = [
      rect.y - pillH - 4,
      rect.y + rect.h + 4,
      rect.y + 4,
    ];
    let pillY = Math.max(6, Math.min(candidatesY[0], dispH - pillH - 6));
    for (const cy of candidatesY) {
      if (cy < 6 || cy + pillH > dispH - 6) continue;
      const candidate: PillRect = { x: pillX, y: cy, w: pillW, h: pillH };
      if (!placedPills.some((existing) => rectsOverlap(existing, candidate))) {
        pillY = cy;
        break;
      }
    }
    placedPills.push({ x: pillX, y: pillY, w: pillW, h: pillH });

    ctx.save();
    ctx.fillStyle = SURFACE_DARK_HEX;
    ctx.strokeStyle = style.pillAccent;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 999);
    ctx.fill();
    ctx.stroke();

    drawPillMedallion(
      ctx,
      pillX + 6,
      pillY + (pillH - medallionSize) / 2,
      medallionSize,
      det.pattern_type,
      style.pillAccent
    );

    ctx.fillStyle = '#FFFFFF';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, pillX + medallionSize + 10, pillY + pillH / 2 + 0.5);
    ctx.restore();
  }
}
