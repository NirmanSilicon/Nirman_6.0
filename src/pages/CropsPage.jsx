import { ArrowRight, Bot } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CROP_IMAGE_MAP } from '../components/CropIllustration';
import { useLanguage } from '../context/LanguageContext';
import { CROP_IDS, CROPS_DATA } from '../data/cropsData';

export function CropsPage() {
  const { language, t } = useLanguage();
  const [failedImages, setFailedImages] = useState({});

  return (
    <div className="space-y-6">
      <div className="animate-fade-in-up">
        <h1 className="text-2xl font-bold text-[#1F2937] dark:text-white">
          {t('crops.title')}
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
          {t('crops.subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {CROP_IDS.map((cropId, idx) => {
          const crop = CROPS_DATA[cropId];
          const cropTitle = crop.name[language] || crop.name.en;
          const imgFailed = Boolean(failedImages[cropId]);

          return (
            <article
              key={cropId}
              className={`rounded-2xl overflow-hidden border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] flex flex-col justify-between animate-fade-in-up stagger-${idx + 1} card-interactive`}
            >
              <div>
                <div className="relative aspect-[16/10] bg-green-100 dark:bg-green-950/60 overflow-hidden">
                  {!imgFailed ? (
                    <img
                      src={CROP_IMAGE_MAP[cropId]}
                      alt={cropTitle}
                      loading="lazy"
                      decoding="async"
                      onError={() => setFailedImages((prev) => ({ ...prev, [cropId]: true }))}
                      className="w-full h-full object-cover object-center transition-transform duration-500 hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-5xl">
                      {crop.emoji}
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent pointer-events-none" />
                  <div className="absolute bottom-0 inset-x-0 p-4 text-white">
                    <h2 className="text-lg font-bold leading-snug drop-shadow-sm">
                      {cropTitle}
                    </h2>
                    <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#22C55E] text-[#0E1511]">
                      {crop.growthStage[language] || crop.growthStage.en}
                    </span>
                  </div>
                </div>

                <div className="p-5 pb-3">
                  <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                    {crop.summary[language] || crop.summary.en}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-5 flex flex-col gap-2 pt-3 border-t border-gray-100 dark:border-[#26382D]">
                <Link
                  to={`/crops/${cropId}`}
                  className="inline-flex items-center justify-center gap-2 py-2.5 px-4 min-h-[44px] rounded-xl text-sm font-semibold bg-[#166534] hover:bg-[#14532d] text-white dark:bg-[#22C55E] dark:hover:bg-green-400 dark:text-[#0E1511] transition-colors press-feedback"
                >
                  <span>{t('common.viewDetails')}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>

                <Link
                  to={`/assistant?crop=${cropId}`}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 min-h-[44px] rounded-xl text-xs font-semibold text-[#166534] dark:text-green-400 hover:bg-green-50 dark:hover:bg-[#1E2B22] transition-colors press-feedback"
                >
                  <Bot className="w-4 h-4" aria-hidden="true" />
                  <span>{t('crops.askAiBtn')}</span>
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
