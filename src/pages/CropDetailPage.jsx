import {
  ArrowLeft,
  Bot,
  Bug,
  Droplets,
  Info,
  Layers,
  Sprout,
  Sun,
  Wheat
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CROP_IMAGE_MAP } from '../components/CropIllustration';
import { useLanguage } from '../context/LanguageContext';
import { CROPS_DATA } from '../data/cropsData';

export function CropDetailPage() {
  const { cropId } = useParams();
  const { language, t } = useLanguage();
  const [imgError, setImgError] = useState(false);
  const crop = CROPS_DATA[cropId];

  if (!crop) {
    return (
      <div className="rounded-2xl border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] p-6 space-y-4">
        <p className="text-base font-medium">{t('crops.notFound')}</p>
        <Link
          to="/crops"
          className="inline-flex items-center gap-2 min-h-[44px] text-sm font-semibold text-[#166534] dark:text-green-400 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('crops.backToCrops')}</span>
        </Link>
      </div>
    );
  }

  const sections = [
    { key: 'cultivation', icon: Sprout, content: crop.cultivation[language] || crop.cultivation.en },
    { key: 'soil', icon: Layers, content: crop.soil[language] || crop.soil.en },
    { key: 'irrigation', icon: Droplets, content: crop.irrigation[language] || crop.irrigation.en },
    { key: 'fertilizer', icon: Sun, content: crop.fertilizer[language] || crop.fertilizer.en },
    { key: 'pests', icon: Bug, content: crop.pests[language] || crop.pests.en },
    { key: 'harvesting', icon: Wheat, content: crop.harvesting[language] || crop.harvesting.en }
  ];

  const stages = crop.stages[language] || crop.stages.en;
  const cropTitle = crop.name[language] || crop.name.en;

  return (
    <div className="space-y-6">
      <Link
        to="/crops"
        className="inline-flex items-center gap-1.5 min-h-[44px] text-sm font-semibold text-[#166534] dark:text-green-400 hover:underline"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>{t('crops.backToCrops')}</span>
      </Link>

      {/* Crop Photo Hero Header */}
      <div className="relative overflow-hidden rounded-2xl border border-gray-200 dark:border-[#26382D] bg-[#166534] text-white min-h-[190px] sm:min-h-[220px] flex items-end animate-fade-in-up">
        {!imgError && (
          <img
            src={CROP_IMAGE_MAP[crop.id]}
            alt={cropTitle}
            loading="eager"
            decoding="async"
            onError={() => setImgError(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15" />

        <div className="relative w-full p-5 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#22C55E] text-[#0E1511] mb-2">
              {t('crops.growthStage')}: {crop.growthStage[language] || crop.growthStage.en}
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-white drop-shadow-sm">
              {cropTitle}
            </h1>
          </div>

          <Link
            to={`/assistant?crop=${crop.id}`}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl font-semibold text-sm bg-[#22C55E] hover:bg-green-400 text-[#0E1511] transition-colors shrink-0 press-feedback shadow-sm"
          >
            <Bot className="w-4 h-4" aria-hidden="true" />
            <span>{t('crops.askAiBtn')}</span>
          </Link>
        </div>
      </div>

      {/* Regional Disclaimer */}
      <div className="flex items-start gap-2.5 p-4 rounded-xl bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-900/60 text-sm text-[#166534] dark:text-green-300 animate-fade-in-up stagger-1">
        <Info className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
        <p>{t('crops.regionalNote')}</p>
      </div>

      {/* Growth Stages */}
      <section className="rounded-2xl border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] p-5 space-y-3 animate-fade-in-up stagger-2">
        <h2 className="text-lg font-bold text-[#1F2937] dark:text-white">
          {t('crops.sections.stages')}
        </h2>
        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {stages.map((stage, index) => (
            <li
              key={stage}
              className="rounded-xl bg-[#F8FAF7] dark:bg-[#111914] border border-gray-100 dark:border-[#26382D] p-3.5 text-sm"
            >
              <span className="inline-block text-xs font-bold text-[#166534] dark:text-green-400 mb-1">
                0{index + 1}
              </span>
              <p className="font-medium text-[#1F2937] dark:text-gray-100">{stage}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Detailed Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sections.map((sec, idx) => {
          const Icon = sec.icon;
          return (
            <section
              key={sec.key}
              className={`rounded-2xl border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] p-5 space-y-2 animate-fade-in-up stagger-${Math.min(idx + 1, 6)} card-interactive`}
            >
              <h2 className="flex items-center gap-2 font-bold text-base text-[#1F2937] dark:text-white">
                <Icon className="w-4 h-4 text-[#166534] dark:text-green-400" aria-hidden="true" />
                <span>{t(`crops.sections.${sec.key}`)}</span>
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                {sec.content}
              </p>
            </section>
          );
        })}
      </div>
    </div>
  );
}
