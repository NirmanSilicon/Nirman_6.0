import { AlertTriangle, CheckCircle2, LocateFixed, MapPin, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { WeatherDashboard } from '../components/WeatherDashboard';
import { useLanguage } from '../context/LanguageContext';
import { ODISHA_LOCATIONS } from '../data/locationsData';
import { useWeather } from '../hooks/useWeather';
import { generateWeatherAdvisories } from '../services/adviceEngine';

export function WeatherPage() {
  const { language, t } = useLanguage();
  const {
    weather,
    loading,
    error,
    noticeKey,
    gpsStatus,
    selectedLocation,
    units,
    toggleTempUnit,
    toggleWindUnit,
    selectPresetLocation,
    requestGpsLocation,
    refreshLiveWeather
  } = useWeather();

  const [refreshToast, setRefreshToast] = useState(false);

  useEffect(() => {
    if (!refreshToast) return;
    const id = setTimeout(() => setRefreshToast(false), 3000);
    return () => clearTimeout(id);
  }, [refreshToast]);

  const handleRefresh = () => {
    refreshLiveWeather();
    setRefreshToast(true);
  };

  const advisories = generateWeatherAdvisories(weather, language);

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header & Location Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 animate-fade-in-up">
        <div>
          <h1 className="text-2xl font-bold text-[#1F2937] dark:text-white">
            {t('weather.title')}
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
            {t('weather.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={requestGpsLocation}
            disabled={gpsStatus.loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold bg-[#166534] hover:bg-[#14532d] text-white dark:bg-[#22C55E] dark:hover:bg-green-400 dark:text-[#0E1511] disabled:opacity-60 transition-colors press-feedback"
          >
            <LocateFixed className="w-4 h-4" aria-hidden="true" />
            <span>{gpsStatus.loading ? t('weather.locating') : t('weather.useGps')}</span>
          </button>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl text-sm font-medium border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] hover:bg-green-50 dark:hover:bg-[#223328] transition-colors press-feedback disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{t('weather.retryLiveBtn')}</span>
          </button>
        </div>
      </div>

      {/* Refresh Toast */}
      {refreshToast && !loading && !error && (
        <div
          role="status"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-green-50 dark:bg-green-950/60 border border-green-200 dark:border-green-800 text-xs sm:text-sm font-medium text-[#166534] dark:text-green-300 animate-fade-in"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t('weather.refreshedToast')}</span>
        </div>
      )}

      {/* District Picker */}
      <div className="rounded-2xl border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in-up stagger-1">
        <div className="flex items-center gap-2 text-sm font-medium min-w-0">
          <MapPin className="w-4 h-4 text-[#166534] dark:text-green-400 shrink-0" aria-hidden="true" />
          <span className="truncate">{selectedLocation.label}</span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2">
          <label htmlFor="location-select" className="text-xs text-gray-600 dark:text-gray-300">
            {t('weather.selectLocation')}:
          </label>
          <select
            id="location-select"
            value={selectedLocation.isCustomGps ? '' : selectedLocation.id}
            onChange={(e) => selectPresetLocation(e.target.value)}
            className="min-h-[44px] rounded-xl border border-gray-300 dark:border-[#26382D] bg-white dark:bg-[#0E1511] px-3 py-2 text-sm"
          >
            {selectedLocation.isCustomGps && (
              <option value="">{selectedLocation.label}</option>
            )}
            {ODISHA_LOCATIONS.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name[language] || loc.name.en}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Notices / GPS errors */}
      {(noticeKey || gpsStatus.errorKey) && (
        <div
          role="status"
          className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-900 dark:text-amber-200 space-y-1"
        >
          {gpsStatus.errorKey && <p>{t(gpsStatus.errorKey)}</p>}
          {noticeKey && <p>{t(noticeKey)}</p>}
        </div>
      )}

      {/* Full Hanoi-Style Frosted-Glass Weather Dashboard */}
      <WeatherDashboard
        weather={weather}
        loading={loading}
        error={error}
        selectedLocation={selectedLocation}
        units={units}
        onToggleTempUnit={toggleTempUnit}
        onToggleWindUnit={toggleWindUnit}
        onRefresh={handleRefresh}
      />

      {/* Agricultural Advisories */}
      <section className="space-y-3 animate-fade-in-up stagger-3">
        <h2 className="text-lg font-bold text-[#1F2937] dark:text-white">
          {t('weather.advisoriesTitle')}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {advisories.map((adv) => (
            <div
              key={adv.id}
              className="rounded-xl border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] p-4 flex items-start gap-3 card-interactive"
            >
              {adv.level === 'good' ? (
                <CheckCircle2 className="w-5 h-5 text-[#22C55E] shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div>
                <h3 className="font-semibold text-sm text-[#1F2937] dark:text-white">
                  {adv.title}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">
                  {adv.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
