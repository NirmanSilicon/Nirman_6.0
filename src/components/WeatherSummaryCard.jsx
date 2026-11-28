import { ArrowRight, CloudRain, Droplets, RefreshCw, RotateCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { convertTemp, convertWind } from '../hooks/useWeather';
import { formatLocalizedDate } from '../utils/formatters';
import { DataSourceBadge } from './DataSourceBadge';
import { getConditionLabel, getWeatherTheme, WeatherIcon } from './WeatherIcon';

/**
 * Compact Weather Summary card for the main Dashboard.
 * Displays live Open-Meteo metrics over a weather-reactive real-life photo backdrop
 * and links to the full 10-day / 24-hour frosted-glass WeatherDashboard.
 */
export function WeatherSummaryCard({
  weather,
  loading,
  error,
  units,
  onToggleTempUnit,
  onRefresh,
  forecastTo = '/weather'
}) {
  const { language, t } = useLanguage();
  const cur = weather?.current;
  const isDay = cur?.isDay ?? true;
  const uvDisplay = isDay ? (weather?.daily?.[0]?.uvIndexMax ?? cur?.uvIndex ?? 0) : 0;
  const windUnitLabel = units.windUnit === 'mph' ? 'mph' : 'km/h';
  const theme = getWeatherTheme(cur?.conditionKey, isDay);
  const [imgSrc, setImgSrc] = useState(theme.image);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgSrc(theme.image);
    setImgFailed(false);
  }, [theme.image]);

  const handleImgError = () => {
    if (imgSrc !== theme.fallbackImage) {
      setImgSrc(theme.fallbackImage);
    } else {
      setImgFailed(true);
    }
  };

  return (
    <section
      className="lg:col-span-5 relative overflow-hidden weather-glass-shell bg-[#102016] text-white p-4 sm:p-5 flex flex-col justify-between gap-4 animate-fade-in-up stagger-1 card-interactive"
      aria-label={t('dashboard.weatherTitle')}
    >
      {/* Dynamic real-life weather background photo */}
      {!imgFailed && (
        <img
          src={imgSrc}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          onError={handleImgError}
          className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-500 ${theme.imgClass || ''}`}
        />
      )}
      <div className={`absolute inset-0 bg-gradient-to-br ${theme.overlayClass} pointer-events-none`} />

      {/* Header row (wraps cleanly without overlapping controls) */}
      <div className="relative flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-white drop-shadow-sm whitespace-nowrap">
            {t('dashboard.weatherTitle')}
          </h2>
          {cur && (
            <p className="text-xs text-green-100 flex items-center gap-1.5 mt-0.5">
              <WeatherIcon conditionKey={cur.conditionKey} isDay={isDay} className="w-3.5 h-3.5 shrink-0" />
              <span>{getConditionLabel(cur.conditionKey, isDay, t)}</span>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {(weather || error) && (
            <DataSourceBadge source={weather?.source} hasError={Boolean(error)} />
          )}

          <button
            type="button"
            onClick={onToggleTempUnit}
            aria-label={`Switch temperature unit (currently °${units.tempUnit})`}
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] px-2.5 rounded-xl border border-white/20 bg-black/45 backdrop-blur-sm text-xs font-semibold text-white hover:bg-black/60 transition-colors press-feedback"
          >
            °{units.tempUnit}
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label={t('dashboard.refreshWeather')}
            title={t('dashboard.refreshWeather')}
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl border border-white/20 bg-black/45 backdrop-blur-sm hover:bg-black/60 transition-colors press-feedback disabled:opacity-60"
          >
            <RefreshCw
              className={`w-4 h-4 text-[#4ADE80] ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Body: Skeleton, Error Retry, or 3 Stat Tiles */}
      {loading && !cur ? (
        <div className="relative grid grid-cols-3 gap-2.5" aria-label={t('common.loading')}>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-20 rounded-2xl bg-white/15 animate-pulse border border-white/15"
            />
          ))}
        </div>
      ) : error && !cur ? (
        <div className="relative weather-glass-tile p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-amber-100">{t(error)}</p>
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl bg-[#22C55E] text-[#0E1511] text-xs font-semibold shrink-0 press-feedback"
          >
            <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('weather.retryBtn')}</span>
          </button>
        </div>
      ) : (
        <div className="relative space-y-2">
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <div className="weather-glass-tile p-2.5 sm:p-3 flex flex-col justify-between">
              <p className="text-[11px] sm:text-xs text-gray-200 leading-tight">
                {t('dashboard.temperature')}
              </p>
              <p className="text-lg sm:text-xl font-bold text-white mt-1.5 tabular-nums">
                {convertTemp(cur?.temperature, units.tempUnit)}°{units.tempUnit}
              </p>
            </div>

            <div className="weather-glass-tile p-2.5 sm:p-3 flex flex-col justify-between">
              <p className="text-[11px] sm:text-xs text-gray-200 flex items-center gap-1 leading-tight">
                <Droplets className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                <span>{t('dashboard.humidity')}</span>
              </p>
              <p className="text-lg sm:text-xl font-bold text-white mt-1.5 tabular-nums">
                {cur?.humidity}%
              </p>
            </div>

            <div className="weather-glass-tile p-2.5 sm:p-3 flex flex-col justify-between">
              <p className="text-[11px] sm:text-xs text-gray-200 flex items-center gap-1 leading-tight">
                <CloudRain className="w-3.5 h-3.5 text-blue-400 shrink-0" aria-hidden="true" />
                <span>{t('dashboard.rainProb')}</span>
              </p>
              <p className="text-lg sm:text-xl font-bold text-white mt-1.5 tabular-nums">
                {cur?.rainProbability}%
              </p>
            </div>
          </div>

          <p className="px-1 text-xs font-medium text-gray-200/90 tabular-nums">
            {t('weather.wind')} {convertWind(cur?.windSpeed, units.windUnit)} {windUnitLabel} ·{' '}
            {t('weather.uvShort')} {uvDisplay}
          </p>
        </div>
      )}

      {/* Footer row with high-contrast dark pill */}
      <div className="relative flex flex-wrap items-center justify-between gap-2 pt-1">
        <Link
          to={forecastTo}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded-xl bg-black/45 backdrop-blur-sm border border-white/15 text-xs sm:text-sm font-semibold text-[#86EFAC] hover:bg-black/60 press-feedback"
        >
          <span>{t('dashboard.viewFullForecast')}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>

        {weather?.updatedAt && (
          <p className="px-2.5 py-1 rounded-lg bg-black/40 backdrop-blur-sm text-[11px] text-gray-100">
            {t('weather.lastUpdated')}:{' '}
            {formatLocalizedDate(weather.updatedAt, language, {
              hour: '2-digit',
              minute: '2-digit'
            })}
          </p>
        )}
      </div>
    </section>
  );
}
