import { describe, expect, it } from 'vitest';
import { getLabelCopy, TRANSLATIONS } from '../translations';

const FORBIDDEN_COLOR_WORDS =
  /\b(red|green|yellow|yellowing|pink|vermilion|orange|blue|amber)\b|लाल|हरा|हरे|पीला|गुलाबी|ଲାଲ୍|ସବୁଜ|ଗୋଲାପୀ|ହଳଦିଆ/i;

function flattenStrings(obj: unknown, prefix = ''): { path: string; value: string }[] {
  if (Array.isArray(obj)) {
    return obj.flatMap((item, idx) => flattenStrings(item, `${prefix}[${idx}]`));
  }
  if (obj && typeof obj === 'object') {
    return Object.entries(obj as Record<string, unknown>).flatMap(([key, value]) => {
      const path = prefix ? `${prefix}.${key}` : key;
      return flattenStrings(value, path);
    });
  }
  return typeof obj === 'string' && prefix ? [{ path: prefix, value: obj }] : [];
}

describe('translations', () => {
  it('maintains 100% key parity across en-IN, hi-IN, and or-IN with zero color words', () => {
    const enEntries = flattenStrings(TRANSLATIONS['en-IN']);
    const hiEntries = flattenStrings(TRANSLATIONS['hi-IN']);
    const orEntries = flattenStrings(TRANSLATIONS['or-IN']);

    expect(hiEntries.map((e) => e.path)).toEqual(enEntries.map((e) => e.path));
    expect(orEntries.map((e) => e.path)).toEqual(enEntries.map((e) => e.path));

    for (const lang of ['en-IN', 'hi-IN', 'or-IN'] as const) {
      expect(TRANSLATIONS[lang].languageNames).toEqual({
        'en-IN': 'Eng',
        'hi-IN': 'हिंदी',
        'or-IN': 'ଓଡ଼ିଆ',
      });
    }

    for (const entry of [...enEntries, ...hiEntries, ...orEntries]) {
      expect(entry.value.trim().length, `${entry.path} empty`).toBeGreaterThan(0);
      expect(
        FORBIDDEN_COLOR_WORDS.test(entry.value),
        `Forbidden color word in ${entry.path}: "${entry.value}"`
      ).toBe(false);
    }

    const en = TRANSLATIONS['en-IN'];
    expect(en.scanner.patternRipeName).toBe('Criss-Cross Grid');
    expect(en.scanner.patternNearName).toBe('Slanting Lines');
    expect(en.scanner.patternUnripeName).toBe('Polka Dots');
  });

  it('dynamically remaps near_ripe action and voice cue for Local vs Ship mode with slanting lines cue', () => {
    const local = getLabelCopy('en-IN', 'near_ripe', 'local_mandi');
    const shipping = getLabelCopy('en-IN', 'near_ripe', 'long_distance');

    expect(local.voiceCue.toLowerCase()).toContain('slanting lines');
    expect(shipping.actionText).toBe('Pick for Ship');
    expect(shipping.voiceCue.toLowerCase()).toContain('ship');
  });
});
