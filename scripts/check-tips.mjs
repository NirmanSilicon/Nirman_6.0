import fs from 'node:fs';
import path from 'node:path';

const TIPS_PATH = path.resolve('src/data/tips.json');
const PUBLIC_DIR = path.resolve('public');

const VALID_CATEGORIES = new Set([
  'water',
  'soil',
  'organic',
  'pest',
  'nutrients',
  'seeds',
  'harvest',
  'storage',
  'weather-alert',
  'schemes'
]);

const VALID_CROPS = new Set(['rice', 'potato', 'ladyfinger', 'all']);
const VALID_STAGES = new Set(['seedling', 'vegetative', 'flowering', 'harvest', 'all']);
const VALID_SEASONS = new Set(['kharif', 'rabi', 'zaid', 'all']);
const VALID_TRIGGERS = new Set([
  'hot',
  'humid',
  'rain-expected',
  'cold',
  'windy',
  'dry-spell',
  'any'
]);

const errors = [];
const tips = JSON.parse(fs.readFileSync(TIPS_PATH, 'utf8'));

if (!Array.isArray(tips)) {
  console.error('FAIL: src/data/tips.json must export a JSON array.');
  process.exit(1);
}

if (tips.length < 60) {
  errors.push(`Expected at least 60 tips, found ${tips.length}.`);
}

const seenIds = new Set();
const seenImages = new Set();
let verifiedCount = 0;

for (const tip of tips) {
  const label = tip?.id || '<missing-id>';
  if (!tip.id || typeof tip.id !== 'string') {
    errors.push(`Tip missing valid string id.`);
  } else if (seenIds.has(tip.id)) {
    errors.push(`Duplicate tip id: ${tip.id}`);
  } else {
    seenIds.add(tip.id);
  }

  if (!VALID_CATEGORIES.has(tip.category)) {
    errors.push(`${label}: invalid category "${tip.category}"`);
  }

  for (const [field, allowed] of [
    ['crops', VALID_CROPS],
    ['stages', VALID_STAGES],
    ['seasons', VALID_SEASONS],
    ['weatherTriggers', VALID_TRIGGERS]
  ]) {
    if (!Array.isArray(tip[field]) || tip[field].length === 0) {
      errors.push(`${label}: ${field} must be a non-empty array`);
    } else {
      for (const val of tip[field]) {
        if (!allowed.has(val)) {
          errors.push(`${label}: invalid ${field} value "${val}"`);
        }
      }
    }
  }

  for (const field of ['title', 'body', 'whyItWorks']) {
    for (const lang of ['en', 'hi', 'od']) {
      if (!tip[field]?.[lang] || !String(tip[field][lang]).trim()) {
        errors.push(`${label}: missing ${field}.${lang}`);
      }
    }
  }

  if (!tip.source?.name || !tip.source?.url || !/^https?:\/\//.test(tip.source.url)) {
    errors.push(`${label}: missing valid source { name, url }`);
  }

  if (typeof tip.verified !== 'boolean') {
    errors.push(`${label}: verified must be boolean`);
  } else if (tip.verified) {
    verifiedCount += 1;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(tip.lastReviewed || '')) {
    errors.push(`${label}: invalid lastReviewed date "${tip.lastReviewed}"`);
  }

  if (!tip.image?.src) {
    errors.push(`${label}: missing image.src`);
  } else {
    if (seenImages.has(tip.image.src)) {
      errors.push(`${label}: duplicate image.src "${tip.image.src}"`);
    }
    seenImages.add(tip.image.src);

    const rel = tip.image.src.replace(/^\.\//, '');
    const fullPath = path.join(PUBLIC_DIR, rel);
    if (!fs.existsSync(fullPath)) {
      errors.push(`${label}: image file not found at public/${rel}`);
    } else {
      const size = fs.statSync(fullPath).size;
      if (size > 120 * 1024) {
        errors.push(`${label}: image public/${rel} exceeds 120 KB (${Math.round(size / 1024)} KB)`);
      }
    }
  }

  for (const lang of ['en', 'hi', 'od']) {
    if (!tip.image?.alt?.[lang] || !String(tip.image.alt[lang]).trim()) {
      errors.push(`${label}: missing image.alt.${lang}`);
    }
  }

  if (!tip.image?.credit || !tip.image?.license) {
    errors.push(`${label}: missing image.credit or image.license`);
  }
}

if (errors.length > 0) {
  console.error(`check:tips FAILED with ${errors.length} error(s):`);
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}

console.log(
  `check:tips PASSED: ${tips.length} tips validated (${verifiedCount} verified, ${seenImages.size} unique WebP images <= 120 KB, 0 errors).`
);
