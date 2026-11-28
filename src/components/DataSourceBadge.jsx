import { useLanguage } from '../context/LanguageContext';

export function DataSourceBadge({ source, hasError = false }) {
  const { t } = useLanguage();

  if (hasError) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 bg-[#2D0E0E]/85 backdrop-blur-md text-red-200 border border-red-400/50">
        <span className="w-1.5 h-1.5 rounded-full bg-red-400 shrink-0" />
        {source === 'cached' ? t('common.cachedDataNote') : t('weather.errorPill')}
      </span>
    );
  }

  if (source === 'live') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 bg-[#0B2013]/85 backdrop-blur-md text-[#86EFAC] border border-[#22C55E]/50">
        <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] shrink-0" />
        {t('common.liveDataNote')}
      </span>
    );
  }

  if (source === 'cached') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 bg-[#2A1B06]/85 backdrop-blur-md text-amber-200 border border-amber-400/50">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
        {t('common.cachedDataNote')}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 bg-[#261E06]/85 backdrop-blur-md text-yellow-200 border border-yellow-400/50">
      <span className="w-1.5 h-1.5 rounded-full bg-[#FACC15] shrink-0" />
      {t('common.demoDataNote')}
    </span>
  );
}
