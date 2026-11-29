export interface CapturedFrameData {
  blob: Blob;
  previewUrl: string;
  width: number;
  height: number;
}

export function computeDownscaledDimensions(
  srcW: number,
  srcH: number,
  maxEdge = 960
): { width: number; height: number } {
  if (srcW <= 0 || srcH <= 0) return { width: 0, height: 0 };
  const longest = Math.max(srcW, srcH);
  if (longest <= maxEdge) {
    return { width: srcW, height: srcH };
  }
  const scale = maxEdge / longest;
  return {
    width: Math.round(srcW * scale),
    height: Math.round(srcH * scale),
  };
}

/**
 * Downscales high-megapixel mobile camera uploads before /api/detect
 * so rural mobile networks finish inside the timeout cleanly.
 */
export async function downscaleImageFileToJpeg(
  file: File,
  maxEdge = 960
): Promise<{ blob: Blob; width: number; height: number }> {
  const probeCanvas = document.createElement('canvas');
  const probeCtx = probeCanvas.getContext('2d');
  if (!probeCtx) {
    return { blob: file, width: 1024, height: 1024 };
  }

  try {
    let source: CanvasImageSource;
    let srcW: number;
    let srcH: number;
    let cleanupBitmap: (() => void) | null = null;

    if (typeof createImageBitmap === 'function') {
      const bitmap = await createImageBitmap(file);
      source = bitmap;
      srcW = bitmap.width;
      srcH = bitmap.height;
      cleanupBitmap = () => bitmap.close();
    } else {
      const url = URL.createObjectURL(file);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('Image decode failed'));
          el.src = url;
        });
        source = img;
        srcW = img.naturalWidth;
        srcH = img.naturalHeight;
      } finally {
        URL.revokeObjectURL(url);
      }
    }

    const { width, height } = computeDownscaledDimensions(srcW, srcH, maxEdge);
    if (width <= 0 || height <= 0) {
      cleanupBitmap?.();
      return { blob: file, width: 1024, height: 1024 };
    }

    probeCanvas.width = width;
    probeCanvas.height = height;
    probeCtx.drawImage(source, 0, 0, width, height);
    cleanupBitmap?.();

    const resizedBlob = await new Promise<Blob | null>((resolve) => {
      probeCanvas.toBlob((b) => resolve(b), 'image/jpeg', 0.82);
    });
    return {
      blob: resizedBlob ?? file,
      width: srcW,
      height: srcH,
    };
  } catch {
    return { blob: file, width: 1024, height: 1024 };
  }
}

/**
 * Captures the current `<video>` frame onto an offscreen canvas, downscales it
 * to `maxEdge` for fast upload, and returns both a JPEG Blob and preview URL.
 */
export async function captureVideoFrameToJpeg(
  video: HTMLVideoElement,
  maxEdge = 960
): Promise<CapturedFrameData | null> {
  const srcW = video.videoWidth;
  const srcH = video.videoHeight;
  if (srcW <= 0 || srcH <= 0) return null;

  const { width, height } = computeDownscaledDimensions(srcW, srcH, maxEdge);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(video, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.85);
  });
  if (!blob) return null;

  return {
    blob,
    previewUrl: URL.createObjectURL(blob),
    width,
    height,
  };
}
