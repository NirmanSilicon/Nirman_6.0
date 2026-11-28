import { SUPPORTED_LANGUAGES, useLanguage } from '../context/LanguageContext';

export function LanguageSwitcher({ compact = false }) {
  const { language, setLanguage, t } = useLanguage();

  return (
    <div
      className="inline-flex items-center rounded-lg border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] p-0.5"
      role="group"
      aria-label={t('common.language')}
    >
      {SUPPORTED_LANGUAGES.map((lang) => {
        const active = language === lang.code;
        return (
          <button
            key={lang.code}
            type="button"
            onClick={() => setLanguage(lang.code)}
            aria-pressed={active}
            className={`px-2.5 py-1.5 min-h-[36px] sm:min-h-[38px] rounded-md font-medium transition-colors press-feedback ${
              compact ? 'text-xs' : 'text-xs sm:text-sm'
            } ${
              active
                ? 'bg-[#166534] text-white dark:bg-[#22C55E] dark:text-[#0E1511]'
                : 'text-[#1F2937] dark:text-gray-200 hover:bg-green-50 dark:hover:bg-[#223328]'
            }`}
          >
            {lang.label}
          </button>
        );
      })}
    </div>
  );
}
