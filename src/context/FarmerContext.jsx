import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useLanguage } from './LanguageContext';

const PROFILE_STORAGE_KEY = 'farmsaathi_profile';
const WEATHER_MODE_KEY = 'farmsaathi_weather_mode';

export const GUEST_PROFILE = {
  fullName: 'Ramesh Kumar',
  mobile: '',
  village: 'Bhubaneswar',
  district: 'Khordha',
  state: 'Odisha',
  preferredLanguage: 'en',
  farmSize: '3',
  crops: ['rice', 'potato', 'ladyfinger'],
  isGuest: true
};

const FarmerContext = createContext(null);

export function FarmerProvider({ children }) {
  const { setLanguage } = useLanguage();

  const [profile, setProfile] = useState(() => {
    try {
      const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.fullName) {
          return {
            ...GUEST_PROFILE,
            ...parsed,
            crops:
              Array.isArray(parsed.crops) && parsed.crops.length > 0
                ? parsed.crops
                : ['rice', 'potato', 'ladyfinger']
          };
        }
      }
    } catch {
      // Ignore malformed storage
    }
    return null;
  });

  const [weatherMode, setWeatherModeState] = useState(() => {
    try {
      const saved = localStorage.getItem(WEATHER_MODE_KEY);
      if (saved === 'demo' || saved === 'auto') return saved;
    } catch {
      // Ignore
    }
    return 'auto';
  });

  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const persistProfile = useCallback((nextProfile) => {
    setProfile(nextProfile);
    try {
      if (nextProfile) {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProfile));
      } else {
        localStorage.removeItem(PROFILE_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const enterGuestMode = useCallback(() => {
    const guest = { ...GUEST_PROFILE, isGuest: true };
    persistProfile(guest);
    return guest;
  }, [persistProfile]);

  const registerFarmer = useCallback(
    (formData) => {
      const next = {
        fullName: formData.fullName.trim(),
        mobile: (formData.mobile || '').trim(),
        village: formData.village.trim(),
        district: formData.district.trim(),
        state: (formData.state || 'Odisha').trim(),
        preferredLanguage: formData.preferredLanguage || 'en',
        farmSize: String(formData.farmSize || '1'),
        crops:
          Array.isArray(formData.crops) && formData.crops.length > 0
            ? formData.crops
            : ['rice'],
        isGuest: false
      };
      persistProfile(next);
      if (next.preferredLanguage) {
        setLanguage(next.preferredLanguage);
      }
      return next;
    },
    [persistProfile, setLanguage]
  );

  const updateProfile = useCallback(
    (updates) => {
      setProfile((prev) => {
        const base = prev || GUEST_PROFILE;
        const next = {
          ...base,
          ...updates,
          crops:
            Array.isArray(updates.crops) && updates.crops.length > 0
              ? updates.crops
              : base.crops
        };
        try {
          localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        if (updates.preferredLanguage) {
          setLanguage(updates.preferredLanguage);
        }
        return next;
      });
    },
    [setLanguage]
  );

  const setWeatherMode = useCallback((mode) => {
    const next = mode === 'demo' ? 'demo' : 'auto';
    setWeatherModeState(next);
    try {
      localStorage.setItem(WEATHER_MODE_KEY, next);
    } catch {
      // Ignore
    }
  }, []);

  const resetAllLocalData = useCallback(() => {
    try {
      localStorage.removeItem('farmsaathi_weather_cache');
      localStorage.removeItem('farmsaathi_weather_cache_v2');
      localStorage.removeItem('farmsaathi_weather_cache_v3');
      localStorage.removeItem('farmsaathi_chat_history');
    } catch {
      // Ignore
    }
    const guest = { ...GUEST_PROFILE, isGuest: true };
    persistProfile(guest);
    setWeatherMode('auto');
    return guest;
  }, [persistProfile, setWeatherMode]);

  // Active profile always falls back gracefully to Guest Demo if someone deep-links into /dashboard
  const activeProfile = profile || GUEST_PROFILE;

  return (
    <FarmerContext.Provider
      value={{
        profile,
        activeProfile,
        isAuthenticated: Boolean(profile),
        isGuest: activeProfile.isGuest !== false,
        isOnline,
        weatherMode,
        setWeatherMode,
        enterGuestMode,
        registerFarmer,
        updateProfile,
        resetAllLocalData
      }}
    >
      {children}
    </FarmerContext.Provider>
  );
}

export function useFarmer() {
  const ctx = useContext(FarmerContext);
  if (!ctx) throw new Error('useFarmer must be used within FarmerProvider');
  return ctx;
}
