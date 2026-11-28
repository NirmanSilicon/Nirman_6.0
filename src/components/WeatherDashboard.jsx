import {
  AlertCircle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudRain,
  Droplets,
  Eye,
  MapPin,
  RefreshCw,
  RotateCw,
  Sun,
  Thermometer,
  Wind
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { convertTemp, convertWind } from '../hooks/useWeather';
import { formatLocalizedDate } from '../utils/formatters';
import { DataSourceBadge } from './DataSourceBadge';
import { getConditionLabel, getWeatherTheme, WeatherIcon } from './WeatherIcon';

const WIND_DIRECTIONS_16 = [
  'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
  'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'
];

function getCardinalDirection16(deg = 0) {
  const normalized = (((Number(deg) || 0) % 360) + 360) % 360;
  return WIND_DIRECTIONS_16[Math.round(normalized / 22.5) % 16];
}

function getUvMeta(uvValue, t) {
  const uv = Number(uvValue) || 0;
  if (uv <= 2) {
    return { level: t('weather.uvLevels.low'), advice: t('weather.uvAdvice.low') };
  }
  if (uv <= 5) {
    return { level: t('weather.uvLevels.moderate'), advice: t('weather.uvAdvice.moderate') };
  }
  if (uv <= 7) {
    return { level: t('weather.uvLevels.high'), advice: t('weather.uvAdvice.high') };
  }
  if (uv <= 10) {
    return { level: t('weather.uvLevels.veryHigh'), advice: t('weather.uvAdvice.veryHigh') };
  }
  return { level: t('weather.uvLevels.extreme'), advice: t('weather.uvAdvice.extreme') };
}

function formatHourLabel(isoTimeStr) {
  if (!isoTimeStr || isoTimeStr.length < 16) return '--:--';
  return isoTimeStr.slice(11, 16);
}

function formatDayColumn(dateStr, language, idx, todayLabel) {
  const d = new Date(`${dateStr}T00:00:00`);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dateLabel = `${dd}/${mm}`;

  if (idx === 0) {
    return { weekday: todayLabel, dateLabel };
  }

  let weekday = '';
  if (language === 'or') {
    const orDays = ['ରବି', 'ସୋମ', 'ମଙ୍ଗଳ', 'ବୁଧ', 'ଗୁରୁ', 'ଶୁକ୍ର', 'ଶନି'];
    weekday = orDays[d.getDay()];
  } else {
    const locale = language === 'hi' ? 'hi-IN' : 'en-IN';
    try {
      weekday = new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(d);
    } catch {
      weekday = d.toDateString().slice(0, 3);
    }
  }
  return { weekday, dateLabel };
}

/**
 * Glass forecast panel with header scroll arrows and a right-edge fade mask.
 */
function ForecastScrollPanel({ icon: Icon, title, children }) {
  const scrollRef = useRef(null);

  const scrollByAmount = (delta) => {
    scrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <div className="weather-glass-panel">
      <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-white/15">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-200/90 min-w-0">
          <Icon className="w-4 h-4 text-[#4ADE80] shrink-0" aria-hidden="true" />
          <h3 className="truncate">{title}</h3>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => scrollByAmount(-220)}
            aria-label={`Scroll ${title} left`}
            className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-gray-100 transition-colors press-feedback"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount(220)}
            aria-label={`Scroll ${title} right`}
            className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-gray-100 transition-colors press-feedback"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory pb-1 pr-6 no-scrollbar"
        style={{
          maskImage: 'linear-gradient(to right, black 0%, black 90%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to right, black 0%, black 90%, transparent 100%)'
        }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Full Hanoi-style frosted-glass weather dashboard backed by Open-Meteo 10-day + hourly data.
 */
export function WeatherDashboard({
  weather,
  loading,
  error,
  selectedLocation,
  units,
  onToggleTempUnit,
  onToggleWindUnit,
  onRefresh
}) {
  const { language, t } = useLanguage();
  const cur = weather?.current;
  const hourly = weather?.hourly || [];
  const daily = weather?.daily || [];
  const isDay = cur?.isDay ?? true;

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

  const tempUnitLabel = `°${units.tempUnit}`;
  const windUnitLabel = units.windUnit === 'mph' ? 'mph' : 'km/h';

  const todayForecast = daily[0];
  const uvDisplay = isDay ? (todayForecast?.uvIndexMax ?? cur?.uvIndex ?? 0) : 0;
  const uvMeta = getUvMeta(uvDisplay, t);
  const uvPercent = Math.min(96, Math.max(4, (Number(uvDisplay) / 11) * 100));

  const windDir = Number(cur?.windDirection ?? 0);
  const windCardinal = getCardinalDirection16(windDir);

  const conditionText = cur ? getConditionLabel(cur.conditionKey, isDay, t) : '';
  const summaryText = cur
    ? t('weather.summaryTemplate')
        .replace('{{condition}}', conditionText.toLowerCase())
        .replace(
          '{{max}}',
          `${convertTemp(todayForecast?.max ?? cur.temperature, units.tempUnit)}${tempUnitLabel}`
        )
        .replace(
          '{{min}}',
          `${convertTemp(todayForecast?.min ?? cur.temperature, units.tempUnit)}${tempUnitLabel}`
        )
    : '';

  const dewPointDisplay = `${convertTemp(cur?.dewPoint ?? cur?.temperature, units.tempUnit)}`;

  return (
    <section
      id="full-weather-dashboard"
      className="relative overflow-hidden weather-glass-shell bg-[#0B1410] text-white p-4 sm:p-6 shadow-xl animate-fade-in-up"
      aria-label={t('weather.title')}
    >
      {/* Full-bleed weather-themed real-life photo (switches tint/photo for night when is_day = 0) */}
      {!imgFailed && (
        <img
          src={imgSrc}
          alt={conditionText || t('weather.title')}
          loading="eager"
          decoding="async"
          onError={handleImgError}
          className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-500 ${theme.imgClass || ''}`}
        />
      )}
      <div className={`absolute inset-0 bg-gradient-to-br ${theme.overlayClass} pointer-events-none`} />

      <div className="relative space-y-5">
        {/* Top Control Strip: Location Pill + Status + Units + Refresh */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[44px] rounded-full bg-black/45 backdrop-blur-md border border-white/15 text-sm font-medium text-white max-w-full">
            <MapPin className="w-4 h-4 text-[#22C55E] shrink-0" aria-hidden="true" />
            <span className="truncate">{selectedLocation.label}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(weather || error) && (
              <DataSourceBadge source={weather?.source} hasError={Boolean(error)} />
            )}

            {weather?.updatedAt && (
              <span className="px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/15 text-xs text-gray-100 hidden sm:inline">
                {t('weather.lastUpdated')}:{' '}
                {formatLocalizedDate(weather.updatedAt, language, {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </span>
            )}

            <button
              type="button"
              onClick={onToggleTempUnit}
              aria-label={`Toggle temperature unit (currently °${units.tempUnit})`}
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] px-3 rounded-xl bg-black/45 backdrop-blur-md border border-white/15 text-xs font-semibold text-white hover:bg-black/60 transition-colors press-feedback"
            >
              °{units.tempUnit}
            </button>

            <button
              type="button"
              onClick={onToggleWindUnit}
              aria-label={`Toggle wind speed unit (currently ${windUnitLabel})`}
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] px-3 rounded-xl bg-black/45 backdrop-blur-md border border-white/15 text-xs font-semibold text-white hover:bg-black/60 transition-colors press-feedback"
            >
              {windUnitLabel}
            </button>

            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label={t('weather.retryLiveBtn')}
              title={t('weather.retryLiveBtn')}
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl bg-black/45 backdrop-blur-md border border-white/15 text-[#4ADE80] hover:bg-black/60 transition-colors press-feedback disabled:opacity-60"
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* Loading Skeleton */}
        {loading && !cur ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5" aria-label={t('common.loading')}>
            <div className="lg:col-span-5 space-y-4">
              <div className="h-44 rounded-2xl bg-white/10 animate-pulse" />
              <div className="grid grid-cols-2 gap-3">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-28 rounded-2xl bg-white/10 animate-pulse" />
                ))}
              </div>
            </div>
            <div className="lg:col-span-7 space-y-4">
              <div className="h-36 rounded-2xl bg-white/10 animate-pulse" />
              <div className="h-36 rounded-2xl bg-white/10 animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="h-36 rounded-2xl bg-white/10 animate-pulse" />
                <div className="h-36 rounded-2xl bg-white/10 animate-pulse" />
              </div>
            </div>
          </div>
        ) : error && !cur ? (
          /* Error State with Retry Button */
          <div className="weather-glass-panel p-6 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-amber-400 mx-auto" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-white">{t('weather.errorTitle')}</h2>
              <p className="text-sm text-gray-200/85 max-w-md mx-auto">
                {t(error)}
              </p>
            </div>
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#22C55E] text-[#0E1511] font-semibold text-sm hover:bg-green-400 transition-colors press-feedback"
            >
              <RotateCw className="w-4 h-4" aria-hidden="true" />
              <span>{t('weather.retryBtn')}</span>
            </button>
          </div>
        ) : (
          /* Two-Column Hanoi-Style Frosted-Glass Dashboard */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* LEFT COLUMN: Top-aligned (align-content: start) so there is zero empty gap */}
            <div className="lg:col-span-5 grid grid-cols-1 content-start gap-4">
              <div className="weather-glass-panel space-y-3">
                <p className="text-6xl sm:text-7xl font-extralight tracking-tight text-white leading-none tabular-nums inline-flex items-start">
                  <span>{convertTemp(cur?.temperature, units.tempUnit)}</span>
                  <span className="text-2xl sm:text-3xl font-light text-gray-200/90 mt-1.5 ml-0.5">
                    {tempUnitLabel}
                  </span>
                </p>

                <div className="flex items-center gap-2">
                  <WeatherIcon conditionKey={cur?.conditionKey} isDay={isDay} className="w-6 h-6" />
                  <h2 className="text-xl sm:text-2xl font-semibold text-white">
                    {conditionText}
                  </h2>
                </div>

                <p className="text-sm text-gray-100/90 leading-relaxed">
                  {summaryText}
                </p>
              </div>

              {/* 2x2 Detail Tiles */}
              <div className="grid grid-cols-2 gap-3">
                {/* Feels Like */}
                <div className="weather-glass-tile p-3.5 sm:p-4 flex flex-col justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-300 border-b border-white/10 pb-1.5">
                    <Thermometer className="w-3.5 h-3.5 text-[#4ADE80]" aria-hidden="true" />
                    <span className="truncate">{t('weather.feelsLike')}</span>
                  </div>
                  <p className="text-2xl sm:text-3xl font-light text-white tabular-nums">
                    {convertTemp(cur?.feelsLike, units.tempUnit)}°
                  </p>
                  <p className="text-[11px] text-gray-300/85 leading-snug">
                    {t('weather.dewPointHelper').replace('{{temp}}', dewPointDisplay)}
                  </p>
                </div>

                {/* Precipitation */}
                <div className="weather-glass-tile p-3.5 sm:p-4 flex flex-col justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-300 border-b border-white/10 pb-1.5">
                    <CloudRain className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                    <span className="truncate">{t('weather.precipitation')}</span>
                  </div>
                  <p className="text-2xl sm:text-3xl font-light text-white tabular-nums">
                    {cur?.precipitation ?? 0} <span className="text-sm font-normal">mm</span>
                  </p>
                  <p className="text-[11px] text-gray-300/85 leading-snug">
                    {t('weather.rainChanceHelper').replace(
                      '{{prob}}',
                      String(cur?.rainProbability ?? 0)
                    )}
                  </p>
                </div>

                {/* Visibility */}
                <div className="weather-glass-tile p-3.5 sm:p-4 flex flex-col justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-300 border-b border-white/10 pb-1.5">
                    <Eye className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                    <span className="truncate">{t('weather.visibility')}</span>
                  </div>
                  <p className="text-2xl sm:text-3xl font-light text-white tabular-nums">
                    {cur?.visibilityKm ?? 10} <span className="text-sm font-normal">km</span>
                  </p>
                  <p className="text-[11px] text-gray-300/85 leading-snug">
                    {(cur?.visibilityKm ?? 10) >= 6
                      ? t('weather.visibilityClear')
                      : t('weather.visibilityReduced')}
                  </p>
                </div>

                {/* Humidity */}
                <div className="weather-glass-tile p-3.5 sm:p-4 flex flex-col justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-300 border-b border-white/10 pb-1.5">
                    <Droplets className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                    <span className="truncate">{t('weather.humidity')}</span>
                  </div>
                  <p className="text-2xl sm:text-3xl font-light text-white tabular-nums">
                    {cur?.humidity ?? 0}%
                  </p>
                  <p className="text-[11px] text-gray-300/85 leading-snug">
                    {(cur?.humidity ?? 0) >= 75
                      ? t('weather.humidityHigh')
                      : t('weather.humidityComfort')}
                  </p>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Hourly + 10-Day + UV & Wind */}
            <div className="lg:col-span-7 flex flex-col gap-4 min-w-0">
              {/* 1. HOURLY FORECAST */}
              <ForecastScrollPanel icon={Clock} title={t('weather.hourlyForecast')}>
                {hourly.map((hr) => (
                  <div
                    key={hr.time}
                    className={`min-w-[74px] snap-start rounded-2xl px-2.5 py-3 flex flex-col items-center justify-between gap-2 border transition-colors ${
                      hr.isNow
                        ? 'bg-[#22C55E]/20 border-[#22C55E]/70 text-white'
                        : 'bg-white/5 border-white/10 text-gray-100'
                    }`}
                  >
                    <span className="text-xs font-semibold">
                      {hr.isNow ? t('weather.now') : formatHourLabel(hr.time)}
                    </span>
                    <WeatherIcon
                      conditionKey={hr.conditionKey}
                      isDay={hr.isDay ?? true}
                      className="w-6 h-6"
                    />
                    <span className="text-sm font-semibold tabular-nums">
                      {convertTemp(hr.temperature, units.tempUnit)}°
                    </span>
                  </div>
                ))}
              </ForecastScrollPanel>

              {/* 2. 10-DAY FORECAST */}
              <ForecastScrollPanel icon={CalendarDays} title={t('weather.tenDayForecast')}>
                {daily.map((day, idx) => {
                  const { weekday, dateLabel } = formatDayColumn(
                    day.date,
                    language,
                    idx,
                    t('weather.today')
                  );
                  const isToday = idx === 0;
                  return (
                    <div
                      key={day.date}
                      className={`min-w-[84px] snap-start rounded-2xl px-2.5 py-3 flex flex-col items-center justify-between gap-1.5 border transition-colors ${
                        isToday
                          ? 'bg-[#22C55E]/20 border-[#22C55E]/70 text-white'
                          : 'bg-white/5 border-white/10 text-gray-100'
                      }`}
                    >
                      <span className="text-xs font-semibold truncate max-w-full">
                        {weekday}
                      </span>
                      <span className="text-[10px] text-gray-300/80 tabular-nums">
                        {dateLabel}
                      </span>
                      <WeatherIcon conditionKey={day.conditionKey} isDay className="w-6 h-6 my-0.5" />
                      <div className="text-xs font-semibold tabular-nums">
                        <span>{convertTemp(day.max, units.tempUnit)}°</span>
                        <span className="text-gray-300/70 ml-1 font-normal">
                          {convertTemp(day.min, units.tempUnit)}°
                        </span>
                      </div>
                    </div>
                  );
                })}
              </ForecastScrollPanel>

              {/* 3. BOTTOM ROW: UV INDEX + WIND COMPASS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* UV INDEX */}
                <div className="weather-glass-panel flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/15">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-200/90">
                      <Sun className="w-4 h-4 text-amber-300" aria-hidden="true" />
                      <h3>{t('weather.uvIndex')}</h3>
                    </div>
                    {isDay && (
                      <span className="text-[11px] font-medium text-gray-300/90">
                        {t('weather.todaysPeak')}
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline gap-2.5">
                    <span className="text-3xl font-light text-white tabular-nums">
                      {uvDisplay}
                    </span>
                    <span className="text-sm font-semibold text-[#86EFAC]">
                      {uvMeta.level}
                    </span>
                  </div>

                  <div className="relative h-2 rounded-full bg-gradient-to-r from-[#22c55e] via-[#eab308] via-[#f97316] to-[#a855f7]">
                    <span
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white border-2 border-[#0E1A12] shadow"
                      style={{ left: `${uvPercent}%` }}
                    />
                  </div>

                  <p className="text-xs text-gray-200/85 leading-relaxed">
                    {uvMeta.advice}
                  </p>
                </div>

                {/* WIND WITH 16-POINT COMPASS DIAL */}
                <div className="weather-glass-panel flex flex-col justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-200/90 pb-2 border-b border-white/15">
                    <Wind className="w-4 h-4 text-[#4ADE80]" aria-hidden="true" />
                    <h3>{t('weather.wind')}</h3>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="space-y-1.5 text-sm min-w-0">
                      <p className="text-2xl sm:text-3xl font-light text-white tabular-nums">
                        {convertWind(cur?.windSpeed, units.windUnit)}{' '}
                        <span className="text-xs font-normal text-gray-300">{windUnitLabel}</span>
                      </p>
                      <p className="text-xs text-gray-200/85">
                        {t('weather.gusts')}:{' '}
                        <span className="font-semibold text-white tabular-nums">
                          {convertWind(cur?.windGusts, units.windUnit)} {windUnitLabel}
                        </span>
                      </p>
                      <p className="text-xs text-gray-200/85">
                        {t('weather.direction')}:{' '}
                        <span className="font-semibold text-[#86EFAC] tabular-nums">
                          {windCardinal} ({windDir}°)
                        </span>
                      </p>
                    </div>

                    {/* SVG Compass Dial */}
                    <svg
                      viewBox="0 0 100 100"
                      className="w-24 h-24 shrink-0"
                      role="img"
                      aria-label={`${t('weather.wind')} ${windCardinal} ${windDir}°`}
                    >
                      <circle
                        cx="50"
                        cy="50"
                        r="44"
                        fill="rgba(255,255,255,0.04)"
                        stroke="rgba(255,255,255,0.22)"
                        strokeWidth="1.5"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="36"
                        fill="none"
                        stroke="rgba(255,255,255,0.12)"
                        strokeDasharray="2 4"
                        strokeWidth="1"
                      />
                      <text x="50" y="15" textAnchor="middle" fill="rgba(255,255,255,0.85)" fontSize="9" fontWeight="700">
                        N
                      </text>
                      <text x="88" y="53" textAnchor="middle" fill="rgba(255,255,255,0.65)" fontSize="8">
                        E
                      </text>
                      <text x="50" y="91" textAnchor="middle" fill="rgba(255,255,255,0.65)" fontSize="8">
                        S
                      </text>
                      <text x="12" y="53" textAnchor="middle" fill="rgba(255,255,255,0.65)" fontSize="8">
                        W
                      </text>

                      {/* Rotating needle */}
                      <g
                        style={{
                          transform: `rotate(${windDir}deg)`,
                          transformOrigin: '50px 50px',
                          transition: 'transform 0.5s ease-out'
                        }}
                      >
                        <polygon points="50,18 54,50 46,50" fill="#22C55E" />
                        <polygon points="50,82 53,50 47,50" fill="rgba(255,255,255,0.45)" />
                        <circle cx="50" cy="50" r="4" fill="#FFFFFF" />
                      </g>
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
