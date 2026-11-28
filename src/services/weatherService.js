/**
 * Default city/farm coordinates used when geolocation is unavailable or not set.
 * Update lat, lon, and label here to change the default weather location.
 */
export const DEFAULT_WEATHER_LOCATION = {
  id: 'bhubaneswar',
  label: 'Bhubaneswar, Odisha',
  lat: 20.2961,
  lon: 85.8245
};

const WEATHER_CACHE_KEY = 'farmsaathi_weather_cache_v3';
export const WEATHER_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

/**
 * Maps Open-Meteo WMO weather interpretation codes to standardized condition keys.
 */
export function mapWmoCodeToConditionKey(code) {
  if (code === 0) return 'clear';
  if (code === 1 || code === 2) return 'partlyCloudy';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if ((code >= 61 && code <= 65) || (code >= 80 && code <= 81)) return 'rain';
  if (code === 66 || code === 67 || code === 82) return 'heavyRain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'thunderstorm';
  return 'partlyCloudy';
}

function getCacheKeyForCoords(lat, lon) {
  return `${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`;
}

export function getCachedWeather({ lat, lon, allowExpired = false } = {}) {
  try {
    const raw = localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.data || !parsed.timestamp) return null;

    if (lat !== undefined && lon !== undefined) {
      const targetKey = getCacheKeyForCoords(lat, lon);
      if (parsed.coordKey && parsed.coordKey !== targetKey) {
        return null;
      }
    }

    const age = Date.now() - parsed.timestamp;
    if (!allowExpired && age > WEATHER_CACHE_TTL_MS) {
      return null;
    }

    return {
      ...parsed.data,
      source: 'cached',
      cacheAgeMs: age
    };
  } catch {
    return null;
  }
}

function saveCachedWeather(lat, lon, data) {
  try {
    localStorage.setItem(
      WEATHER_CACHE_KEY,
      JSON.stringify({
        coordKey: getCacheKeyForCoords(lat, lon),
        timestamp: Date.now(),
        data
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Fetches live 10-day + hourly + detailed current weather from Open-Meteo (no API key required).
 */
export async function fetchOpenMeteoWeather({
  lat = DEFAULT_WEATHER_LOCATION.lat,
  lon = DEFAULT_WEATHER_LOCATION.lon,
  locationLabel = DEFAULT_WEATHER_LOCATION.label
} = {}) {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'precipitation',
      'weather_code',
      'is_day',
      'uv_index',
      'wind_speed_10m',
      'wind_gusts_10m',
      'wind_direction_10m',
      'dew_point_2m'
    ].join(','),
    hourly: [
      'temperature_2m',
      'weather_code',
      'is_day',
      'precipitation_probability',
      'visibility'
    ].join(','),
    daily: [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'precipitation_sum',
      'precipitation_probability_max',
      'uv_index_max'
    ].join(','),
    forecast_days: '10',
    timezone: 'auto'
  });

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?${params.toString()}`,
      { signal: controller.signal }
    );
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Open-Meteo API responded with status ${response.status}`);
    }

    const json = await response.json();
    const cur = json.current || {};
    const hourly = json.hourly || {};
    const daily = json.daily || {};

    // Build 10-day forecast array
    const dailyTimes = daily.time || [];
    const forecastDays = dailyTimes.slice(0, 10).map((date, i) => ({
      date,
      max: Math.round(daily.temperature_2m_max?.[i] ?? 0),
      min: Math.round(daily.temperature_2m_min?.[i] ?? 0),
      rainProb: Math.round(daily.precipitation_probability_max?.[i] ?? 0),
      precipitationSum: Number((daily.precipitation_sum?.[i] ?? 0).toFixed(1)),
      uvIndexMax: Number((daily.uv_index_max?.[i] ?? 0).toFixed(1)),
      conditionKey: mapWmoCodeToConditionKey(daily.weather_code?.[i] ?? 1)
    }));

    // Build next 24 hours slice aligned to current API time
    const hourlyTimes = hourly.time || [];
    const currentApiTimePrefix = String(cur.time || '').slice(0, 13);
    let startIdx = hourlyTimes.findIndex((t) => t.startsWith(currentApiTimePrefix));
    if (startIdx < 0) startIdx = 0;

    const hourlySlice = hourlyTimes.slice(startIdx, startIdx + 24).map((timeStr, idx) => ({
      time: timeStr,
      isNow: idx === 0,
      isDay: (hourly.is_day?.[startIdx + idx] ?? cur.is_day ?? 1) === 1,
      temperature: Math.round(hourly.temperature_2m?.[startIdx + idx] ?? cur.temperature_2m ?? 0),
      rainProb: Math.round(hourly.precipitation_probability?.[startIdx + idx] ?? 0),
      visibilityKm: Number(((hourly.visibility?.[startIdx + idx] ?? 10000) / 1000).toFixed(1)),
      conditionKey: mapWmoCodeToConditionKey(hourly.weather_code?.[startIdx + idx] ?? cur.weather_code ?? 1)
    }));

    const currentVisibilityKm =
      hourlySlice[0]?.visibilityKm ??
      Number((((hourly.visibility?.[startIdx] ?? 10000) / 1000)).toFixed(1));
    const currentIsDay = (cur.is_day ?? 1) === 1;

    const formatted = {
      source: 'live',
      locationLabel,
      lat,
      lon,
      updatedAt: new Date().toISOString(),
      current: {
        temperature: Math.round(cur.temperature_2m ?? 0),
        feelsLike: Math.round(cur.apparent_temperature ?? cur.temperature_2m ?? 0),
        humidity: Math.round(cur.relative_humidity_2m ?? 0),
        dewPoint: Math.round(cur.dew_point_2m ?? 0),
        precipitation: Number((cur.precipitation ?? 0).toFixed(1)),
        visibilityKm: currentVisibilityKm,
        windSpeed: Math.round(cur.wind_speed_10m ?? 0),
        windGusts: Math.round(cur.wind_gusts_10m ?? cur.wind_speed_10m ?? 0),
        windDirection: Math.round(cur.wind_direction_10m ?? 0),
        uvIndex: Number((cur.uv_index ?? forecastDays[0]?.uvIndexMax ?? 0).toFixed(1)),
        uvPeak: forecastDays[0]?.uvIndexMax ?? 0,
        rainProbability: forecastDays[0]?.rainProb ?? hourlySlice[0]?.rainProb ?? 0,
        weatherCode: cur.weather_code ?? 0,
        isDay: currentIsDay,
        conditionKey: mapWmoCodeToConditionKey(cur.weather_code ?? 0)
      },
      hourly: hourlySlice,
      daily: forecastDays
    };

    saveCachedWeather(lat, lon, formatted);
    return formatted;
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

/**
 * Loads weather using 10-minute localStorage TTL cache or live Open-Meteo fetch.
 * Returns { weather, error, noticeKey } without injecting hard-coded fake weather data.
 */
export async function getWeatherWithCache({
  lat = DEFAULT_WEATHER_LOCATION.lat,
  lon = DEFAULT_WEATHER_LOCATION.lon,
  locationLabel = DEFAULT_WEATHER_LOCATION.label,
  forceRefresh = false,
  isOnline = true
} = {}) {
  // Use fresh 10-min TTL cache unless manual refresh was requested
  if (!forceRefresh) {
    const freshCache = getCachedWeather({ lat, lon, allowExpired: false });
    if (freshCache) {
      return {
        weather: { ...freshCache, source: 'live' },
        error: null,
        noticeKey: null
      };
    }
  }

  if (!isOnline) {
    const fallbackCache = getCachedWeather({ lat, lon, allowExpired: true });
    return {
      weather: fallbackCache,
      error: 'weather.offlineNotice',
      noticeKey: 'weather.offlineNotice'
    };
  }

  try {
    const live = await fetchOpenMeteoWeather({ lat, lon, locationLabel });
    return { weather: live, error: null, noticeKey: null };
  } catch (err) {
    const staleCache = getCachedWeather({ lat, lon, allowExpired: true });
    return {
      weather: staleCache,
      error: err?.message || 'weather.liveErrorFallback',
      noticeKey: 'weather.liveErrorFallback'
    };
  }
}
