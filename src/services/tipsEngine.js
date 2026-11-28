export const FALLBACK_STAGE_BY_CROP = {
  rice: 'vegetative',
  potato: 'tuberDevelopment',
  ladyfinger: 'flowering'
};

export const TIP_CATEGORIES = [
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
];

export const TIPS_HERO_BANNER = './tips/tips-hero.webp';
export const TIPS_BOOKMARKS_STORAGE_KEY = 'farmsaathi_tips_bookmarks_v1';
export const TIPS_RECENT_SHUFFLE_KEY = 'farmsaathi_tips_recent_v1';

const MAX_RECENT_SHUFFLE = 20;

const STAGE_KEY_TO_TIP_STAGE = {
  nursery: 'seedling',
  transplanting: 'seedling',
  planting: 'seedling',
  seedling: 'seedling',
  vegetative: 'vegetative',
  tuberInitiation: 'vegetative',
  tuberDevelopment: 'flowering',
  flowering: 'flowering',
  fruiting: 'flowering',
  grainFilling: 'flowering',
  harvest: 'harvest',
  maturity: 'harvest'
};

/** Maps LanguageContext codes ('en' | 'hi' | 'or') to tips.json keys ('en' | 'hi' | 'od'). */
export function toTipLang(language) {
  if (language === 'or' || language === 'od') return 'od';
  if (language === 'hi') return 'hi';
  return 'en';
}

/** Reads localized text safely from a tip multilingual field. */
export function getTipText(field, language = 'en') {
  if (!field || typeof field !== 'object') return '';
  const key = toTipLang(language);
  return field[key] || field.en || '';
}

/** Single image lookup abstraction so image providers can be swapped in one place later. */
export function getTipImage(tip) {
  return tip?.image?.src || null;
}

/** Returns only verified tips so unverified items never reach the UI. */
export function getVerifiedTips(tips = []) {
  return Array.isArray(tips) ? tips.filter((tip) => tip && tip.verified === true) : [];
}

/** Computes current Odisha agricultural season from local calendar date. */
export function getCurrentOdishaSeason(date = new Date()) {
  const month = date.getMonth() + 1;
  if (month >= 6 && month <= 10) return 'kharif';
  if (month === 11 || month === 12 || month <= 2) return 'rabi';
  return 'zaid';
}

/** Normalizes dashboard crop stage keys onto canonical tip stage tags. */
export function normalizeTipStage(stageKey) {
  return STAGE_KEY_TO_TIP_STAGE[stageKey] || 'vegetative';
}

/** Extracts active weather trigger tags and thresholds from current weather state. */
export function getWeatherConditionTags(weather) {
  const cur = weather?.current || {};
  const temp = typeof cur.temperature === 'number' ? cur.temperature : Number(cur.temperature);
  const humidity = typeof cur.humidity === 'number' ? cur.humidity : Number(cur.humidity);
  const rainProb =
    typeof cur.rainProbability === 'number' ? cur.rainProbability : Number(cur.rainProbability);
  const wind = typeof cur.windSpeed === 'number' ? cur.windSpeed : Number(cur.windSpeed);

  const tags = new Set();
  const rainHigh = Number.isFinite(rainProb) && rainProb >= 60;
  const heatHigh = Number.isFinite(temp) && temp >= 38;
  const humidHigh = Number.isFinite(humidity) && humidity >= 75;
  const windy = Number.isFinite(wind) && wind >= 22;
  const cold = Number.isFinite(temp) && temp <= 15;
  const drySpell =
    Number.isFinite(rainProb) &&
    rainProb <= 15 &&
    Number.isFinite(temp) &&
    temp >= 30 &&
    Number.isFinite(humidity) &&
    humidity <= 55;

  if (rainHigh) tags.add('rain-expected');
  if (heatHigh) tags.add('hot');
  if (humidHigh) tags.add('humid');
  if (windy) tags.add('windy');
  if (cold) tags.add('cold');
  if (drySpell) tags.add('dry-spell');

  return {
    tags,
    rainHigh,
    heatHigh,
    humidHigh,
    windy,
    cold,
    drySpell,
    stats: {
      temp: Number.isFinite(temp) ? Math.round(temp) : null,
      humidity: Number.isFinite(humidity) ? Math.round(humidity) : null,
      rainProb: Number.isFinite(rainProb) ? Math.round(rainProb) : null,
      wind: Number.isFinite(wind) ? Math.round(wind) : null
    }
  };
}

/** Selects one deterministic Tip of the Day from local midnight-to-midnight seed. */
export function getTipOfTheDay(tips, date = new Date()) {
  const verified = getVerifiedTips(tips);
  if (verified.length === 0) return null;

  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const daySeed = year * 10000 + month * 100 + day;

  // Deterministic unsigned integer mix so consecutive days jump cleanly across topics
  let h = (daySeed * 2654435761) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return verified[h % verified.length];
}

/** Returns pinned Weather Alert tips whenever threshold conditions are active. */
export function getWeatherAlerts(tips, weather, activeProfile = null) {
  const verified = getVerifiedTips(tips);
  const w = getWeatherConditionTags(weather);
  const needsAlert =
    w.rainHigh ||
    w.heatHigh ||
    w.drySpell ||
    w.windy ||
    (Number.isFinite(w.stats.humidity) && w.stats.humidity >= 80);

  if (!needsAlert || verified.length === 0) {
    return { isActive: false, alerts: [], weatherInfo: w };
  }

  const profileCrops = Array.isArray(activeProfile?.crops) ? activeProfile.crops : [];
  const scored = verified
    .filter(
      (tip) =>
        tip.category === 'weather-alert' ||
        tip.weatherTriggers.some((tr) => tr !== 'any' && w.tags.has(tr))
    )
    .map((tip) => {
      let score = tip.category === 'weather-alert' ? 50 : 10;
      if (w.rainHigh && tip.weatherTriggers.includes('rain-expected')) score += 45;
      if (w.heatHigh && tip.weatherTriggers.includes('hot')) score += 45;
      if (w.drySpell && tip.weatherTriggers.includes('dry-spell')) score += 35;
      if (w.stats.humidity >= 80 && tip.weatherTriggers.includes('humid')) score += 35;
      if (w.windy && tip.weatherTriggers.includes('windy')) score += 35;
      if (tip.crops.some((c) => profileCrops.includes(c))) score += 12;
      return { tip, score };
    })
    .sort((a, b) => b.score - a.score);

  return {
    isActive: scored.length > 0,
    alerts: scored.slice(0, 2).map((s) => s.tip),
    weatherInfo: w
  };
}

const REASON_LABELS = {
  cropNames: {
    en: { rice: 'Rice', potato: 'Potato', ladyfinger: 'Ladyfinger' },
    hi: { rice: 'धान', potato: 'आलू', ladyfinger: 'भिंडी' },
    od: { rice: 'ଧାନ', potato: 'ଆଳୁ', ladyfinger: 'ଭେଣ୍ଡି' }
  },
  stageNames: {
    en: { seedling: 'Seedling', vegetative: 'Vegetative', flowering: 'Flowering', harvest: 'Harvest' },
    hi: { seedling: 'शुरुआती चरण', vegetative: 'बढ़वार चरण', flowering: 'फूल अवस्था', harvest: 'कटाई चरण' },
    od: { seedling: 'ପ୍ରାରମ୍ଭିକ ପର୍ଯ୍ୟାୟ', vegetative: 'ବୃଦ୍ଧି ପର୍ଯ୍ୟାୟ', flowering: 'ଫୁଲ ପର୍ଯ୍ୟାୟ', harvest: 'ଅମଳ ପର୍ଯ୍ୟାୟ' }
  },
  seasonNames: {
    en: { kharif: 'Kharif', rabi: 'Rabi', zaid: 'Zaid' },
    hi: { kharif: 'खरीफ', rabi: 'रबी', zaid: 'जायद' },
    od: { kharif: 'ଖରିଫ', rabi: 'ରବି', zaid: 'ଜାଇଦ' }
  }
};

function buildMatchReason({ language, weatherTriggerMatched, weatherInfo, matchedCrop, matchedStage, seasonMatched, currentSeason }) {
  const lang = toTipLang(language);
  const { stats } = weatherInfo;

  if (weatherTriggerMatched === 'rain-expected' && stats.rainProb !== null) {
    if (lang === 'hi') return `क्योंकि बारिश की संभावना ${stats.rainProb}% है`;
    if (lang === 'od') return `କାରଣ ବର୍ଷା ସମ୍ଭାବନା ${stats.rainProb}% ଅଛି`;
    return `Because rain chance is ${stats.rainProb}%`;
  }
  if (weatherTriggerMatched === 'hot' && stats.temp !== null) {
    if (lang === 'hi') return `क्योंकि तापमान ${stats.temp}°C (तेज गर्मी) है`;
    if (lang === 'od') return `କାରଣ ତାପମାତ୍ରା ${stats.temp}°C ଅଛି`;
    return `Because temp is ${stats.temp}°C`;
  }
  if (weatherTriggerMatched === 'humid' && stats.humidity !== null) {
    if (lang === 'hi') return `क्योंकि नमी ${stats.humidity}% है`;
    if (lang === 'od') return `କାରଣ ଆର୍ଦ୍ରତା ${stats.humidity}% ଅଛି`;
    return `Because humidity is ${stats.humidity}%`;
  }
  if (weatherTriggerMatched === 'windy' && stats.wind !== null) {
    if (lang === 'hi') return `क्योंकि हवा ${stats.wind} किमी/घंटा चल रही है`;
    if (lang === 'od') return `କାରଣ ପବନ ବେଗ ${stats.wind} କି.ମି./ଘଣ୍ଟା`;
    return `Because wind is ${stats.wind} km/h`;
  }
  if (weatherTriggerMatched === 'dry-spell') {
    if (lang === 'hi') return 'शुष्क मौसम और नमी बचाने के लिए';
    if (lang === 'od') return 'ଶୁଷ୍କ ପାଗରେ ଜଳ ସଂରକ୍ଷଣ ପାଇଁ';
    return 'For current dry spell conditions';
  }
  if (weatherTriggerMatched === 'cold' && stats.temp !== null) {
    if (lang === 'hi') return `क्योंकि तापमान ${stats.temp}°C (ठंड) है`;
    if (lang === 'od') return `କାରଣ ତାପମାତ୍ରା ${stats.temp}°C (ଥଣ୍ଡା)`;
    return `Because temp is ${stats.temp}°C`;
  }

  if (matchedCrop) {
    const cropLabel = REASON_LABELS.cropNames[lang]?.[matchedCrop] || matchedCrop;
    if (matchedStage) {
      const stageLabel = REASON_LABELS.stageNames[lang]?.[matchedStage] || matchedStage;
      if (lang === 'hi') return `${cropLabel} • ${stageLabel}`;
      if (lang === 'od') return `${cropLabel} • ${stageLabel}`;
      return `For ${cropLabel} • ${stageLabel}`;
    }
    if (lang === 'hi') return `आपकी चुनी फसल: ${cropLabel}`;
    if (lang === 'od') return `ଆପଣଙ୍କ ଫସଲ: ${cropLabel}`;
    return `Matches your crop: ${cropLabel}`;
  }

  if (seasonMatched) {
    const seasonLabel = REASON_LABELS.seasonNames[lang]?.[currentSeason] || currentSeason;
    if (lang === 'hi') return `${seasonLabel} मौसम के लिए उपयोगी`;
    if (lang === 'od') return `${seasonLabel} ଋତୁ ପାଇଁ ଉପଯୋଗୀ`;
    return `${seasonLabel} season pick`;
  }

  if (lang === 'hi') return 'सत्यापित कृषि अभ्यास';
  if (lang === 'od') return 'ଯାଞ୍ଚ ହୋଇଥିବା କୃଷି ପରାମର୍ଶ';
  return 'Verified Odisha practice';
}

/**
 * Scores and sorts all verified tips using profile crop/stage, Odisha season,
 * live weather triggers, and category context.
 */
export function scoreAndSortTips(
  tips,
  { activeProfile = null, weather = null, language = 'en', activeStageByCrop = null, date = new Date() } = {}
) {
  const verified = getVerifiedTips(tips);
  const profileCrops =
    Array.isArray(activeProfile?.crops) && activeProfile.crops.length > 0
      ? activeProfile.crops
      : ['rice', 'potato', 'ladyfinger'];
  const stageMap = activeStageByCrop || FALLBACK_STAGE_BY_CROP;
  const currentSeason = getCurrentOdishaSeason(date);
  const weatherInfo = getWeatherConditionTags(weather);

  const ranked = verified.map((tip, originalIndex) => {
    let score = 0;

    // 1. Live weather trigger match
    let matchedWeatherTag = null;
    for (const tr of tip.weatherTriggers || []) {
      if (tr !== 'any' && weatherInfo.tags.has(tr)) {
        matchedWeatherTag = tr;
        break;
      }
    }
    if (matchedWeatherTag) {
      score += 45;
      if (
        (matchedWeatherTag === 'rain-expected' && weatherInfo.rainHigh) ||
        (matchedWeatherTag === 'hot' && weatherInfo.heatHigh)
      ) {
        score += 18;
      }
    }

    if (
      tip.category === 'weather-alert' &&
      (weatherInfo.rainHigh || weatherInfo.heatHigh || weatherInfo.drySpell || weatherInfo.windy)
    ) {
      score += 16;
    }

    // 2. User selected crops & stage
    let matchedCrop = null;
    let matchedStage = null;
    for (let i = 0; i < profileCrops.length; i += 1) {
      const cropId = profileCrops[i];
      if (tip.crops.includes(cropId)) {
        matchedCrop = cropId;
        score += i === 0 ? 32 : 22;
        const normalizedStage = normalizeTipStage(stageMap[cropId]);
        if (tip.stages.includes(normalizedStage)) {
          matchedStage = normalizedStage;
          score += 22;
        }
        break;
      }
    }
    if (!matchedCrop && tip.crops.includes('all')) {
      score += 6;
    }

    // 3. Odisha seasonal relevance
    const seasonMatched = tip.seasons.includes(currentSeason);
    if (seasonMatched) {
      score += 14;
    } else if (tip.seasons.includes('all')) {
      score += 4;
    }

    // 4. Weather-category synergy
    if (weatherInfo.rainHigh && (tip.category === 'weather-alert' || tip.category === 'storage')) {
      score += 8;
    } else if (weatherInfo.humidHigh && (tip.category === 'pest' || tip.category === 'storage')) {
      score += 8;
    } else if ((weatherInfo.heatHigh || weatherInfo.drySpell) && tip.category === 'water') {
      score += 8;
    }

    const matchReason = buildMatchReason({
      language,
      weatherTriggerMatched: matchedWeatherTag,
      weatherInfo,
      matchedCrop,
      matchedStage,
      seasonMatched,
      currentSeason
    });

    return {
      tip,
      score,
      matchReason,
      originalIndex
    };
  });

  ranked.sort((a, b) => b.score - a.score || a.originalIndex - b.originalIndex);
  return ranked;
}

export function loadRecentShuffleIds() {
  try {
    const raw = localStorage.getItem(TIPS_RECENT_SHUFFLE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordTipShuffleView(tipId) {
  if (!tipId) return;
  try {
    const prev = loadRecentShuffleIds().filter((id) => id !== tipId);
    const next = [...prev, tipId].slice(-MAX_RECENT_SHUFFLE);
    localStorage.setItem(TIPS_RECENT_SHUFFLE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

/** Picks a verified tip not seen in the last 20 shuffled views and records it. */
export function pickNextShuffleTip(tips, excludeId = null) {
  const verified = getVerifiedTips(tips);
  if (verified.length === 0) return null;

  const recent = loadRecentShuffleIds();
  const recentSet = new Set(recent);
  if (excludeId) recentSet.add(excludeId);

  let pool = verified.filter((tip) => !recentSet.has(tip.id));
  if (pool.length === 0) {
    // Reset oldest entries while still avoiding the immediately current tip
    pool = verified.filter((tip) => tip.id !== excludeId);
    if (pool.length === 0) pool = verified;
    try {
      localStorage.removeItem(TIPS_RECENT_SHUFFLE_KEY);
    } catch {
      // Ignore
    }
  }

  const chosen = pool[Math.floor(Math.random() * pool.length)];
  recordTipShuffleView(chosen.id);
  return chosen;
}

export function loadBookmarkedTipIds() {
  try {
    const raw = localStorage.getItem(TIPS_BOOKMARKS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveBookmarkedTipIds(ids) {
  try {
    localStorage.setItem(TIPS_BOOKMARKS_STORAGE_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Optional Gemini AI rephrase helper.
 * Uses only the verified facts passed in and returns null silently on any failure
 * so the UI cleanly keeps the stored verified text.
 */
export async function rephraseTipWithAI(tip, language = 'en', signal = null) {
  if (!tip || !tip.verified) return null;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;

  const title = getTipText(tip.title, language);
  const body = getTipText(tip.body, language);
  const why = getTipText(tip.whyItWorks, language);

  const prompt = [
    `Title: ${title}`,
    `Tip facts: ${body}`,
    `Why it works: ${why}`,
    `Source: ${tip.source?.name || 'Official agriculture source'}`
  ].join('\n');

  try {
    const res = await fetch('/api/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        stream: false,
        mode: 'tip-rephrase',
        language,
        message: prompt
      })
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = String(data?.text || '').trim();
    return text || null;
  } catch {
    return null;
  }
}
