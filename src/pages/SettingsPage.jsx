import { CheckCircle2, RotateCcw, Wifi, WifiOff } from 'lucide-react';
import { useState } from 'react';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ThemeToggle } from '../components/ThemeToggle';
import { useFarmer } from '../context/FarmerContext';
import { useLanguage } from '../context/LanguageContext';
import { useWeather } from '../hooks/useWeather';

export function SettingsPage() {
  const { t } = useLanguage();
  const { isOnline, resetAllLocalData } = useFarmer();
  const { units, toggleTempUnit, toggleWindUnit } = useWeather();
  const [clearedMsg, setClearedMsg] = useState('');

  const handleClear = () => {
    if (window.confirm(t('settings.clearStorageConfirm'))) {
      resetAllLocalData();
      setClearedMsg(t('settings.clearedSuccess'));
    }
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-[#1F2937] dark:text-white">
          {t('settings.title')}
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
          {t('settings.subtitle')}
        </p>
      </div>

      {clearedMsg && (
        <div
          role="status"
          className="flex items-center gap-2 p-3.5 rounded-xl bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-900 text-sm text-[#166534] dark:text-green-300"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{clearedMsg}</span>
        </div>
      )}

      {/* Language */}
      <section className="rounded-2xl border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-bold text-base text-[#1F2937] dark:text-white">
            {t('settings.languageSection')}
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-300 mt-0.5">
            {t('settings.languageDesc')}
          </p>
        </div>
        <LanguageSwitcher />
      </section>

      {/* Theme */}
      <section className="rounded-2xl border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-bold text-base text-[#1F2937] dark:text-white">
            {t('settings.themeSection')}
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-300 mt-0.5">
            {t('settings.themeDesc')}
          </p>
        </div>
        <ThemeToggle showLabel />
      </section>

      {/* Weather Units */}
      <section className="rounded-2xl border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] p-5 space-y-3">
        <div>
          <h2 className="font-bold text-base text-[#1F2937] dark:text-white">
            {t('settings.weatherSection')}
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-300 mt-0.5">
            {t('common.liveDataNote')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={toggleTempUnit}
            className="p-3 min-h-[44px] rounded-xl border border-gray-200 dark:border-[#26382D] bg-[#F8FAF7] dark:bg-[#111914] text-left text-sm font-medium flex items-center justify-between press-feedback"
          >
            <span>{t('dashboard.temperature')}</span>
            <span className="px-2.5 py-0.5 rounded-lg bg-[#166534] text-white dark:bg-[#22C55E] dark:text-[#0E1511] text-xs font-bold">
              °{units.tempUnit}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleWindUnit}
            className="p-3 min-h-[44px] rounded-xl border border-gray-200 dark:border-[#26382D] bg-[#F8FAF7] dark:bg-[#111914] text-left text-sm font-medium flex items-center justify-between press-feedback"
          >
            <span>{t('weather.windSpeed')}</span>
            <span className="px-2.5 py-0.5 rounded-lg bg-[#166534] text-white dark:bg-[#22C55E] dark:text-[#0E1511] text-xs font-bold">
              {units.windUnit === 'mph' ? 'mph' : 'km/h'}
            </span>
          </button>
        </div>
      </section>

      {/* Offline & Storage */}
      <section className="rounded-2xl border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-base text-[#1F2937] dark:text-white">
            {t('settings.offlineSection')}
          </h2>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
              isOnline
                ? 'bg-green-100 text-[#166534] dark:bg-green-900/40 dark:text-green-300'
                : 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200'
            }`}
          >
            {isOnline ? (
              <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{isOnline ? t('common.onlineBadge') : t('common.offlineBadge')}</span>
          </span>
        </div>

        <button
          type="button"
          onClick={handleClear}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-medium border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 press-feedback"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>{t('settings.clearStorage')}</span>
        </button>
      </section>

      {/* About */}
      <section className="rounded-2xl border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] p-5 space-y-2">
        <h2 className="font-bold text-base text-[#1F2937] dark:text-white">
          {t('settings.aboutSection')}
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
          {t('settings.aboutText')}
        </p>
      </section>
    </div>
  );
}
