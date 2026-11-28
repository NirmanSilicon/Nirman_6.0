import { Moon, Sun } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';

export function ThemeToggle({ showLabel = false }) {
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={t('common.switchTheme')}
      title={isDark ? t('common.lightMode') : t('common.darkMode')}
      className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] px-3 py-2 min-w-[44px] min-h-[44px] text-sm font-medium text-[#1F2937] dark:text-gray-100 hover:bg-green-50 dark:hover:bg-[#223328] transition-colors press-feedback"
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-[#FACC15]" aria-hidden="true" />
      ) : (
        <Moon className="w-4 h-4 text-[#166534]" aria-hidden="true" />
      )}
      {showLabel && (
        <span>{isDark ? t('common.lightMode') : t('common.darkMode')}</span>
      )}
    </button>
  );
}
