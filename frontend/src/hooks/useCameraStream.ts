import { useEffect, useState, type RefObject } from 'react';

export type CameraErrorCode = 'insecure_context' | 'unavailable' | 'denied' | 'failed';

const CONSTRAINT_FALLBACKS: MediaStreamConstraints[] = [
  {
    audio: false,
    video: {
      facingMode: { ideal: 'environment' },
      width: { ideal: 1280 },
      height: { ideal: 720 },
    },
  },
  {
    audio: false,
    video: { facingMode: 'environment' },
  },
  {
    audio: false,
    video: true,
  },
];

let activeStream: MediaStream | null = null;
let inFlightPromise: Promise<MediaStream> | null = null;
let deferredReleaseTimer: number | null = null;
let sessionEpoch = 0;

function isStreamLive(stream: MediaStream | null): stream is MediaStream {
  if (!stream) return false;
  return stream.getTracks().some((t) => t.readyState !== 'ended');
}

function stopMediaStream(stream: MediaStream | null) {
  if (!stream) return;
  stream.getTracks().forEach((track) => {
    try {
      track.stop();
    } catch {
      // Ignore already-stopped tracks
    }
  });
}

function clearDeferredRelease() {
  if (deferredReleaseTimer !== null) {
    window.clearTimeout(deferredReleaseTimer);
    deferredReleaseTimer = null;
  }
}

function mapMediaError(err: unknown): CameraErrorCode {
  if (err instanceof DOMException) {
    if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
      return 'denied';
    }
    if (err.name === 'SecurityError') {
      return 'insecure_context';
    }
  }
  return 'failed';
}

async function openWithFallbacks(): Promise<MediaStream> {
  let lastError: unknown = null;
  for (let i = 0; i < CONSTRAINT_FALLBACKS.length; i++) {
    try {
      return await navigator.mediaDevices.getUserMedia(CONSTRAINT_FALLBACKS[i]);
    } catch (err) {
      lastError = err;
      const name = err instanceof DOMException ? err.name : '';
      const shouldRetry =
        name === 'OverconstrainedError' ||
        name === 'NotReadableError' ||
        name === 'AbortError' ||
        name === 'NotFoundError';
      if (!shouldRetry || i === CONSTRAINT_FALLBACKS.length - 1) {
        throw err;
      }
    }
  }
  throw lastError;
}

function acquireSharedStream(): Promise<MediaStream> {
  clearDeferredRelease();

  if (isStreamLive(activeStream)) {
    return Promise.resolve(activeStream);
  }
  activeStream = null;

  if (inFlightPromise) {
    return inFlightPromise;
  }

  const requestEpoch = sessionEpoch;
  const pending = openWithFallbacks()
    .then((stream) => {
      if (requestEpoch !== sessionEpoch) {
        stopMediaStream(stream);
        throw new DOMException('Camera released before activation completed', 'AbortError');
      }
      activeStream = stream;
      return stream;
    })
    .finally(() => {
      if (inFlightPromise === pending) {
        inFlightPromise = null;
      }
    });

  inFlightPromise = pending;
  return pending;
}

/**
 * Triggers getUserMedia synchronously inside a user tap handler (Start Scanning / Retry)
 * so iOS Safari and mobile Chrome grant camera access with active user activation,
 * while deduplicating against React StrictMode remounts.
 */
export function acquireCameraOnGesture(): void {
  if (typeof window !== 'undefined' && window.isSecureContext === false) return;
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return;
  void acquireSharedStream().catch(() => {});
}

/**
 * Immediately stops the active camera hardware stream when pausing or leaving Scanner,
 * invalidating any still-pending permission prompt so late streams never stay lit.
 */
export function releaseCameraStream(): void {
  sessionEpoch += 1;
  inFlightPromise = null;
  clearDeferredRelease();
  stopMediaStream(activeStream);
  activeStream = null;
}

export function resetCameraSessionForTests(): void {
  sessionEpoch += 1;
  clearDeferredRelease();
  stopMediaStream(activeStream);
  activeStream = null;
  inFlightPromise = null;
}

/**
 * Opens the rear camera safely across mobile browsers (Android Chrome & iOS Safari),
 * handling HTTPS secure-context detection, React StrictMode double-mounts, constraint
 * fallbacks, and isolated `<video>.play()` errors.
 */
export function useCameraStream(
  videoRef: RefObject<HTMLVideoElement | null>,
  active: boolean,
  retryKey = 0
) {
  const [errorCode, setErrorCode] = useState<CameraErrorCode | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!active) return;

    clearDeferredRelease();
    let cancelled = false;
    const videoEl = videoRef.current;

    async function attachCamera() {
      if (typeof window !== 'undefined' && window.isSecureContext === false) {
        if (!cancelled) {
          setReady(false);
          setErrorCode('insecure_context');
        }
        return;
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        if (!cancelled) {
          setReady(false);
          setErrorCode('unavailable');
        }
        return;
      }

      try {
        const stream = await acquireSharedStream();
        if (cancelled) return;

        if (videoEl) {
          videoEl.muted = true;
          videoEl.defaultMuted = true;
          videoEl.playsInline = true;
          videoEl.setAttribute?.('playsinline', 'true');
          videoEl.setAttribute?.('muted', 'true');
          videoEl.srcObject = stream;
          try {
            await videoEl.play();
          } catch {
            // Do not falsely classify autoplay play() error as camera permission denied
          }
        }

        if (!cancelled) {
          setReady(true);
          setErrorCode(null);
        }
      } catch (err) {
        if (cancelled) return;
        setReady(false);
        setErrorCode(mapMediaError(err));
      }
    }

    void attachCamera();

    return () => {
      cancelled = true;
      if (videoEl) {
        videoEl.srcObject = null;
      }
      setReady(false);
      setErrorCode(null);

      // Defer track teardown briefly so React StrictMode immediate remounts reuse the live hardware stream
      clearDeferredRelease();
      deferredReleaseTimer = window.setTimeout(() => {
        sessionEpoch += 1;
        inFlightPromise = null;
        stopMediaStream(activeStream);
        activeStream = null;
        deferredReleaseTimer = null;
      }, 150);
    };
  }, [active, videoRef, retryKey]);

  return {
    ready: active ? ready : false,
    errorCode: active ? errorCode : null,
  };
}
