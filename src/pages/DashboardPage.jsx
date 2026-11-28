import {
  Bot,
  CheckCircle2,
  CloudSun,
  MapPin,
  Sparkles,
  Sprout,
  X
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CropIllustration, HERO_FARM_IMAGE } from '../components/CropIllustration';
import { getConditionLabel, WeatherIcon } from '../components/WeatherIcon';
import { WeatherSummaryCard } from '../components/WeatherSummaryCard';
import { useFarmer } from '../context/FarmerContext';
import { useLanguage } from '../context/LanguageContext';
import { CROP_IDS, CROPS_DATA } from '../data/cropsData';
import { convertTemp, useWeather } from '../hooks/useWeather';
import {
  DEFAULT_CROP_STAGE_KEY,
  generateTodaysFarmAdvice,
  getStagesForCrop
} from '../services/adviceEngine';
import { formatLocalizedDate, getFirstName } from '../utils/formatters';

function getTimeGreetingKey(date = new Date()) {
  const hour = date.getHours();
  if (hour >= 5 && hour <= 11) return 'dashboard.greetingMorning';
  if (hour >= 12 && hour <= 16) return 'dashboard.greetingAfternoon';
  if (hour >= 17 && hour <= 20) return 'dashboard.greetingEvening';
  return 'dashboard.greetingNight';
}

export function DashboardPage() {
  const { language, t } = useLanguage();
  const { activeProfile, updateProfile } = useFarmer();
  const { weather, loading, error, units, toggleTempUnit, refreshLiveWeather } = useWeather();

  const visibleCropIds =
    activeProfile.crops && activeProfile.crops.length > 0
      ? activeProfile.crops.filter((id) => CROP_IDS.includes(id)).slice(0, 3)
      : CROP_IDS;

  const [focusedCropId, setFocusedCropId] = useState(null);
  const [stageByCrop, setStageByCrop] = useState(() => {
    try {
      const saved = localStorage.getItem('farmsaathi_stage_by_crop_v1');
      if (saved) {
        return { ...DEFAULT_CROP_STAGE_KEY, ...JSON.parse(saved) };
      }
    } catch {
      // Ignore storage error
    }
    return { ...DEFAULT_CROP_STAGE_KEY };
  });

  useEffect(() => {
    try {
      localStorage.setItem('farmsaathi_stage_by_crop_v1', JSON.stringify(stageByCrop));
    } catch {
      // Ignore storage error
    }
  }, [stageByCrop]);
  const [showAddCrop, setShowAddCrop] = useState(false);
  const [refreshToast, setRefreshToast] = useState(false);
  const [heroError, setHeroError] = useState(false);

  const effectiveFocusedCrop =
    focusedCropId && visibleCropIds.includes(focusedCropId) ? focusedCropId : null;
  const activeStageOverride = effectiveFocusedCrop ? stageByCrop[effectiveFocusedCrop] : null;

  const advice = generateTodaysFarmAdvice({
    weather,
    selectedCrops: visibleCropIds,
    language,
    focusedCropId: effectiveFocusedCrop,
    growthStage: activeStageOverride || stageByCrop[visibleCropIds[0]]
  });

  const activeCropStages = getStagesForCrop(advice.cropId);

  const firstName = getFirstName(activeProfile.fullName);
  const locationText = `${activeProfile.village}, ${activeProfile.state}`;
  const todayLabel = formatLocalizedDate(new Date(), language);
  const greetingText = t(getTimeGreetingKey());

  useEffect(() => {
    if (!refreshToast) return;
    const id = setTimeout(() => setRefreshToast(false), 3000);
    return () => clearTimeout(id);
  }, [refreshToast]);

  const handleManualRefresh = () => {
    refreshLiveWeather();
    setRefreshToast(true);
  };

  const handleSelectCrop = (cropId) => {
    setFocusedCropId(cropId);
  };

  const handleSelectStage = (stageKey) => {
    setFocusedCropId(advice.cropId);
    setStageByCrop((prev) => ({ ...prev, [advice.cropId]: stageKey }));
  };

  const handleToggleProfileCrop = (cropId) => {
    const exists = visibleCropIds.includes(cropId);
    if (exists && visibleCropIds.length === 1) return;
    const nextCrops = exists
      ? visibleCropIds.filter((id) => id !== cropId)
      : [...visibleCropIds, cropId];
    updateProfile({ crops: nextCrops });
    if (!exists) {
      setFocusedCropId(cropId);
    } else if (focusedCropId === cropId) {
      setFocusedCropId(nextCrops[0]);
    }
  };

  const cur = weather?.current;
  const isDay = cur?.isDay ?? true;

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Refresh Toast Feedback */}
      {refreshToast && !loading && !error && (
        <div
          role="status"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-green-50 dark:bg-green-950/60 border border-green-200 dark:border-green-800 text-xs sm:text-sm font-medium text-[#166534] dark:text-green-300 animate-fade-in"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t('dashboard.weatherRefreshed')}</span>
        </div>
      )}

      {/* A. Welcome Header with Real Farm Backdrop */}
      <section className="relative overflow-hidden rounded-2xl border border-gray-200 dark:border-[#26382D] bg-[#166534] text-white animate-fade-in-up">
        {!heroError && (
          <img
            src={HERO_FARM_IMAGE}
            alt=""
            aria-hidden="true"
            loading="eager"
            onError={() => setHeroError(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0E1511]/90 via-[#13291B]/80 to-[#0E1511]/65" />

        <div className="relative p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold text-white leading-tight">
              {greetingText}, {firstName}!
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-green-100">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-4 h-4 text-[#22C55E]" aria-hidden="true" />
                {locationText}
              </span>
              <span>{todayLabel}</span>
              <span>
                {t('dashboard.farmSummary')}: {activeProfile.farmSize} {t('common.acres')}
              </span>
            </div>
          </div>

          {loading && !cur ? (
            <div className="h-14 w-36 rounded-xl bg-white/15 animate-pulse self-start sm:self-auto" />
          ) : (
            cur && (
              <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-xl bg-black/35 backdrop-blur-sm border border-white/15 self-start sm:self-auto">
                <WeatherIcon conditionKey={cur.conditionKey} isDay={isDay} className="w-7 h-7" />
                <div>
                  <p className="text-lg font-bold text-white leading-none tabular-nums">
                    {convertTemp(cur.temperature, units.tempUnit)}°{units.tempUnit}
                  </p>
                  <p className="text-xs text-green-100 mt-0.5">
                    {getConditionLabel(cur.conditionKey, isDay, t)}
                  </p>
                </div>
              </div>
            )
          )}
        </div>
      </section>

      {/* B. Compact Weather Summary Card + C. Today's Farm Advice */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <WeatherSummaryCard
          weather={weather}
          loading={loading}
          error={error}
          units={units}
          onToggleTempUnit={toggleTempUnit}
          onRefresh={handleManualRefresh}
          forecastTo="/weather"
        />

        {/* Today's Farm Advice with Per-Crop Stage Switcher */}
        <section className="lg:col-span-7 rounded-2xl border-2 border-[#166534]/25 dark:border-[#22C55E]/35 bg-white dark:bg-[#17221B] p-5 flex flex-col justify-between gap-3.5 animate-fade-in-up stagger-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-green-100 dark:bg-green-900/50 flex items-center justify-center text-[#166534] dark:text-green-400">
                <Sparkles className="w-4 h-4" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-bold text-[#1F2937] dark:text-white">
                {t('dashboard.adviceTitle')}
              </h2>
            </div>

            <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-[#166534] dark:bg-green-900/40 dark:text-green-300">
              {advice.cropName} • {advice.stageName}
            </span>
          </div>

          <div className="space-y-2.5">
            {/* Crop Selector Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 shrink-0 mr-1">
                {t('dashboard.focusCrop')}:
              </span>
              {visibleCropIds.map((id) => {
                const crop = CROPS_DATA[id];
                const isSelected = advice.cropId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectCrop(id)}
                    aria-pressed={isSelected}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors press-feedback ${
                      isSelected
                        ? 'border-[#166534] bg-[#166534] text-white dark:border-[#22C55E] dark:bg-[#22C55E] dark:text-[#0E1511]'
                        : 'border-gray-200 dark:border-[#26382D] bg-[#F8FAF7] dark:bg-[#111914] text-gray-700 dark:text-gray-300 hover:border-[#166534]'
                    }`}
                  >
                    <span>{crop.emoji}</span>
                    <span>{crop.shortName[language] || crop.shortName.en}</span>
                  </button>
                );
              })}
            </div>

            {/* Per-Crop Stage Selector Chips (matching green active style) */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 shrink-0 mr-1">
                {t('dashboard.growthStageLabel')}:
              </span>
              {activeCropStages.map((stage) => {
                const isStageSelected = advice.stageKey === stage.key;
                const stageLabel = stage.label[language] || stage.label.en;
                return (
                  <button
                    key={stage.key}
                    type="button"
                    onClick={() => handleSelectStage(stage.key)}
                    aria-pressed={isStageSelected}
                    className={`px-3 py-1.5 min-h-[36px] rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors press-feedback ${
                      isStageSelected
                        ? 'border-[#166534] bg-[#166534] text-white dark:border-[#22C55E] dark:bg-[#22C55E] dark:text-[#0E1511]'
                        : 'border-gray-200 dark:border-[#26382D] bg-[#F8FAF7] dark:bg-[#111914] text-gray-700 dark:text-gray-300 hover:border-[#166534]'
                    }`}
                  >
                    {stageLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-base sm:text-lg font-semibold text-[#1F2937] dark:text-white leading-snug">
            {advice.headline}
          </p>

          <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
            <span className="font-semibold text-[#166534] dark:text-green-400">
              {t('dashboard.adviceWhy')}:{' '}
            </span>
            {advice.explanation}
          </p>

          <div className="pt-2 border-t border-gray-100 dark:border-[#26382D] flex flex-col gap-1 text-xs text-gray-500 dark:text-gray-400">
            <p>{t('dashboard.adviceDisclaimer')}</p>
          </div>
        </section>
      </div>

      {/* D. My Crops (Synced active state + wrapped stage text + "+ Add Crop" card) */}
      <section className="space-y-3 animate-fade-in-up stagger-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#1F2937] dark:text-white">
            {t('dashboard.myCropsTitle')}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {visibleCropIds.map((cropId) => {
            const crop = CROPS_DATA[cropId];
            const isActive = advice.cropId === cropId;
            const cropStages = getStagesForCrop(cropId);
            const currentStageKey = stageByCrop[cropId] || DEFAULT_CROP_STAGE_KEY[cropId];
            const stageObj = cropStages.find((s) => s.key === currentStageKey);
            const stageLabel =
              stageObj?.label?.[language] ||
              stageObj?.label?.en ||
              crop.growthStage[language] ||
              crop.growthStage.en;
            const fullStageText = crop.growthStage[language] || crop.growthStage.en;

            return (
              <div
                key={cropId}
                role="button"
                tabIndex={0}
                onClick={() => handleSelectCrop(cropId)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectCrop(cropId);
                  }
                }}
                aria-pressed={isActive}
                className={`rounded-2xl p-4 flex items-center justify-between gap-3 cursor-pointer text-left transition-all card-interactive ${
                  isActive
                    ? 'border-2 border-[#166534] dark:border-[#22C55E] bg-green-50/70 dark:bg-green-950/30 shadow-sm'
                    : 'border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <CropIllustration cropId={cropId} className="w-14 h-14 shrink-0" />
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="font-bold text-base text-[#1F2937] dark:text-white leading-tight">
                        {crop.shortName[language] || crop.shortName.en}
                      </h3>
                      {isActive && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-[#166534] text-white dark:bg-[#22C55E] dark:text-[#0E1511]">
                          {t('dashboard.activeBadge')}
                        </span>
                      )}
                    </div>
                    <p
                      title={fullStageText}
                      className="text-xs text-gray-600 dark:text-gray-300 leading-snug line-clamp-2 break-words"
                    >
                      {stageLabel}
                    </p>
                  </div>
                </div>

                <Link
                  to={`/crops/${cropId}`}
                  onClick={(e) => e.stopPropagation()}
                  className="shrink-0 inline-flex items-center justify-center px-3 min-h-[44px] rounded-xl text-xs font-semibold bg-green-50 text-[#166534] hover:bg-green-100 dark:bg-green-900/40 dark:text-green-300 dark:hover:bg-green-900/60 transition-colors press-feedback"
                >
                  {t('common.viewDetails')}
                </Link>
              </div>
            );
          })}

          {/* + Add Crop Card */}
          <button
            type="button"
            onClick={() => setShowAddCrop((prev) => !prev)}
            aria-expanded={showAddCrop}
            className="rounded-2xl border-2 border-dashed border-gray-300 dark:border-[#26382D] bg-white/60 dark:bg-[#17221B]/60 hover:border-[#166534] dark:hover:border-[#22C55E] p-4 min-h-[88px] flex items-center justify-center gap-3 text-left transition-colors press-feedback"
          >
            <div className="w-10 h-10 rounded-xl bg-green-100 dark:bg-green-900/40 text-[#166534] dark:text-[#22C55E] flex items-center justify-center shrink-0">
              <Sprout className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-sm text-[#166534] dark:text-green-300">
                + {t('dashboard.addCrop')}
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400 leading-snug line-clamp-2">
                {t('dashboard.addCropHint')}
              </p>
            </div>
          </button>
        </div>

        {/* Inline Crop Manager Popover when + Add Crop is clicked */}
        {showAddCrop && (
          <div className="rounded-2xl border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] p-4 space-y-3 animate-fade-in">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-[#1F2937] dark:text-white">
                {t('dashboard.manageCropsTitle')}
              </p>
              <button
                type="button"
                onClick={() => setShowAddCrop(false)}
                aria-label={t('common.cancel')}
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg hover:bg-gray-100 dark:hover:bg-[#223328]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {CROP_IDS.map((id) => {
                const crop = CROPS_DATA[id];
                const selected = visibleCropIds.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleToggleProfileCrop(id)}
                    aria-pressed={selected}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 min-h-[44px] rounded-xl border text-sm font-semibold transition-colors press-feedback ${
                      selected
                        ? 'border-[#166534] bg-[#166534] text-white dark:border-[#22C55E] dark:bg-[#22C55E] dark:text-[#0E1511]'
                        : 'border-gray-200 dark:border-[#26382D] bg-[#F8FAF7] dark:bg-[#111914] text-gray-700 dark:text-gray-200'
                    }`}
                  >
                    <span>{crop.emoji}</span>
                    <span>{crop.shortName[language] || crop.shortName.en}</span>
                  </button>
                );
              })}

              <Link
                to="/profile"
                className="ml-auto inline-flex items-center px-3 py-2 min-h-[44px] text-xs font-semibold text-[#166534] dark:text-green-400 hover:underline"
              >
                {t('profile.editProfile')} →
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* E. Quick Actions */}
      <section className="space-y-3 animate-fade-in-up stagger-4">
        <h2 className="text-lg font-bold text-[#1F2937] dark:text-white">
          {t('dashboard.quickActionsTitle')}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Link
            to="/assistant"
            className="flex items-center justify-center gap-2.5 py-3.5 px-4 min-h-[48px] rounded-xl font-semibold text-base bg-[#166534] hover:bg-[#14532d] text-white dark:bg-[#22C55E] dark:hover:bg-green-400 dark:text-[#0E1511] transition-all press-feedback shadow-sm"
          >
            <Bot className="w-5 h-5" aria-hidden="true" />
            <span>{t('dashboard.actionAskAi')}</span>
          </Link>

          <Link
            to="/weather"
            className="flex items-center justify-center gap-2.5 py-3.5 px-4 min-h-[48px] rounded-xl font-semibold text-base border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] text-[#1F2937] dark:text-white hover:bg-green-50 dark:hover:bg-[#1E2B22] transition-all press-feedback"
          >
            <CloudSun className="w-5 h-5 text-[#166534] dark:text-green-400" aria-hidden="true" />
            <span>{t('dashboard.actionCheckWeather')}</span>
          </Link>

          <Link
            to="/crops"
            className="flex items-center justify-center gap-2.5 py-3.5 px-4 min-h-[48px] rounded-xl font-semibold text-base border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] text-[#1F2937] dark:text-white hover:bg-green-50 dark:hover:bg-[#1E2B22] transition-all press-feedback"
          >
            <Sprout className="w-5 h-5 text-[#166534] dark:text-green-400" aria-hidden="true" />
            <span>{t('dashboard.actionViewCrops')}</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
