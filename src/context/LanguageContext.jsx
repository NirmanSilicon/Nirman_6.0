import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import en from '../translations/en.json';
import hi from '../translations/hi.json';
import orDict from '../translations/or.json';

const LANG_STORAGE_KEY = 'farmsaathi_language';
const DICTIONARIES = { en, hi, or: orDict };

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'or', label: 'ଓଡ଼ିଆ' }
];

const LanguageContext = createContext(null);

function resolveKey(obj, path) {
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved && DICTIONARIES[saved]) return saved;
    } catch {
      // Ignore storage errors
    }
    return 'en';
  });

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, language);
    } catch {
      // Ignore storage errors
    }
  }, [language]);

  const setLanguage = useCallback((lang) => {
    if (DICTIONARIES[lang]) {
      setLanguageState(lang);
    }
  }, []);

  const t = useCallback(
    (key, fallback) => {
      const val = resolveKey(DICTIONARIES[language], key);
      if (val !== undefined) return val;
      const enVal = resolveKey(DICTIONARIES.en, key);
      if (enVal !== undefined) return enVal;
      return fallback !== undefined ? fallback : key;
    },
    [language]
  );

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, dict: DICTIONARIES[language] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
