import { API_ENDPOINTS, getApiEndpoint } from './apiConfig';

/**
 * Full-Website Dynamic DOM Translator
 * Translates every visible UI text node and accessible attribute (placeholder, title, aria-label)
 * across the entire application into the user's selected language.
 *
 * Works reliably in ALL environments:
 * 1. Full-stack Node/Cloud Run with Gemini API (/api/translate)
 * 2. Full-stack Node/Cloud Run without Gemini API (server MyMemory fallback)
 * 3. Static deployments like Netlify where /api/* serves index.html (automatic client MyMemory CORS fallback)
 *
 * Fixes self-cancellation loops by keying cancellation strictly to language changes rather than
 * concurrent DOM mutations, deduplicating in-flight strings, and applying cached results to the live DOM.
 */

const SKIP_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'CODE',
  'PRE',
  'TEXTAREA',
  'INPUT',
  'SVG',
  'PATH',
  'CANVAS',
  'IFRAME',
]);

const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label'] as const;

const originalTextMap = new WeakMap<Text, string>();
const lastAppliedTextMap = new WeakMap<Text, string>();
const originalAttrMap = new WeakMap<Element, Partial<Record<string, string>>>();
const lastAppliedAttrMap = new WeakMap<Element, Partial<Record<string, string>>>();

const trackedTextNodes = new Set<Text>();
const trackedElements = new Set<Element>();

// Per-language client translation memory (persisted to localStorage)
const memoryCache = new Map<string, Map<string, string>>();
// Deduplicate in-flight translation strings per language so MutationObserver never re-fetches them
const inFlightByLang = new Map<string, Set<string>>();

let activeTargetLang = 'en';
let serverApiFailedAt = 0;

export function toIso639LangCode(code: string): string {
  const map: Record<string, string> = {
    od: 'or',
    fil: 'tl',
    no: 'nb',
    'zh-CN': 'zh-CN',
    'zh-TW': 'zh-TW',
  };
  return map[code] || code;
}

function getLangCache(langCode: string): Map<string, string> {
  let map = memoryCache.get(langCode);
  if (!map) {
    map = new Map<string, string>();
    try {
      const saved = localStorage.getItem(`accessway_i18n_v2_${langCode}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          Object.entries(parsed).forEach(([k, v]) => {
            if (typeof v === 'string' && v.trim()) map!.set(k, v);
          });
        }
      }
    } catch {
      // ignore storage read errors in sandboxed iframes
    }
    memoryCache.set(langCode, map);
  }
  return map;
}

function persistLangCache(langCode: string, map: Map<string, string>): void {
  try {
    const entries = Array.from(map.entries()).slice(-1500);
    localStorage.setItem(`accessway_i18n_v2_${langCode}`, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // ignore quota / storage errors
  }
}

function getInFlightSet(langCode: string): Set<string> {
  let set = inFlightByLang.get(langCode);
  if (!set) {
    set = new Set<string>();
    inFlightByLang.set(langCode, set);
  }
  return set;
}

function isSkippableElement(el: Element | null): boolean {
  let curr: Element | null = el;
  while (curr) {
    if (SKIP_TAGS.has(curr.tagName)) return true;
    if (curr.getAttribute('data-no-translate') === 'true') return true;
    if (curr.classList?.contains('notranslate')) return true;
    if ((curr as HTMLElement).isContentEditable) return true;
    curr = curr.parentElement;
  }
  return false;
}

function shouldTranslateText(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length < 2) return false;
  if (/^[\d\s.,:%+\-–—/°()₹$€£¥•·|#!?*•]+$/.test(trimmed)) return false;
  if (/^(https?:\/\/|mailto:|[\w.+-]+@[\w-]+\.[\w.-]+)$/i.test(trimmed)) return false;
  if (/^\d{1,2}:\d{2}(\s?(AM|PM))?$/i.test(trimmed)) return false;
  if (/^\d+(\.\d+)?\s?(km|m|min|mins|hr|hrs|cm|mm|dB|°C|°F|%|x)$/i.test(trimmed)) return false;
  if (!/[a-zA-Z]/.test(trimmed)) return false;
  if (/^(AccessWay|Sugamya|AccessWay\s*[-–—]\s*Sugamya|GPS|SOS|WCAG|PDF|API|RTL|PRM|INR|USD|EUR)$/i.test(trimmed)) {
    return false;
  }
  return true;
}

function preserveEdgeWhitespace(original: string, translated: string): string {
  const leading = original.match(/^\s*/)?.[0] || '';
  const trailing = original.match(/\s*$/)?.[0] || '';
  return `${leading}${translated.trim()}${trailing}`;
}

/**
 * Restores all translated DOM text nodes and attributes cleanly back to original English.
 */
export function restoreOriginalEnglishDOM(): void {
  activeTargetLang = 'en';

  trackedTextNodes.forEach((node) => {
    if (!node.isConnected) {
      trackedTextNodes.delete(node);
      return;
    }
    const orig = originalTextMap.get(node);
    const lastApplied = lastAppliedTextMap.get(node);
    if (orig !== undefined && (node.nodeValue === lastApplied || lastApplied !== undefined)) {
      if (node.nodeValue !== orig) {
        node.nodeValue = orig;
      }
      lastAppliedTextMap.delete(node);
    }
  });

  trackedElements.forEach((el) => {
    if (!el.isConnected) {
      trackedElements.delete(el);
      return;
    }
    const origAttrs = originalAttrMap.get(el);
    if (origAttrs) {
      for (const attr of TRANSLATABLE_ATTRS) {
        const origVal = origAttrs[attr];
        if (origVal !== undefined && el.getAttribute(attr) !== origVal) {
          el.setAttribute(attr, origVal);
        }
      }
      lastAppliedAttrMap.delete(el);
    }
  });
}

/**
 * Direct browser fallback via MyMemory public CORS API (works on static hosts like Netlify with zero backend!).
 */
async function translateSingleClientMyMemory(text: string, isoLang: string): Promise<string> {
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 480))}&langpair=en|${encodeURIComponent(isoLang)}`;
    const res = await fetch(url);
    if (!res.ok) return text;
    const data = await res.json();
    const out = data?.responseData?.translatedText;
    if (
      typeof out === 'string' &&
      out.trim() &&
      !out.toUpperCase().includes('MYMEMORY WARNING') &&
      !out.toUpperCase().includes('PLEASE SELECT TWO DISTINCT LANGUAGES')
    ) {
      return out.trim();
    }
  } catch {
    // ignore network error
  }
  return text;
}

export async function translateStringsViaClientFallback(
  strings: string[],
  targetLangCode: string,
  respectActivePageLang: boolean = true
): Promise<Record<string, string>> {
  const isoLang = toIso639LangCode(targetLangCode);
  const result: Record<string, string> = {};
  const SEP = ' ||| ';

  const batches: string[][] = [];
  let current: string[] = [];
  let currentLen = 0;

  for (const s of strings) {
    const safe = s.replace(/\|\|\|/g, '|').slice(0, 380);
    const addLen = safe.length + (current.length > 0 ? SEP.length : 0);
    if (current.length > 0 && (currentLen + addLen > 400 || current.length >= 6)) {
      batches.push(current);
      current = [];
      currentLen = 0;
    }
    current.push(s);
    currentLen += addLen;
  }
  if (current.length > 0) batches.push(current);

  const CONCURRENCY = 3;
  for (let i = 0; i < batches.length; i += CONCURRENCY) {
    if (respectActivePageLang && activeTargetLang !== targetLangCode) break;
    const slice = batches.slice(i, i + CONCURRENCY);
    await Promise.all(
      slice.map(async (batch) => {
        if (batch.length === 1) {
          result[batch[0]] = await translateSingleClientMyMemory(batch[0], isoLang);
          return;
        }
        const safeItems = batch.map((b) => b.replace(/\|\|\|/g, '|').slice(0, 380));
        const translatedJoined = await translateSingleClientMyMemory(safeItems.join(SEP), isoLang);
        const parts = translatedJoined.split(/\s*\|\|\|\s*/);
        if (parts.length === batch.length) {
          batch.forEach((orig, idx) => {
            if (parts[idx]?.trim()) result[orig] = parts[idx].trim();
          });
        } else {
          await Promise.all(
            batch.map(async (orig) => {
              result[orig] = await translateSingleClientMyMemory(orig, isoLang);
            })
          );
        }
      })
    );
  }

  return result;
}

/**
 * Fetches translations for a chunk: tries backend /api/translate first,
 * and seamlessly falls back to browser MyMemory CORS API on static deployments (e.g., Netlify).
 */
async function fetchChunkTranslations(
  chunk: string[],
  targetLangCode: string,
  targetLangName: string
): Promise<Record<string, string>> {
  const skipServer = Date.now() - serverApiFailedAt < 60_000;

  if (!skipServer) {
    try {
      const response = await fetch(getApiEndpoint(API_ENDPOINTS.TRANSLATE), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          texts: chunk,
          targetLanguage: targetLangCode,
          targetLanguageName: targetLangName,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (response.ok && contentType.includes('application/json')) {
        const data = await response.json();
        const translatedMap: Record<string, string> = data?.translations || {};
        // Verify at least one real translation came back (not a pure passthrough failure)
        const hasAnyRealTranslation = Object.entries(translatedMap).some(
          ([k, v]) => typeof v === 'string' && v.trim() && v.trim() !== k.trim()
        );
        if (hasAnyRealTranslation || data?.cached) {
          return translatedMap;
        }
      }
      // Static hosting (HTML 200) or backend error -> temporarily bypass server and use direct fallback
      serverApiFailedAt = Date.now();
    } catch {
      serverApiFailedAt = Date.now();
    }
  }

  return translateStringsViaClientFallback(chunk, targetLangCode);
}

/**
 * Synchronously scans the DOM, applies all available cached translations,
 * and returns any remaining untranslated strings not currently in flight.
 */
function scanAndApplyCachedDOM(root: HTMLElement, targetLangCode: string): string[] {
  const cache = getLangCache(targetLangCode);
  const inFlight = getInFlightSet(targetLangCode);
  const missingStringsSet = new Set<string>();

  // 1. Text nodes
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let current: Node | null = walker.nextNode();
  while (current) {
    const textNode = current as Text;
    const parent = textNode.parentElement;
    if (parent && !isSkippableElement(parent)) {
      const currentVal = textNode.nodeValue || '';
      const lastApplied = lastAppliedTextMap.get(textNode);

      let origFull = originalTextMap.get(textNode);
      if (
        origFull === undefined ||
        (lastApplied !== undefined && currentVal !== lastApplied && currentVal !== origFull)
      ) {
        origFull = currentVal;
        originalTextMap.set(textNode, origFull);
        trackedTextNodes.add(textNode);
      }

      const trimmed = origFull.trim();
      if (shouldTranslateText(origFull)) {
        const cached = cache.get(trimmed);
        if (cached) {
          const nextVal = preserveEdgeWhitespace(origFull, cached);
          if (textNode.nodeValue !== nextVal) {
            textNode.nodeValue = nextVal;
          }
          lastAppliedTextMap.set(textNode, nextVal);
        } else if (!inFlight.has(trimmed)) {
          missingStringsSet.add(trimmed);
        }
      }
    }
    current = walker.nextNode();
  }

  // 2. Attributes (placeholder, title, aria-label)
  const elements = root.querySelectorAll('[placeholder], [title], [aria-label]');
  elements.forEach((el) => {
    if (isSkippableElement(el)) return;
    let origAttrs = originalAttrMap.get(el);
    let lastAttrs = lastAppliedAttrMap.get(el);

    for (const attr of TRANSLATABLE_ATTRS) {
      const currentVal = el.getAttribute(attr);
      if (!currentVal) continue;

      if (!origAttrs) {
        origAttrs = {};
        originalAttrMap.set(el, origAttrs);
        trackedElements.add(el);
      }
      if (!lastAttrs) {
        lastAttrs = {};
        lastAppliedAttrMap.set(el, lastAttrs);
      }

      if (
        origAttrs[attr] === undefined ||
        (lastAttrs[attr] !== undefined && currentVal !== lastAttrs[attr] && currentVal !== origAttrs[attr])
      ) {
        origAttrs[attr] = currentVal;
      }

      const orig = origAttrs[attr]!;
      const trimmed = orig.trim();
      if (shouldTranslateText(orig)) {
        const cached = cache.get(trimmed);
        if (cached) {
          if (el.getAttribute(attr) !== cached) {
            el.setAttribute(attr, cached);
          }
          lastAttrs[attr] = cached;
        } else if (!inFlight.has(trimmed)) {
          missingStringsSet.add(trimmed);
        }
      }
    }
  });

  return Array.from(missingStringsSet);
}

/**
 * Translates all visible text nodes & attributes under `root` into `targetLangCode`.
 * Safe to invoke repeatedly from MutationObserver without ever cancelling in-flight batches
 * for the same language!
 */
export async function translateDOMToLanguage(
  root: HTMLElement,
  targetLangCode: string,
  targetLangName: string,
  onStatusChange?: (translating: boolean) => void
): Promise<void> {
  if (!targetLangCode || targetLangCode === 'en') {
    restoreOriginalEnglishDOM();
    onStatusChange?.(false);
    return;
  }

  activeTargetLang = targetLangCode;
  const cache = getLangCache(targetLangCode);
  const inFlight = getInFlightSet(targetLangCode);

  const missingStrings = scanAndApplyCachedDOM(root, targetLangCode);
  if (missingStrings.length === 0) {
    if (inFlight.size === 0) {
      onStatusChange?.(false);
    }
    return;
  }

  // Mark these strings as in-flight so overlapping MutationObserver passes don't duplicate them
  missingStrings.forEach((s) => inFlight.add(s));
  onStatusChange?.(true);

  try {
    // Use small, reliable chunks of 28 strings, running 2 chunks concurrently for rapid UI updates
    const CHUNK_SIZE = 28;
    const chunks: string[][] = [];
    for (let i = 0; i < missingStrings.length; i += CHUNK_SIZE) {
      chunks.push(missingStrings.slice(i, i + CHUNK_SIZE));
    }

    const CONCURRENCY = 2;
    for (let i = 0; i < chunks.length; i += CONCURRENCY) {
      if (activeTargetLang !== targetLangCode) return;
      const slice = chunks.slice(i, i + CONCURRENCY);

      await Promise.all(
        slice.map(async (chunk) => {
          try {
            const translatedMap = await fetchChunkTranslations(chunk, targetLangCode, targetLangName);
            if (activeTargetLang !== targetLangCode) return;

            let addedAny = false;
            Object.entries(translatedMap).forEach(([orig, translated]) => {
              if (typeof translated === 'string' && translated.trim()) {
                cache.set(orig, translated.trim());
                addedAny = true;
              }
            });

            // Immediately paint newly translated strings onto the live DOM
            if (addedAny && activeTargetLang === targetLangCode) {
              scanAndApplyCachedDOM(root, targetLangCode);
            }
          } finally {
            chunk.forEach((s) => inFlight.delete(s));
          }
        })
      );
    }

    if (activeTargetLang === targetLangCode) {
      persistLangCache(targetLangCode, cache);
    }
  } catch (err) {
    console.warn('[DOM Translator] Translation error:', err);
    missingStrings.forEach((s) => inFlight.delete(s));
  } finally {
    if (activeTargetLang === targetLangCode && inFlight.size === 0) {
      onStatusChange?.(false);
    }
  }
}
