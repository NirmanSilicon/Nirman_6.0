import {
  HAPTIC_COOLDOWN_MS,
  SPEECH_COOLDOWN_MS,
  VIBRATION_PATTERNS,
} from '../constants/designTokens';
import type { AppLanguage, DetectionLabel } from '../types/detection';

let lastSpeechAt = 0;
let lastSpokenText = '';
let lastHapticAt = 0;
let speechUnlocked = false;
let voicesListenerBound = false;
let activeFallbackAudio: HTMLAudioElement | null = null;

function stopFallbackAudio() {
  if (!activeFallbackAudio) return;
  try {
    activeFallbackAudio.pause();
  } catch {
    // Ignore pause failures on stubbed audio
  }
  activeFallbackAudio = null;
}

export function resetFeedbackCooldownsForTests() {
  stopFallbackAudio();
  lastSpeechAt = 0;
  lastSpokenText = '';
  lastHapticAt = 0;
  speechUnlocked = false;
}

export function isVibrationSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

export function cancelSpeech() {
  stopFallbackAudio();
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore errors in restricted speech environments
  }
}

/**
 * Mobile browsers (Android Chrome & iOS Safari) silently drop speechSynthesis.speak()
 * from timers/fetch callbacks until triggered inside a direct user tap event.
 */
export function unlockAudioOnGesture() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    if (!voicesListenerBound && typeof window.speechSynthesis.addEventListener === 'function') {
      voicesListenerBound = true;
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        window.speechSynthesis.getVoices();
      });
    }
    if (!speechUnlocked && typeof SpeechSynthesisUtterance !== 'undefined') {
      const prime = new SpeechSynthesisUtterance('');
      prime.volume = 0;
      window.speechSynthesis.speak(prime);
      speechUnlocked = true;
    }
  } catch {
    // Ignore restricted autoplay environments
  }
}

export function triggerHaptic(
  label: DetectionLabel,
  enabled: boolean,
  bypassCooldown = false
): boolean {
  if (!enabled || !isVibrationSupported()) return false;

  const pattern = VIBRATION_PATTERNS[label];
  if (!pattern) return false;

  const now = Date.now();
  if (!bypassCooldown && now - lastHapticAt < HAPTIC_COOLDOWN_MS) return false;

  lastHapticAt = now;
  try {
    return navigator.vibrate(pattern);
  } catch {
    return false;
  }
}

function getFallbackClipKey(label: DetectionLabel): string {
  if (label === 'spot_or_blight_leaf' || label === 'yellowing_or_viral_leaf') {
    return 'leaf_alert';
  }
  return label;
}

function playFallbackClip(lang: AppLanguage, label: DetectionLabel | null) {
  stopFallbackAudio();
  if (!label || typeof Audio === 'undefined') return;
  const langFolder = lang.split('-')[0];
  const clipKey = getFallbackClipKey(label);
  const url = `/audio/${langFolder}/${clipKey}.wav`;
  try {
    const audio = new Audio(url);
    activeFallbackAudio = audio;
    void Promise.resolve(audio.play()).catch(() => {});
  } catch {
    // Ignore audio playback errors if blocked
  }
}

function findBestVoice(lang: AppLanguage): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  const prefix = lang.split('-')[0].toLowerCase();
  const exact = voices.filter((v) => v.lang.toLowerCase() === lang.toLowerCase());
  const prefixMatches = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  const pool = exact.length > 0 ? exact : prefixMatches;
  if (pool.length === 0) return null;

  return pool.find((v) => v.localService) ?? pool[0];
}

export function speakCue(
  text: string,
  lang: AppLanguage,
  fallbackLabel: DetectionLabel | null,
  enabled: boolean,
  bypassCooldown = false
) {
  if (!enabled || !text.trim()) return;

  const now = Date.now();
  if (!bypassCooldown) {
    if (now - lastSpeechAt < SPEECH_COOLDOWN_MS) return;
    if (text === lastSpokenText && now - lastSpeechAt < SPEECH_COOLDOWN_MS * 2) return;
  }

  lastSpeechAt = now;
  lastSpokenText = text;

  const hasSpeechApi =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  if (!hasSpeechApi) {
    playFallbackClip(lang, fallbackLabel);
    return;
  }

  const matchedVoice = findBestVoice(lang);
  if (!matchedVoice) {
    // Regional voice pack (e.g. hi-IN / or-IN) missing on device -> play bundled offline clip
    playFallbackClip(lang, fallbackLabel);
    return;
  }

  try {
    stopFallbackAudio();
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.voice = matchedVoice;
    utterance.rate = 0.96;
    window.speechSynthesis.speak(utterance);
  } catch {
    playFallbackClip(lang, fallbackLabel);
  }
}
