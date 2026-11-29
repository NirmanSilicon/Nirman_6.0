import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  acquireCameraOnGesture,
  releaseCameraStream,
  resetCameraSessionForTests,
  useCameraStream,
} from '../useCameraStream';

describe('useCameraStream', () => {
  const originalMediaDevices = navigator.mediaDevices;
  const originalSecureContext = window.isSecureContext;

  beforeEach(() => {
    resetCameraSessionForTests();
    Object.defineProperty(window, 'isSecureContext', {
      configurable: true,
      value: true,
    });
  });

  afterEach(() => {
    resetCameraSessionForTests();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: originalMediaDevices,
    });
    Object.defineProperty(window, 'isSecureContext', {
      configurable: true,
      value: originalSecureContext,
    });
    vi.restoreAllMocks();
  });

  it('requests rear environment camera, retries when retryKey increments, and cleans up tracks', async () => {
    const stopTrack = vi.fn();
    const fakeStream = {
      getTracks: () => [{ stop: stopTrack, readyState: 'live' }],
    } as unknown as MediaStream;

    const getUserMedia = vi
      .fn()
      .mockRejectedValueOnce(new Error('Busy'))
      .mockResolvedValueOnce(fakeStream);
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    });

    const play = vi.fn().mockResolvedValue(undefined);
    const setAttribute = vi.fn();
    const videoEl = {
      srcObject: null,
      muted: false,
      defaultMuted: false,
      playsInline: false,
      setAttribute,
      play,
    } as unknown as HTMLVideoElement;
    const videoRef = { current: videoEl };

    const { result, rerender, unmount } = renderHook(
      ({ retryKey }) => useCameraStream(videoRef, true, retryKey),
      { initialProps: { retryKey: 0 } }
    );

    await waitFor(() => {
      expect(result.current.errorCode).toBe('failed');
    });

    rerender({ retryKey: 1 });

    await waitFor(() => {
      expect(result.current.ready).toBe(true);
    });

    expect(getUserMedia).toHaveBeenCalledTimes(2);
    expect(getUserMedia).toHaveBeenLastCalledWith({
      audio: false,
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
    });
    expect(videoEl.muted).toBe(true);
    expect(videoEl.playsInline).toBe(true);
    expect(videoEl.srcObject).toBe(fakeStream);
    expect(play).toHaveBeenCalledTimes(1);
    expect(result.current.errorCode).toBeNull();

    unmount();
    releaseCameraStream();
    expect(stopTrack).toHaveBeenCalledTimes(1);
    expect(videoEl.srcObject).toBeNull();
  });

  it('returns insecure_context when opened on non-HTTPS LAN IP (isSecureContext === false)', async () => {
    Object.defineProperty(window, 'isSecureContext', {
      configurable: true,
      value: false,
    });

    const videoRef = { current: null };
    const { result } = renderHook(() => useCameraStream(videoRef, true, 0));

    await waitFor(() => {
      expect(result.current.errorCode).toBe('insecure_context');
    });
  });

  it('deduplicates concurrent gesture + StrictMode getUserMedia calls', async () => {
    const stopTrack = vi.fn();
    const fakeStream = {
      getTracks: () => [{ stop: stopTrack, readyState: 'live' }],
    } as unknown as MediaStream;

    const getUserMedia = vi.fn().mockResolvedValue(fakeStream);
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    });

    void acquireCameraOnGesture();

    const videoEl = {
      srcObject: null,
      muted: false,
      defaultMuted: false,
      playsInline: false,
      setAttribute: vi.fn(),
      play: vi.fn().mockResolvedValue(undefined),
    } as unknown as HTMLVideoElement;
    const videoRef = { current: videoEl };

    const { result } = renderHook(() => useCameraStream(videoRef, true, 0));
    await waitFor(() => {
      expect(result.current.ready).toBe(true);
    });

    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(videoEl.srcObject).toBe(fakeStream);
  });

  it('falls back to generic { video: true } on OverconstrainedError and isolates play() errors', async () => {
    const fakeStream = {
      getTracks: () => [{ stop: vi.fn(), readyState: 'live' }],
    } as unknown as MediaStream;

    const getUserMedia = vi
      .fn()
      .mockRejectedValueOnce(new DOMException('Bad constraints', 'OverconstrainedError'))
      .mockResolvedValueOnce(fakeStream);
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    });

    const videoEl = {
      srcObject: null,
      muted: false,
      defaultMuted: false,
      playsInline: false,
      setAttribute: vi.fn(),
      play: vi.fn().mockRejectedValue(new DOMException('Play blocked', 'NotAllowedError')),
    } as unknown as HTMLVideoElement;
    const videoRef = { current: videoEl };

    const { result } = renderHook(() => useCameraStream(videoRef, true, 0));
    await waitFor(() => {
      expect(result.current.ready).toBe(true);
    });

    expect(getUserMedia).toHaveBeenCalledTimes(2);
    expect(getUserMedia).toHaveBeenLastCalledWith({
      audio: false,
      video: { facingMode: 'environment' },
    });
    // play() rejection must NOT misclassify camera permission as denied!
    expect(result.current.errorCode).toBeNull();
  });

  it('returns typed errorCode "denied" on NotAllowedError from getUserMedia', async () => {
    const getUserMedia = vi
      .fn()
      .mockRejectedValue(new DOMException('Permission denied', 'NotAllowedError'));
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    });

    const videoRef = { current: null };
    const { result } = renderHook(() => useCameraStream(videoRef, true, 0));

    await waitFor(() => {
      expect(result.current.errorCode).toBe('denied');
    });
    expect(result.current.ready).toBe(false);
  });

  it('returns typed errorCode "unavailable" when mediaDevices is missing in secure context', async () => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: undefined,
    });

    const videoRef = { current: null };
    const { result } = renderHook(() => useCameraStream(videoRef, true, 0));

    await waitFor(() => {
      expect(result.current.errorCode).toBe('unavailable');
    });
  });

  it('stops late-resolving MediaStream if releaseCameraStream runs while prompt is pending', async () => {
    const stopLateTrack = vi.fn();
    let resolveStream!: (stream: MediaStream) => void;
    const pendingPromise = new Promise<MediaStream>((resolve) => {
      resolveStream = resolve;
    });

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn(() => pendingPromise) },
    });

    acquireCameraOnGesture();
    releaseCameraStream();

    resolveStream({
      getTracks: () => [{ stop: stopLateTrack, readyState: 'live' }],
    } as unknown as MediaStream);

    await waitFor(() => {
      expect(stopLateTrack).toHaveBeenCalledTimes(1);
    });
  });
});
