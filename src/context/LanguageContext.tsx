import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { SUPPORTED_LANGUAGES, Language } from '../i18n/languages';
import { translations, TranslationDictionary } from '../i18n/translations';
import { translateDOMToLanguage, restoreOriginalEnglishDOM } from '../utils/domTranslator';
import { stopAllMultilingualSpeech } from '../utils/multilingualTTS';

interface LanguageContextType {
  currentLanguage: Language;
  audioLanguage: Language;
  t: (key: keyof TranslationDictionary, fallback?: string) => string;
  changeLanguage: (code: string) => void;
  changeAudioLanguage: (code: string) => void;
  allLanguages: Language[];
  isRTL: boolean;
  isTranslating: boolean;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const safeGetItem = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const safeSetItem = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore storage quota/privacy errors
  }
};

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentLangCode, setCurrentLangCode] = useState<string>(() => {
    return safeGetItem('accessway_lang') || 'en';
  });

  const [audioLangCode, setAudioLangCode] = useState<string>(() => {
    return (
      safeGetItem('accessway_audio_lang') ||
      safeGetItem('accessway_lang') ||
      'en'
    );
  });

  const [isTranslating, setIsTranslating] = useState<boolean>(false);

  const currentLanguage =
    SUPPORTED_LANGUAGES.find((l) => l.code === currentLangCode) ||
    SUPPORTED_LANGUAGES[0];

  const audioLanguage =
    SUPPORTED_LANGUAGES.find((l) => l.code === audioLangCode) ||
    currentLanguage;

  const isRTL = currentLanguage.dir === 'rtl';

  useEffect(() => {
    document.documentElement.lang = currentLanguage.code;
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    safeSetItem('accessway_lang', currentLanguage.code);
  }, [currentLanguage, isRTL]);

  useEffect(() => {
    safeSetItem('accessway_audio_lang', audioLanguage.code);
  }, [audioLanguage]);

  // Full-website automatic DOM translation whenever language changes or new views mount
  useEffect(() => {
    const root = document.getElementById('root') || document.body;
    if (!root) return;

    if (currentLanguage.code === 'en') {
      restoreOriginalEnglishDOM();
      setIsTranslating(false);
      return;
    }

    let cancelled = false;
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;

    const runTranslation = () => {
      if (cancelled) return;
      translateDOMToLanguage(
        root,
        currentLanguage.code,
        currentLanguage.name,
        (status) => {
          if (!cancelled) setIsTranslating(status);
        }
      );
    };

    // Run immediately on language change (small frame delay so React commits first)
    const initialTimer = setTimeout(runTranslation, 50);

    // Watch for route switches, modals, search results, and dynamic cards
    // Ignore pure SVG / data-no-translate icon swaps (such as the translating spinner)
    const observer = new MutationObserver((mutations) => {
      if (cancelled) return;
      let hasTranslatableAddition = false;
      for (const m of mutations) {
        if (m.type !== 'childList' || m.addedNodes.length === 0) continue;
        const targetEl = m.target instanceof Element ? m.target : m.target.parentElement;
        if (targetEl?.closest('[data-no-translate="true"], svg')) continue;

        for (let i = 0; i < m.addedNodes.length; i++) {
          const added = m.addedNodes[i];
          if (added.nodeType === Node.TEXT_NODE) {
            if ((added.nodeValue || '').trim().length > 1) {
              hasTranslatableAddition = true;
              break;
            }
          } else if (added instanceof Element) {
            const tag = added.tagName;
            if (tag !== 'SVG' && tag !== 'PATH' && tag !== 'SCRIPT' && tag !== 'STYLE') {
              hasTranslatableAddition = true;
              break;
            }
          }
        }
        if (hasTranslatableAddition) break;
      }
      if (!hasTranslatableAddition) return;

      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(runTranslation, 250);
    });

    observer.observe(root, {
      childList: true,
      subtree: true,
    });

    return () => {
      cancelled = true;
      clearTimeout(initialTimer);
      if (debounceTimer) clearTimeout(debounceTimer);
      observer.disconnect();
    };
  }, [currentLanguage.code, currentLanguage.name]);

  // Changing website language also syncs audio language by default so text & voice match
  const changeLanguage = useCallback((code: string) => {
    const exists = SUPPORTED_LANGUAGES.some((l) => l.code === code);
    if (exists) {
      stopAllMultilingualSpeech();
      safeSetItem('accessway_lang', code);
      safeSetItem('accessway_audio_lang', code);
      setCurrentLangCode(code);
      setAudioLangCode(code);
    }
  }, []);

  // Allows users to independently choose a different audio language without changing UI text
  const changeAudioLanguage = useCallback((code: string) => {
    const exists = SUPPORTED_LANGUAGES.some((l) => l.code === code);
    if (exists) {
      stopAllMultilingualSpeech();
      safeSetItem('accessway_audio_lang', code);
      setAudioLangCode(code);
    }
  }, []);

  const t = useCallback(
    (key: keyof TranslationDictionary, fallback?: string): string => {
      const currentDict = translations[currentLangCode] || translations['en'];
      if (currentDict && currentDict[key]) {
        return currentDict[key];
      }
      const defaultDict = translations['en'];
      if (defaultDict && defaultDict[key]) {
        return defaultDict[key];
      }
      return fallback || (key as string);
    },
    [currentLangCode]
  );

  return (
    <LanguageContext.Provider
      value={{
        currentLanguage,
        audioLanguage,
        t,
        changeLanguage,
        changeAudioLanguage,
        allLanguages: SUPPORTED_LANGUAGES,
        isRTL,
        isTranslating,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
