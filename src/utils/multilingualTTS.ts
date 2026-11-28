import { API_ENDPOINTS, getApiEndpoint } from './apiConfig';
import { SUPPORTED_LANGUAGES } from '../i18n/languages';
import { toIso639LangCode, translateStringsViaClientFallback } from './domTranslator';

/**
 * Maps AccessWay language codes (e.g. 'od', 'hi', 'es', 'ja') to standard BCP-47 speech locale tags.
 */
const BCP47_MAP: Record<string, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  od: 'or-IN',
  or: 'or-IN',
  bn: 'bn-IN',
  te: 'te-IN',
  ta: 'ta-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
  mr: 'mr-IN',
  gu: 'gu-IN',
  pa: 'pa-IN',
  ur: 'ur-PK',
  as: 'as-IN',
  ne: 'ne-NP',
  sa: 'sa-IN',
  si: 'si-LK',
  ar: 'ar-SA',
  he: 'he-IL',
  fa: 'fa-IR',
  tr: 'tr-TR',
  fr: 'fr-FR',
  de: 'de-DE',
  es: 'es-ES',
  pt: 'pt-PT',
  it: 'it-IT',
  nl: 'nl-NL',
  el: 'el-GR',
  ru: 'ru-RU',
  uk: 'uk-UA',
  pl: 'pl-PL',
  cs: 'cs-CZ',
  sk: 'sk-SK',
  hu: 'hu-HU',
  ro: 'ro-RO',
  bg: 'bg-BG',
  sr: 'sr-RS',
  hr: 'hr-HR',
  sl: 'sl-SI',
  bs: 'bs-BA',
  sq: 'sq-AL',
  sv: 'sv-SE',
  no: 'nb-NO',
  da: 'da-DK',
  fi: 'fi-FI',
  is: 'is-IS',
  et: 'et-EE',
  lv: 'lv-LV',
  lt: 'lt-LT',
  ga: 'ga-IE',
  cy: 'cy-GB',
  'zh-CN': 'zh-CN',
  'zh-TW': 'zh-TW',
  ja: 'ja-JP',
  ko: 'ko-KR',
  vi: 'vi-VN',
  th: 'th-TH',
  id: 'id-ID',
  ms: 'ms-MY',
  fil: 'fil-PH',
  my: 'my-MM',
  km: 'km-KH',
  lo: 'lo-LA',
  mn: 'mn-MN',
  sw: 'sw-KE',
  am: 'am-ET',
  so: 'so-SO',
  zu: 'zu-ZA',
  xh: 'xh-ZA',
  af: 'af-ZA',
};

export function toBcp47Locale(langCode: string): string {
  if (!langCode) return 'en-IN';
  return BCP47_MAP[langCode] || langCode;
}

export function getLanguageDisplayName(langCode: string): string {
  const found = SUPPORTED_LANGUAGES.find((l) => l.code === langCode);
  return found ? found.name : 'English';
}

// Cached browser SpeechSynthesis voices (populated asynchronously via voiceschanged)
let cachedBrowserVoices: SpeechSynthesisVoice[] = [];

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  const refreshVoices = () => {
    try {
      const list = window.speechSynthesis.getVoices();
      if (list && list.length > 0) {
        cachedBrowserVoices = list;
      }
    } catch {
      // ignore
    }
  };
  refreshVoices();
  try {
    window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
  } catch {
    // Fallback for older browsers without addEventListener on speechSynthesis
  }
}

/**
 * Loads browser SpeechSynthesis voices reliably (waits briefly for async voiceschanged if empty).
 */
export async function loadBrowserVoices(timeoutMs = 600): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];

  const immediate = window.speechSynthesis.getVoices();
  if (immediate && immediate.length > 0) {
    cachedBrowserVoices = immediate;
    return immediate;
  }
  if (cachedBrowserVoices.length > 0) {
    return cachedBrowserVoices;
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      try {
        window.speechSynthesis.removeEventListener('voiceschanged', onVoicesChanged);
      } catch {
        // ignore
      }
      const list = window.speechSynthesis.getVoices();
      if (list && list.length > 0) cachedBrowserVoices = list;
      resolve(cachedBrowserVoices);
    };

    const onVoicesChanged = () => finish();
    try {
      window.speechSynthesis.addEventListener('voiceschanged', onVoicesChanged);
    } catch {
      // ignore
    }
    setTimeout(finish, timeoutMs);
  });
}

/**
 * Selects the highest-quality SpeechSynthesisVoice matching `langCode` (never falling back to an unrelated English voice).
 */
export function selectBestBrowserVoice(
  voices: SpeechSynthesisVoice[],
  langCode: string,
  preferredVoiceURI?: string
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;

  const bcp47 = toBcp47Locale(langCode).toLowerCase();
  const basePrefix = bcp47.split('-')[0];
  const langMeta = SUPPORTED_LANGUAGES.find((l) => l.code === langCode);
  const nameTokens = [
    langMeta?.name?.toLowerCase(),
    langMeta?.nativeName?.toLowerCase(),
    langCode === 'od' ? 'oriya' : undefined,
    langCode === 'od' ? 'odia' : undefined,
    langCode === 'fil' ? 'tagalog' : undefined,
  ].filter(Boolean) as string[];

  const matchesLanguage = (voice: SpeechSynthesisVoice): boolean => {
    const vLang = (voice.lang || '').replace('_', '-').toLowerCase();
    const vName = (voice.name || '').toLowerCase();
    if (vLang === bcp47 || vLang.startsWith(`${basePrefix}-`) || vLang === basePrefix) {
      return true;
    }
    return nameTokens.some((tok) => tok.length >= 3 && vName.includes(tok));
  };

  if (preferredVoiceURI) {
    const exactPref = voices.find((v) => v.voiceURI === preferredVoiceURI);
    if (exactPref && matchesLanguage(exactPref)) {
      return exactPref;
    }
  }

  const candidates = voices.filter(matchesLanguage);
  if (candidates.length === 0) return null;

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const vLang = (v.lang || '').replace('_', '-').toLowerCase();
    const vName = (v.name || '').toLowerCase();
    let score = 0;
    if (vLang === bcp47) score += 50;
    else if (vLang.startsWith(`${basePrefix}-`) || vLang === basePrefix) score += 30;
    if (vName.includes('google') || vName.includes('natural') || vName.includes('neural') || vName.includes('online')) {
      score += 20;
    }
    if (vName.includes('microsoft')) score += 10;
    if (!v.localService) score += 5;
    return score;
  };

  return candidates.sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] || null;
}

/**
 * Returns all browser SpeechSynthesis voices matching `langCode`.
 */
export function getBrowserVoicesForLanguage(langCode: string): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  const list = voices.length > 0 ? voices : cachedBrowserVoices;
  const bcp47 = toBcp47Locale(langCode).toLowerCase();
  const basePrefix = bcp47.split('-')[0];
  return list.filter((v) => {
    const vLang = (v.lang || '').replace('_', '-').toLowerCase();
    return vLang === bcp47 || vLang.startsWith(`${basePrefix}-`) || vLang === basePrefix;
  });
}

export interface SpeakOptions {
  languageCode?: string;
  languageName?: string;
  rate?: number;
  pitch?: number;
  volume?: number;
  voiceURI?: string;
  voiceName?: string;
  translateFirst?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (err?: string) => void;
}

interface CachedAudioEntry {
  bytes: Uint8Array;
  mimeType: string;
  spokenText: string;
}

// Shared unlocked Web Audio Context + singleton HTMLAudioElement
// Prevents browser Autoplay Policy (NotAllowedError) from blocking playback after async fetch() or setTimeout()!
let sharedAudioCtx: AudioContext | null = null;
let activeBufferSource: AudioBufferSourceNode | null = null;
let sharedAudioEl: HTMLAudioElement | null = null;
let activeBlobUrl: string | null = null;
let activeAbortController: AbortController | null = null;
let playbackGeneration = 0;
let gestureListenersAttached = false;

const clientAudioCache = new Map<string, CachedAudioEntry>();
const MAX_CLIENT_AUDIO_CACHE = 60;

/**
 * Unlocks Web Audio API & singleton <audio> synchronously during any user interaction
 * so delayed neural TTS responses (after fetch/setTimeout) ALWAYS play without autoplay blocking.
 */
export function unlockAudioPlayback(): void {
  if (typeof window === 'undefined') return;

  try {
    const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioCtxClass) {
      if (!sharedAudioCtx) {
        sharedAudioCtx = new AudioCtxClass();
      }
      if (sharedAudioCtx.state === 'suspended') {
        sharedAudioCtx.resume().catch(() => {});
      }
    }
  } catch {
    // ignore
  }

  try {
    if (!sharedAudioEl) {
      sharedAudioEl = new Audio();
      sharedAudioEl.preload = 'auto';
      try {
        (sharedAudioEl as any).referrerPolicy = 'no-referrer';
      } catch {
        // ignore
      }
    }
  } catch {
    // ignore
  }
}

// Attach passive global unlock listeners once so ANY click/tap/keypress unlocks the AudioContext
if (typeof window !== 'undefined' && !gestureListenersAttached) {
  gestureListenersAttached = true;
  const onGesture = () => unlockAudioPlayback();
  window.addEventListener('pointerdown', onGesture, { passive: true });
  window.addEventListener('keydown', onGesture, { passive: true });
  window.addEventListener('touchstart', onGesture, { passive: true });
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binaryStr = atob(base64);
  const len = binaryStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  return bytes;
}

function splitIntoSpeechChunks(text: string, maxLen = 170): string[] {
  const chunks: string[] = [];
  let remaining = text.trim();
  while (remaining.length > maxLen) {
    let idx = remaining.lastIndexOf('. ', maxLen);
    if (idx < 35) idx = remaining.lastIndexOf('। ', maxLen);
    if (idx < 35) idx = remaining.lastIndexOf(', ', maxLen);
    if (idx < 35) idx = remaining.lastIndexOf(' ', maxLen);
    if (idx < 20) idx = maxLen;
    chunks.push(remaining.slice(0, idx + 1).trim());
    remaining = remaining.slice(idx + 1).trim();
  }
  if (remaining) chunks.push(remaining);
  return chunks;
}

function safeReadStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * Stops all active Web Audio buffer, <audio>, pending fetch, and browser speechSynthesis playback immediately.
 */
export function stopAllMultilingualSpeech(): void {
  playbackGeneration += 1;

  if (activeAbortController) {
    try {
      activeAbortController.abort();
    } catch {
      // ignore
    }
    activeAbortController = null;
  }

  if (activeBufferSource) {
    try {
      activeBufferSource.onended = null;
      activeBufferSource.stop();
      activeBufferSource.disconnect();
    } catch {
      // ignore
    }
    activeBufferSource = null;
  }

  if (sharedAudioEl) {
    try {
      sharedAudioEl.onended = null;
      sharedAudioEl.onerror = null;
      sharedAudioEl.onplay = null;
      sharedAudioEl.pause();
      sharedAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
  }

  if (activeBlobUrl) {
    try {
      URL.revokeObjectURL(activeBlobUrl);
    } catch {
      // ignore
    }
    activeBlobUrl = null;
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

/**
 * Fallback to browser Web Speech API strictly matched to the requested BCP-47 language,
 * asynchronously loading voices via voiceschanged so the matching voice & locale are always selected.
 */
async function speakWithBrowserFallback(
  text: string,
  langCode: string,
  options: SpeakOptions,
  gen: number
): Promise<void> {
  if (gen !== playbackGeneration) return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options.onEnd?.();
    return;
  }

  try {
    const voices = await loadBrowserVoices(600);
    if (gen !== playbackGeneration) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const bcp47 = toBcp47Locale(langCode);

    utterance.lang = bcp47;
    utterance.rate = Math.min(2, Math.max(0.5, options.rate ?? 1.0));
    utterance.pitch = Math.min(2, Math.max(0.5, options.pitch ?? 1.0));
    utterance.volume = Math.min(1, Math.max(0, options.volume ?? 1.0));

    const matchedVoice = selectBestBrowserVoice(voices, langCode, options.voiceURI);
    if (matchedVoice) {
      utterance.voice = matchedVoice;
      utterance.lang = matchedVoice.lang || bcp47;
    }

    utterance.onstart = () => {
      if (gen === playbackGeneration) options.onStart?.();
    };
    utterance.onend = () => {
      if (gen === playbackGeneration) options.onEnd?.();
    };
    utterance.onerror = () => {
      if (gen === playbackGeneration) options.onEnd?.();
    };

    window.speechSynthesis.speak(utterance);
  } catch {
    options.onEnd?.();
  }
}

/**
 * Plays WAV or MP3 binary bytes through the unlocked Web Audio API AudioContext first
 * (immune to post-fetch Autoplay Policy blocking!), falling back to the singleton <audio> element.
 */
async function playBinaryAudio(
  bytes: Uint8Array,
  mimeType: string,
  fallbackText: string,
  langCode: string,
  options: SpeakOptions,
  gen: number
): Promise<void> {
  if (gen !== playbackGeneration) return;

  // 1. Primary: Web Audio API (plays reliably even after multi-second fetch() or setTimeout())
  try {
    unlockAudioPlayback();
    if (sharedAudioCtx) {
      if (sharedAudioCtx.state === 'suspended') {
        await sharedAudioCtx.resume().catch(() => {});
      }
      if (gen !== playbackGeneration) return;

      // Clone ArrayBuffer because decodeAudioData detaches its input buffer
      const bufferCopy = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
      const decoded = await sharedAudioCtx.decodeAudioData(bufferCopy);
      if (gen !== playbackGeneration) return;

      const source = sharedAudioCtx.createBufferSource();
      const gainNode = sharedAudioCtx.createGain();
      source.buffer = decoded;
      source.playbackRate.value = Math.min(1.6, Math.max(0.7, options.rate ?? 1.0));
      gainNode.gain.value = Math.min(1, Math.max(0, options.volume ?? 1.0));

      source.connect(gainNode);
      gainNode.connect(sharedAudioCtx.destination);

      source.onended = () => {
        if (activeBufferSource === source) {
          activeBufferSource = null;
        }
        if (gen === playbackGeneration) {
          options.onEnd?.();
        }
      };

      activeBufferSource = source;
      options.onStart?.();
      source.start(0);
      return;
    }
  } catch (webAudioErr) {
    console.warn('[MultilingualTTS] Web Audio decode/play fallback to <audio>:', webAudioErr);
  }

  if (gen !== playbackGeneration) return;

  // 2. Secondary: Singleton pre-unlocked <audio> element with Blob URL
  try {
    unlockAudioPlayback();
    const audio = sharedAudioEl || new Audio();
    sharedAudioEl = audio;

    if (activeBlobUrl) {
      URL.revokeObjectURL(activeBlobUrl);
      activeBlobUrl = null;
    }
    const blob = new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
      type: mimeType || 'audio/wav',
    });
    const url = URL.createObjectURL(blob);
    activeBlobUrl = url;

    audio.src = url;
    audio.playbackRate = Math.min(1.6, Math.max(0.7, options.rate ?? 1.0));
    audio.volume = Math.min(1, Math.max(0, options.volume ?? 1.0));

    audio.onplay = () => {
      if (gen === playbackGeneration) options.onStart?.();
    };
    audio.onended = () => {
      if (gen === playbackGeneration) options.onEnd?.();
    };
    audio.onerror = () => {
      if (gen === playbackGeneration) {
        playDirectGoogleTtsAudio(fallbackText, langCode, options, gen);
      }
    };

    options.onStart?.();
    await audio.play();
    return;
  } catch {
    if (gen === playbackGeneration) {
      playDirectGoogleTtsAudio(fallbackText, langCode, options, gen);
    }
  }
}

/**
 * Direct client-side native MP3 audio playback via singleton <audio> element (no CORS needed for <audio>!),
 * used automatically on static deployments (like Netlify) where /api/tts does not exist.
 */
function playDirectGoogleTtsAudio(
  translatedText: string,
  langCode: string,
  options: SpeakOptions,
  gen: number
): void {
  if (gen !== playbackGeneration) return;

  const isoLang = toIso639LangCode(langCode);
  const chunks = splitIntoSpeechChunks(translatedText, 170).slice(0, 4);
  if (chunks.length === 0) {
    options.onEnd?.();
    return;
  }

  let chunkIdx = 0;

  const playNextChunk = () => {
    if (gen !== playbackGeneration) return;
    if (chunkIdx >= chunks.length) {
      options.onEnd?.();
      return;
    }

    const chunk = chunks[chunkIdx++];
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(isoLang)}&q=${encodeURIComponent(chunk)}`;

    unlockAudioPlayback();
    const audio = sharedAudioEl || new Audio();
    sharedAudioEl = audio;
    try {
      (audio as any).referrerPolicy = 'no-referrer';
    } catch {
      // ignore
    }

    audio.src = url;
    audio.playbackRate = Math.min(1.6, Math.max(0.7, options.rate ?? 1.0));
    audio.volume = Math.min(1, Math.max(0, options.volume ?? 1.0));

    audio.onplay = () => {
      if (gen === playbackGeneration) options.onStart?.();
    };
    audio.onended = () => {
      playNextChunk();
    };
    audio.onerror = () => {
      if (gen === playbackGeneration) {
        speakWithBrowserFallback(translatedText, langCode, options, gen);
      }
    };

    audio.play().catch(() => {
      if (gen === playbackGeneration) {
        speakWithBrowserFallback(translatedText, langCode, options, gen);
      }
    });
  };

  playNextChunk();
}

/**
 * Speaks any text in the user's selected language across ALL deployment modes:
 * 1. Backend /api/tts -> Gemini 3.8 Neural TTS WAV (or backend zero-key native MP3) played via unlocked Web Audio API
 * 2. Static deployment fallback -> client-side MyMemory translation + direct native MP3 <audio>
 * 3. Offline fallback -> browser Web Speech API speaking the already-translated text in exact BCP-47 locale
 */
export async function speakInLanguage(rawText: string, options: SpeakOptions = {}): Promise<void> {
  // Synchronously unlock AudioContext inside the triggering user gesture BEFORE any await!
  unlockAudioPlayback();

  const cleanText = rawText
    .replace(/[#*_`~\[\]\(\)>]/g, ' ')
    .replace(/♿|🚻|🅿️|🛗|🛣️|🚆|🏨|🗺️|📍|⚠️|🚨|✨|🙏|🏛️|🗓️|🧭|🤝|📋/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleanText) {
    options.onEnd?.();
    return;
  }

  stopAllMultilingualSpeech();
  const gen = playbackGeneration;

  const langCode =
    options.languageCode ||
    safeReadStorage('accessway_audio_lang') ||
    safeReadStorage('accessway_lang') ||
    'en';
  const langName = options.languageName || getLanguageDisplayName(langCode);
  const voiceName = options.voiceName || 'Kore';
  const translateFirst = options.translateFirst !== false;

  const cacheKey = `${langCode}::${voiceName}::${translateFirst ? '1' : '0'}::${cleanText.slice(0, 850)}`;
  const cachedEntry = clientAudioCache.get(cacheKey);
  if (cachedEntry) {
    await playBinaryAudio(
      cachedEntry.bytes,
      cachedEntry.mimeType,
      cachedEntry.spokenText,
      langCode,
      options,
      gen
    );
    return;
  }

  options.onStart?.();

  const controller = new AbortController();
  activeAbortController = controller;
  const timeoutId = setTimeout(() => controller.abort(), 18000);

  let translatedFallbackText = cleanText;

  try {
    const res = await fetch(getApiEndpoint(API_ENDPOINTS.TTS), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        text: cleanText.slice(0, 850),
        languageCode: langCode,
        languageName: langName,
        translateFirst,
        voiceName,
      }),
    });
    clearTimeout(timeoutId);

    if (gen !== playbackGeneration) return;

    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      if (gen !== playbackGeneration) return;

      if (typeof data?.spokenText === 'string' && data.spokenText.trim()) {
        translatedFallbackText = data.spokenText.trim();
      }

      if (data?.audioBase64) {
        const bytes = base64ToUint8Array(data.audioBase64);
        const mimeType = data.mimeType || 'audio/wav';
        if (clientAudioCache.size >= MAX_CLIENT_AUDIO_CACHE) {
          const firstKey = clientAudioCache.keys().next().value;
          if (firstKey) clientAudioCache.delete(firstKey);
        }
        clientAudioCache.set(cacheKey, {
          bytes,
          mimeType,
          spokenText: translatedFallbackText,
        });
        await playBinaryAudio(bytes, mimeType, translatedFallbackText, langCode, options, gen);
        return;
      }

      // Server returned translated spokenText without binary audio -> play direct native MP3 or browser voice
      playDirectGoogleTtsAudio(translatedFallbackText, langCode, options, gen);
      return;
    }
  } catch {
    clearTimeout(timeoutId);
    if (gen !== playbackGeneration) return;
  } finally {
    if (activeAbortController === controller) {
      activeAbortController = null;
    }
  }

  // Static deployment fallback (e.g., Netlify where /api/tts serves HTML):
  // Translate directly in the browser with respectActivePageLang=false so audio NEVER stays in English!
  if (langCode !== 'en' && translateFirst && translatedFallbackText === cleanText && /[a-zA-Z]{2,}/.test(cleanText)) {
    try {
      const snippet = cleanText.slice(0, 400);
      const mapped = await translateStringsViaClientFallback([snippet], langCode, false);
      if (gen !== playbackGeneration) return;
      const tOut = mapped[snippet];
      if (tOut && tOut.trim()) {
        translatedFallbackText = tOut.trim();
      }
    } catch {
      // ignore
    }
  }

  if (gen !== playbackGeneration) return;
  playDirectGoogleTtsAudio(translatedFallbackText, langCode, options, gen);
}
