import { useState } from 'react';
import { CROPS_DATA } from '../data/cropsData';
import { useLanguage } from '../context/LanguageContext';

export const HERO_FARM_IMAGE = './images/hero-farm.jpg';

export const CROP_IMAGE_MAP = {
  rice: './images/crop-rice.jpg',
  potato: './images/crop-potato.jpg',
  ladyfinger: './images/crop-ladyfinger.jpg'
};

export function CropIllustration({ cropId, className = 'w-14 h-14', eager = false }) {
  const { language } = useLanguage();
  const [imgError, setImgError] = useState(false);
  const src = CROP_IMAGE_MAP[cropId] || HERO_FARM_IMAGE;
  const crop = CROPS_DATA[cropId];
  const label = crop ? crop.name[language] || crop.name.en : cropId;

  if (imgError) {
    return (
      <div
        className={`${className} rounded-xl bg-green-100 dark:bg-green-950/60 flex items-center justify-center text-2xl select-none`}
        role="img"
        aria-label={label}
      >
        {crop?.emoji || '🌱'}
      </div>
    );
  }

  return (
    <div
      className={`${className} rounded-xl overflow-hidden bg-green-100 dark:bg-green-950/60 border border-gray-200/70 dark:border-[#26382D]`}
    >
      <img
        src={src}
        alt={label}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onError={() => setImgError(true)}
        className="w-full h-full object-cover object-center"
      />
    </div>
  );
}
