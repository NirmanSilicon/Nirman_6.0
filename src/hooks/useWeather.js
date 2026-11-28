import { useCallback, useEffect, useState } from 'react';
import { useFarmer } from '../context/FarmerContext';
import { findLocationByText, ODISHA_LOCATIONS } from '../data/locationsData';
import { DEFAULT_WEATHER_LOCATION, getWeatherWithCache } from '../services/weatherService';

const LOCATION_STORAGE_KEY = 'farmsaathi_selected_location';
const UNITS_STORAGE_KEY = 'farmsaathi_weather_units';

/**
 * Default unit preferences (°C and km/h). Users can toggle live in the UI.
 */
export const DEFAULT_UNITS = {
  tempUnit: 'C', // 'C' | 'F'
  windUnit: 'kmh' // 'kmh' | 'mph'
};

export function convertTemp(celsius, tempUnit = 'C') {
  if (celsius === null || celsius === undefined || Number.isNaN(Number(celsius))) return '--';
  const num = Number(celsius);
  return tempUnit === 'F' ? Math.round((num * 9) / 5 + 32) : Math.round(num);
}

export function convertWind(kmh, windUnit = 'kmh') {
  if (kmh === null || kmh === undefined || Number.isNaN(Number(kmh))) return '--';
  const num = Number(kmh);
  return windUnit === 'mph' ? Math.round(num * 0.621371) : Math.round(num);
}

export function useWeather() {
  const { activeProfile, isOnline } = useFarmer();

  const [selectedLocation, setSelectedLocation] = useState(() => {
    try {
      const saved = localStorage.getItem(LOCATION_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.lat === 'number' && typeof parsed.lon === 'number') {
          return parsed;
        }
      }
    } catch {
      // Ignore
    }
    const matched = findLocationByText(activeProfile?.district, activeProfile?.village);
    return matched
      ? {
          id: matched.id,
          label: `${activeProfile?.village || matched.village}, ${activeProfile?.state || matched.state}`,
          lat: matched.lat,
          lon: matched.lon,
          isCustomGps: false
        }
      : { ...DEFAULT_WEATHER_LOCATION, isCustomGps: false };
  });

  const [units, setUnits] = useState(() => {
    try {
      const saved = localStorage.getItem(UNITS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && (parsed.tempUnit === 'C' || parsed.tempUnit === 'F')) {
          return {
            tempUnit: parsed.tempUnit,
            windUnit: parsed.windUnit === 'mph' ? 'mph' : 'kmh'
          };
        }
      }
    } catch {
      // Ignore
    }
    return DEFAULT_UNITS;
  });

  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [noticeKey, setNoticeKey] = useState(null);
  const [gpsStatus, setGpsStatus] = useState({ loading: false, errorKey: null });

  const loadWeather = useCallback(
    async (loc = selectedLocation, forceRefresh = false) => {
      setLoading(true);
      const { weather: result, error: fetchError, noticeKey: notice } = await getWeatherWithCache({
        lat: loc.lat,
        lon: loc.lon,
        locationLabel: loc.label,
        forceRefresh,
        isOnline
      });
      setWeather(result);
      setError(fetchError);
      setNoticeKey(notice);
      setLoading(false);
    },
    [selectedLocation, isOnline]
  );

  useEffect(() => {
    loadWeather(selectedLocation, false);
  }, [selectedLocation, isOnline, loadWeather]);

  const toggleTempUnit = useCallback(() => {
    setUnits((prev) => {
      const next = { ...prev, tempUnit: prev.tempUnit === 'C' ? 'F' : 'C' };
      try {
        localStorage.setItem(UNITS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const toggleWindUnit = useCallback(() => {
    setUnits((prev) => {
      const next = { ...prev, windUnit: prev.windUnit === 'kmh' ? 'mph' : 'kmh' };
      try {
        localStorage.setItem(UNITS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const selectPresetLocation = useCallback((locationId) => {
    const found = ODISHA_LOCATIONS.find((l) => l.id === locationId);
    if (!found) return;
    const next = {
      id: found.id,
      label: `${found.village}, ${found.state}`,
      lat: found.lat,
      lon: found.lon,
      isCustomGps: false
    };
    setSelectedLocation(next);
    try {
      localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }, []);

  const requestGpsLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus({ loading: false, errorKey: 'weather.gpsUnsupported' });
      return;
    }

    setGpsStatus({ loading: true, errorKey: null });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        const next = {
          id: 'gps',
          label: `GPS (${lat.toFixed(2)}°N, ${lon.toFixed(2)}°E)`,
          lat,
          lon,
          isCustomGps: true
        };
        setSelectedLocation(next);
        try {
          localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        setGpsStatus({ loading: false, errorKey: null });
      },
      () => {
        setGpsStatus({ loading: false, errorKey: 'weather.gpsDenied' });
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
  }, []);

  const refreshLiveWeather = useCallback(() => {
    loadWeather(selectedLocation, true);
  }, [loadWeather, selectedLocation]);

  return {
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
  };
}
