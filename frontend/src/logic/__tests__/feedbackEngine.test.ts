import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cancelSpeech,
  isVibrationSupported,
  resetFeedbackCooldownsForTests,
  speakCue,
  triggerHaptic,
  unlockAudioOnGesture,
} from '../feedbackEngine';

describe('feedbackEngine', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetFeedbackCooldownsForTests();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('triggers exact vibration pulses and enforces 2000ms cooldown', () => {
    const vibrateMock = vi.fn(() => true);
    Object.defineProperty(navigator, 'vibrate', {
      configurable: true,
      value: vibrateMock,
    });

    expect(isVibrationSupported()).toBe(true);
    expect(triggerHaptic('ripe', true)).toBe(true);
    expect(vibrateMock).toHaveBeenCalledWith([80, 60, 80, 60, 80]);

    // Within 2000ms cooldown -> blocked
    expect(triggerHaptic('unripe', true)).toBe(false);

    vi.advanceTimersByTime(2001);
    expect(triggerHaptic('leaf_alert' as never, true)).toBe(false); // unknown/silent
    expect(triggerHaptic('spot_or_blight_leaf', true)).toBe(true);
    expect(vibrateMock).toHaveBeenLastCalledWith([250, 100, 250]);

    // Healthy leaf & uncertain stay silent
    vi.advanceTimersByTime(2001);
    expect(triggerHaptic('healthy_leaf', true)).toBe(false);
    expect(triggerHaptic('uncertain', true)).toBe(false);
  });

  it('speaks with explicit utterance.lang and enforces 3000ms cooldown unless bypassed', () => {
    const speakMock = vi.fn();
    const cancelMock = vi.fn();
    const fakeSpeech = {
      speak: speakMock,
      cancel: cancelMock,
      getVoices: () => [{ lang: 'hi-IN', localService: true } as SpeechSynthesisVoice],
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: fakeSpeech,
    });
    (globalThis as unknown as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance =
      class MockUtterance {
        text: string;
        lang = '';
        voice: SpeechSynthesisVoice | null = null;
        rate = 1;
        constructor(text: string) {
          this.text = text;
        }
      };

    unlockAudioOnGesture();
    speakCue('पका हुआ टमाटर', 'hi-IN', 'ripe', true);
    expect(speakMock).toHaveBeenCalled();

    const callsAfterFirst = speakMock.mock.calls.length;
    // Blocked within 3000ms cooldown
    speakCue('कच्चा टमाटर', 'hi-IN', 'unripe', true);
    expect(speakMock).toHaveBeenCalledTimes(callsAfterFirst);

    // Bypassed cooldown (Tap-to-Feel card / Freeze inspect) succeeds immediately
    speakCue('कच्चा टमाटर', 'hi-IN', 'unripe', true, true);
    expect(speakMock).toHaveBeenCalledTimes(callsAfterFirst + 1);
    const lastUtterance = speakMock.mock.calls[speakMock.mock.calls.length - 1][0];
    expect(lastUtterance.lang).toBe('hi-IN');
  });

  it('falls back cleanly when audio.play rejects, stops overlapping clips, and cancels active speech via cancelSpeech', () => {
    const cancelMock = vi.fn();
    const playMock = vi.fn().mockRejectedValue(new Error('Autoplay blocked'));
    const pauseMock = vi.fn();
    const AudioMock = vi.fn(function (this: { play: typeof playMock; pause: typeof pauseMock }) {
      this.play = playMock;
      this.pause = pauseMock;
    });
    (globalThis as unknown as { Audio: unknown }).Audio = AudioMock;
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        speak: vi.fn(),
        cancel: cancelMock,
        getVoices: () => [{ lang: 'en-US', localService: true } as SpeechSynthesisVoice],
      },
    });

    speakCue('ପାଚିଲା ଟମାଟୋ', 'or-IN', 'ripe', true, true);
    expect(AudioMock).toHaveBeenCalledWith('/audio/or/ripe.wav');
    expect(playMock).toHaveBeenCalledTimes(1);

    speakCue('କଞ୍ଚା ଟମାଟୋ', 'or-IN', 'unripe', true, true);
    expect(pauseMock).toHaveBeenCalledTimes(1);

    cancelSpeech();
    expect(cancelMock).toHaveBeenCalledTimes(1);
    expect(pauseMock).toHaveBeenCalledTimes(2);
  });
});
