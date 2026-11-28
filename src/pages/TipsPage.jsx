import {
  AlertTriangle,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  CloudLightning,
  Droplets,
  ExternalLink,
  Landmark,
  Layers,
  Leaf,
  Package,
  RefreshCw,
  Scissors,
  Search,
  Share2,
  ShieldAlert,
  Sparkles,
  Sprout,
  Tractor,
  Wind,
  X
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useFarmer } from '../context/FarmerContext';
import { useLanguage } from '../context/LanguageContext';
import rawTipsData from '../data/tips.json';
import { useWeather } from '../hooks/useWeather';
import {
  getCurrentOdishaSeason,
  getTipImage,
  getTipOfTheDay,
  getTipText,
  getVerifiedTips,
  getWeatherAlerts,
  loadBookmarkedTipIds,
  pickNextShuffleTip,
  rephraseTipWithAI,
  saveBookmarkedTipIds,
  scoreAndSortTips,
  TIP_CATEGORIES,
  TIPS_HERO_BANNER
} from '../services/tipsEngine';

const PAGE_SIZE = 9;
const STAGE_STORAGE_KEY = 'farmsaathi_stage_by_crop_v1';

const CATEGORY_ICON_MAP = {
  water: Droplets,
  soil: Layers,
  organic: Leaf,
  pest: ShieldAlert,
  nutrients: Sprout,
  seeds: Sparkles,
  harvest: Tractor,
  storage: Package,
  'weather-alert': CloudLightning,
  schemes: Landmark
};

const CROP_LABEL_MAP = {
  en: { all: 'All Crops', rice: 'Rice', potato: 'Potato', ladyfinger: 'Ladyfinger' },
  hi: { all: 'सभी फसलें', rice: 'धान', potato: 'आलू', ladyfinger: 'भिंडी' },
  or: { all: 'ସମସ୍ତ ଫସଲ', rice: 'ଧାନ', potato: 'ଆଳୁ', ladyfinger: 'ଭେଣ୍ଡି' }
};

function loadSavedStageByCrop() {
  try {
    const raw = localStorage.getItem(STAGE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function TipCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="rounded-2xl overflow-hidden border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] flex flex-col motion-safe:animate-pulse"
    >
      <div className="aspect-[16/10] bg-green-100/80 dark:bg-green-950/50" />
      <div className="p-5 space-y-3 flex-1">
        <div className="h-4 w-28 rounded bg-gray-200 dark:bg-[#26382D]" />
        <div className="h-5 w-4/5 rounded bg-gray-200 dark:bg-[#26382D]" />
        <div className="space-y-2">
          <div className="h-3.5 w-full rounded bg-gray-100 dark:bg-[#1F2E25]" />
          <div className="h-3.5 w-11/12 rounded bg-gray-100 dark:bg-[#1F2E25]" />
          <div className="h-3.5 w-3/4 rounded bg-gray-100 dark:bg-[#1F2E25]" />
        </div>
      </div>
    </div>
  );
}

function TipCard({
  tip,
  matchReason,
  language,
  t,
  isSaved,
  onToggleSave,
  isOnline,
  isHero = false,
  heroBadgeLabel = null
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [whyOpen, setWhyOpen] = useState(isHero);
  const [copied, setCopied] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiText, setAiText] = useState(null);
  const [showAiVersion, setShowAiVersion] = useState(false);

  // Reset AI state if language switches so stale-language rephrase is never displayed
  useEffect(() => {
    setAiText(null);
    setShowAiVersion(false);
  }, [language, tip.id]);

  const Icon = CATEGORY_ICON_MAP[tip.category] || Leaf;
  const imgSrc = getTipImage(tip);
  const title = getTipText(tip.title, language);
  const originalBody = getTipText(tip.body, language);
  const whyText = getTipText(tip.whyItWorks, language);
  const imgAlt = getTipText(tip.image?.alt, language) || title;
  const categoryLabel = t(`tips.categories.${tip.category}`);
  const displayedBody = showAiVersion && aiText ? aiText : originalBody;

  const handleShare = async () => {
    const sharePayload = `${title}\n\n${originalBody}\n\n${t('tips.sourcePrefix')} ${tip.source?.name || ''} (${tip.source?.url || ''})`;
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title,
          text: sharePayload,
          url: tip.source?.url
        });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(sharePayload);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      }
    } catch {
      // User dismissed share sheet or clipboard unavailable
    }
  };

  const handleToggleAiSimplify = async () => {
    if (aiText) {
      setShowAiVersion((prev) => !prev);
      return;
    }
    if (!isOnline || aiLoading) return;
    setAiLoading(true);
    const simplified = await rephraseTipWithAI(tip, language);
    setAiLoading(false);
    if (simplified) {
      setAiText(simplified);
      setShowAiVersion(true);
    }
  };

  return (
    <article
      className={`rounded-2xl overflow-hidden border transition-colors flex flex-col ${
        isHero
          ? 'border-green-300 dark:border-green-700/80 bg-white dark:bg-[#17221B] shadow-sm md:grid md:grid-cols-12'
          : 'border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] hover:border-green-400/70 dark:hover:border-green-600/70'
      }`}
    >
      {/* Image */}
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#166534] via-[#14532D] to-[#0E1511] ${
          isHero ? 'md:col-span-5 aspect-[16/10] md:aspect-auto md:min-h-[260px]' : 'aspect-[16/10]'
        }`}
      >
        {!imgFailed && imgSrc ? (
          <img
            src={imgSrc}
            alt={imgAlt}
            width="800"
            height="500"
            loading={isHero ? 'eager' : 'lazy'}
            decoding="async"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-green-100 p-4 text-center">
            <Icon className="w-9 h-9 text-[#22C55E]" aria-hidden="true" />
            <span className="text-xs font-medium opacity-90">{categoryLabel}</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />

        {/* Category pill */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-sm text-white text-xs font-semibold">
            <Icon className="w-3.5 h-3.5 text-[#22C55E]" aria-hidden="true" />
            <span>{categoryLabel}</span>
          </div>
          {heroBadgeLabel && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#22C55E] text-[#0E1511] text-xs font-bold shadow-sm">
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              {heroBadgeLabel}
            </span>
          )}
        </div>
      </div>

      {/* Body */}
      <div className={`p-5 flex flex-col gap-3 flex-1 ${isHero ? 'md:col-span-7 sm:p-6' : ''}`}>
        {/* Reason & action bar */}
        <div className="flex items-start justify-between gap-2">
          {matchReason ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-green-50 dark:bg-green-950/60 text-[#166534] dark:text-green-300 border border-green-200 dark:border-green-800/70">
              {matchReason}
            </span>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onToggleSave(tip.id)}
              aria-label={isSaved ? t('tips.savedTip') : t('tips.saveTip')}
              aria-pressed={isSaved}
              title={isSaved ? t('tips.savedTip') : t('tips.saveTip')}
              className={`p-1.5 rounded-lg border transition-colors ${
                isSaved
                  ? 'bg-green-50 dark:bg-green-950/70 border-green-400 text-[#166534] dark:text-[#22C55E]'
                  : 'border-gray-200 dark:border-[#26382D] text-gray-500 dark:text-gray-400 hover:text-[#166534] dark:hover:text-[#22C55E]'
              }`}
            >
              <Bookmark
                className="w-4 h-4"
                fill={isSaved ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              onClick={handleShare}
              aria-label={copied ? t('tips.copiedTip') : t('tips.shareTip')}
              title={copied ? t('tips.copiedTip') : t('tips.shareTip')}
              className="p-1.5 rounded-lg border border-gray-200 dark:border-[#26382D] text-gray-500 dark:text-gray-400 hover:text-[#166534] dark:hover:text-[#22C55E] transition-colors"
            >
              {copied ? (
                <Check className="w-4 h-4 text-[#22C55E]" aria-hidden="true" />
              ) : (
                <Share2 className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <h2
          className={`font-bold text-[#1F2937] dark:text-white leading-snug ${
            isHero ? 'text-lg sm:text-xl' : 'text-base'
          }`}
        >
          {title}
        </h2>

        {/* Main verified text OR AI-simplified view */}
        <div className="space-y-1.5">
          {showAiVersion && aiText && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              {t('tips.aiAssistedBadge')}
            </span>
          )}
          <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
            {displayedBody}
          </p>
        </div>

        {/* Why it works expander */}
        {whyText && (
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setWhyOpen((prev) => !prev)}
              aria-expanded={whyOpen}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534] dark:text-[#22C55E] hover:underline"
            >
              <span>{t('tips.whyItWorks')}</span>
              {whyOpen ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
            {whyOpen && (
              <p className="mt-1.5 text-xs text-gray-600 dark:text-gray-300 bg-green-50/70 dark:bg-[#0E1511]/70 border border-green-100 dark:border-[#26382D] rounded-xl p-2.5 leading-relaxed">
                {whyText}
              </p>
            )}
          </div>
        )}

        {/* Footer metadata + optional AI simplify toggle */}
        <div className="mt-auto pt-3 border-t border-gray-100 dark:border-[#26382D] flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-500 dark:text-gray-400">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <a
              href={tip.source?.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#166534] dark:text-green-400 hover:underline"
            >
              <span>
                {t('tips.sourcePrefix')} {tip.source?.name}
              </span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
            <span aria-hidden="true">•</span>
            <span>
              {t('tips.lastReviewed')} {tip.lastReviewed}
            </span>
          </div>

          {(isOnline || aiText) && (
            <button
              type="button"
              onClick={handleToggleAiSimplify}
              disabled={aiLoading}
              className="inline-flex items-center gap-1 font-medium text-gray-600 dark:text-gray-300 hover:text-[#166534] dark:hover:text-[#22C55E] disabled:opacity-60"
            >
              <Sparkles className="w-3 h-3 text-[#22C55E]" aria-hidden="true" />
              <span>
                {aiLoading
                  ? t('tips.aiSimplifying')
                  : showAiVersion
                    ? t('tips.showOriginal')
                    : t('tips.aiSimplify')}
              </span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export function TipsPage() {
  const { language, t } = useLanguage();
  const { activeProfile, isOnline } = useFarmer();
  const { weather, loading: weatherLoading } = useWeather();

  const verifiedTips = useMemo(() => getVerifiedTips(rawTipsData), []);
  const currentSeason = useMemo(() => getCurrentOdishaSeason(), []);
  const tipOfTheDay = useMemo(() => getTipOfTheDay(verifiedTips), [verifiedTips]);

  const [bannerFailed, setBannerFailed] = useState(false);
  const [heroTip, setHeroTip] = useState(null);
  const [isShuffledHero, setIsShuffledHero] = useState(false);

  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'saved'
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedCrop, setSelectedCrop] = useState('all');
  const [selectedStage, setSelectedStage] = useState('auto');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [bookmarkedIds, setBookmarkedIds] = useState(() => loadBookmarkedTipIds());

  const activeStageByCrop = useMemo(() => {
    if (selectedStage !== 'auto') {
      return {
        rice: selectedStage,
        potato: selectedStage,
        ladyfinger: selectedStage
      };
    }
    return loadSavedStageByCrop();
  }, [selectedStage]);

  const weatherAlertData = useMemo(
    () => getWeatherAlerts(verifiedTips, weather, activeProfile),
    [verifiedTips, weather, activeProfile]
  );

  const rankedTips = useMemo(
    () =>
      scoreAndSortTips(verifiedTips, {
        activeProfile,
        weather,
        language,
        activeStageByCrop
      }),
    [verifiedTips, activeProfile, weather, language, activeStageByCrop]
  );

  const reasonByTipId = useMemo(
    () => new Map(rankedTips.map((item) => [item.tip.id, item.matchReason])),
    [rankedTips]
  );

  const filteredTips = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rankedTips.filter(({ tip }) => {
      if (activeTab === 'saved' && !bookmarkedIds.includes(tip.id)) {
        return false;
      }
      if (selectedCategory !== 'all' && tip.category !== selectedCategory) {
        return false;
      }
      if (selectedCrop !== 'all' && !tip.crops.includes(selectedCrop)) {
        return false;
      }
      if (selectedStage !== 'auto' && !tip.stages.includes(selectedStage) && !tip.stages.includes('all')) {
        return false;
      }
      if (q) {
        const titleText = getTipText(tip.title, language).toLowerCase();
        const bodyText = getTipText(tip.body, language).toLowerCase();
        const whyText = getTipText(tip.whyItWorks, language).toLowerCase();
        const srcText = (tip.source?.name || '').toLowerCase();
        const catText = t(`tips.categories.${tip.category}`).toLowerCase();
        const cropsText = (tip.crops || []).join(' ').toLowerCase();
        const hit =
          titleText.includes(q) ||
          bodyText.includes(q) ||
          whyText.includes(q) ||
          srcText.includes(q) ||
          catText.includes(q) ||
          cropsText.includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [
    rankedTips,
    activeTab,
    bookmarkedIds,
    selectedCategory,
    selectedCrop,
    selectedStage,
    searchQuery,
    language,
    t
  ]);

  // Reset pagination when filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [activeTab, selectedCategory, selectedCrop, selectedStage, searchQuery]);

  const handleToggleBookmark = (tipId) => {
    setBookmarkedIds((prev) => {
      const next = prev.includes(tipId) ? prev.filter((id) => id !== tipId) : [...prev, tipId];
      saveBookmarkedTipIds(next);
      return next;
    });
  };

  const handleShuffleTip = () => {
    const currentId = heroTip?.id || tipOfTheDay?.id;
    const next = pickNextShuffleTip(verifiedTips, currentId);
    if (next) {
      setHeroTip(next);
      setIsShuffledHero(true);
    }
  };

  const activeHeroTip = isShuffledHero && heroTip ? heroTip : tipOfTheDay;
  const displayedList = filteredTips.slice(0, visibleCount);
  const cropLabels = CROP_LABEL_MAP[language] || CROP_LABEL_MAP.en;
  const curTemp = weather?.current?.temperature;
  const curHum = weather?.current?.humidity;
  const curRain = weather?.current?.rainProbability;
  const curWind = weather?.current?.windSpeed;

  const isDefaultUnfiltered =
    activeTab === 'all' &&
    selectedCategory === 'all' &&
    selectedCrop === 'all' &&
    selectedStage === 'auto' &&
    !searchQuery.trim();

  return (
    <div className="space-y-6">
      {/* Banner Header with unique tips hero WebP */}
      <section className="relative overflow-hidden rounded-2xl border border-gray-200 dark:border-[#26382D] bg-[#166534] text-white min-h-[175px] sm:min-h-[205px] flex items-end">
        {!bannerFailed && (
          <img
            src={TIPS_HERO_BANNER}
            alt={t('tips.bannerTitle')}
            width="800"
            height="500"
            loading="eager"
            decoding="async"
            onError={() => setBannerFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/25" />
        <div className="relative w-full p-5 sm:p-6 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-sm text-xs font-medium text-green-100">
              <Sprout className="w-3.5 h-3.5 text-[#22C55E]" aria-hidden="true" />
              <span>{t(`tips.seasonLabels.${currentSeason}`)}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white drop-shadow-sm">
              {t('tips.title')}
            </h1>
            <p className="text-xs sm:text-sm text-green-100 max-w-2xl">{t('tips.subtitle')}</p>
          </div>

          {/* Live weather & location pills */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/45 border border-white/15 backdrop-blur-sm">
              <Droplets className="w-3.5 h-3.5 text-[#22C55E]" aria-hidden="true" />
              {curHum ?? '--'}%
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/45 border border-white/15 backdrop-blur-sm">
              {curTemp ?? '--'}°C
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/45 border border-white/15 backdrop-blur-sm">
              <CloudLightning className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
              {curRain ?? 0}%
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/45 border border-white/15 backdrop-blur-sm">
              <Wind className="w-3.5 h-3.5 text-green-200" aria-hidden="true" />
              {curWind ?? '--'} km/h
            </span>
          </div>
        </div>
      </section>

      {/* Pinned Weather Alert Section when severe triggers activate */}
      {weatherAlertData.isActive && (
        <section
          aria-label={t('tips.weatherAlertHeading')}
          className="rounded-2xl border border-amber-300 dark:border-amber-700/70 bg-amber-50/90 dark:bg-amber-950/30 p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-bold text-base text-amber-950 dark:text-amber-100">
                {t('tips.weatherAlertHeading')}
              </h2>
              <p className="text-xs sm:text-sm text-amber-800 dark:text-amber-200/90">
                {t('tips.weatherAlertSub')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {weatherAlertData.alerts.map((alertTip) => (
              <div
                key={`pinned-${alertTip.id}`}
                className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-white dark:bg-[#17221B] p-3.5 flex gap-3 items-start"
              >
                <img
                  src={getTipImage(alertTip)}
                  alt={getTipText(alertTip.image?.alt, language)}
                  width="800"
                  height="500"
                  loading="eager"
                  className="w-20 h-14 rounded-lg object-cover shrink-0 bg-green-900"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="font-semibold text-sm text-[#1F2937] dark:text-white leading-snug">
                    {getTipText(alertTip.title, language)}
                  </h3>
                  <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                    {getTipText(alertTip.body, language)}
                  </p>
                  <a
                    href={alertTip.source?.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#166534] dark:text-green-400 hover:underline"
                  >
                    {t('tips.sourcePrefix')} {alertTip.source?.name}
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tip of the Day Hero Card + Shuffle action */}
      {isDefaultUnfiltered && activeHeroTip && (
        <section aria-label={t('tips.tipOfTheDay')} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-bold text-[#1F2937] dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#22C55E]" aria-hidden="true" />
              <span>{isShuffledHero ? t('tips.shuffledBadge') : t('tips.tipOfTheDay')}</span>
            </h2>
            <button
              type="button"
              onClick={handleShuffleTip}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-[#166534] hover:bg-[#14532D] text-white transition-colors"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>{t('tips.shuffleBtn')}</span>
            </button>
          </div>

          <TipCard
            tip={activeHeroTip}
            matchReason={reasonByTipId.get(activeHeroTip.id)}
            language={language}
            t={t}
            isSaved={bookmarkedIds.includes(activeHeroTip.id)}
            onToggleSave={handleToggleBookmark}
            isOnline={isOnline}
            isHero
            heroBadgeLabel={isShuffledHero ? t('tips.shuffledBadge') : t('tips.tipOfTheDay')}
          />
        </section>
      )}

      {/* Search, Tabs, Crop & Stage Filters */}
      <section className="rounded-2xl border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] p-4 space-y-4">
        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
          {/* Tabs: All vs Saved */}
          <div className="inline-flex rounded-xl p-1 bg-gray-100 dark:bg-[#0E1511] border border-gray-200 dark:border-[#26382D] self-start">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              aria-pressed={activeTab === 'all'}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                activeTab === 'all'
                  ? 'bg-[#22C55E] text-[#0E1511]'
                  : 'text-gray-600 dark:text-gray-300 hover:text-[#1F2937] dark:hover:text-white'
              }`}
            >
              {t('tips.tabsAll')} ({verifiedTips.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('saved')}
              aria-pressed={activeTab === 'saved'}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-1.5 ${
                activeTab === 'saved'
                  ? 'bg-[#22C55E] text-[#0E1511]'
                  : 'text-gray-600 dark:text-gray-300 hover:text-[#1F2937] dark:hover:text-white'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {t('tips.tabsSaved')} ({bookmarkedIds.length})
              </span>
            </button>
          </div>

          {/* Search box */}
          <div className="relative flex-1 md:max-w-sm">
            <Search
              className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('tips.searchPlaceholder')}
              aria-label={t('tips.searchPlaceholder')}
              className="w-full pl-9 pr-9 py-2 rounded-xl border border-gray-200 dark:border-[#26382D] bg-gray-50 dark:bg-[#0E1511] text-sm text-[#1F2937] dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#22C55E]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={t('tips.clearSearch')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Crop chips + Stage select */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t('tips.cropFilterLabel')}>
            {['all', 'rice', 'potato', 'ladyfinger'].map((cropKey) => {
              const active = selectedCrop === cropKey;
              return (
                <button
                  key={cropKey}
                  type="button"
                  onClick={() => setSelectedCrop(cropKey)}
                  aria-pressed={active}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-[#166534] border-[#166534] text-white dark:bg-[#22C55E] dark:border-[#22C55E] dark:text-[#0E1511]'
                      : 'bg-gray-50 dark:bg-[#0E1511] border-gray-200 dark:border-[#26382D] text-gray-700 dark:text-gray-300 hover:border-green-400'
                  }`}
                >
                  {cropLabels[cropKey]}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="tips-stage-select"
              className="text-xs font-medium text-gray-500 dark:text-gray-400 shrink-0"
            >
              {t('tips.stageFilterLabel')}:
            </label>
            <select
              id="tips-stage-select"
              value={selectedStage}
              onChange={(e) => setSelectedStage(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-gray-200 dark:border-[#26382D] bg-gray-50 dark:bg-[#0E1511] text-xs font-medium text-[#1F2937] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#22C55E]"
            >
              <option value="auto">{t('tips.stages.auto')}</option>
              <option value="seedling">{t('tips.stages.seedling')}</option>
              <option value="vegetative">{t('tips.stages.vegetative')}</option>
              <option value="flowering">{t('tips.stages.flowering')}</option>
              <option value="harvest">{t('tips.stages.harvest')}</option>
            </select>
          </div>
        </div>

        {/* Category filter chips */}
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap"
          role="group"
          aria-label={t('tips.title')}
        >
          {['all', ...TIP_CATEGORIES].map((cat) => {
            const active = selectedCategory === cat;
            const Icon = CATEGORY_ICON_MAP[cat];
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                aria-pressed={active}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-[#22C55E] border-[#22C55E] text-[#0E1511]'
                    : 'bg-white dark:bg-[#0E1511] border-gray-200 dark:border-[#26382D] text-gray-600 dark:text-gray-300 hover:border-green-400'
                }`}
              >
                {Icon && <Icon className="w-3.5 h-3.5" aria-hidden="true" />}
                <span>{t(`tips.categories.${cat}`)}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Personalized Grid or Skeleton / Empty */}
      {weatherLoading && !weather ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <TipCardSkeleton key={idx} />
          ))}
        </div>
      ) : displayedList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 dark:border-[#26382D] bg-white dark:bg-[#17221B] p-8 text-center space-y-2">
          <Scissors className="w-7 h-7 mx-auto text-gray-400" aria-hidden="true" />
          <h3 className="font-semibold text-base text-[#1F2937] dark:text-white">
            {activeTab === 'saved' ? t('tips.emptySaved') : t('tips.emptyTitle')}
          </h3>
          {activeTab !== 'saved' && (
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
              {t('tips.emptySubtitle')}
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayedList.map(({ tip, matchReason }) => (
              <TipCard
                key={tip.id}
                tip={tip}
                matchReason={matchReason}
                language={language}
                t={t}
                isSaved={bookmarkedIds.includes(tip.id)}
                onToggleSave={handleToggleBookmark}
                isOnline={isOnline}
              />
            ))}
          </div>

          <div className="flex flex-col items-center gap-2.5 pt-2">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {String(t('tips.showingCount'))
                .replace('{shown}', String(displayedList.length))
                .replace('{total}', String(filteredTips.length))}
            </p>
            {visibleCount < filteredTips.length && (
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#166534] hover:bg-[#14532D] text-white transition-colors"
              >
                {t('tips.loadMore')}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Footer KVK disclaimer */}
      <footer className="rounded-2xl border border-gray-200 dark:border-[#26382D] bg-green-50/70 dark:bg-[#17221B] p-4 text-xs text-gray-600 dark:text-gray-300 leading-relaxed flex items-start gap-2.5">
        <Landmark className="w-4 h-4 text-[#166534] dark:text-[#22C55E] shrink-0 mt-0.5" aria-hidden="true" />
        <p>{t('tips.disclaimer')}</p>
      </footer>
    </div>
  );
}
