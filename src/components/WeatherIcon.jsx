import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun
} from 'lucide-react';

/**
 * Weather-specific background photographs (relative './' paths for GitHub Pages)
 * and overlay tints. Change image paths here to swap any weather backdrop.
 */
export const WEATHER_THEMES = {
  clear: {
    image: './images/weather-clear.jpg',
    fallbackImage: './images/hero-farm.jpg',
    overlayClass: 'from-[#07120B]/88 via-[#0C1E13]/76 to-[#07120B]/86'
  },
  partlyCloudy: {
    image: './images/weather-partly-cloudy.jpg',
    fallbackImage: './images/hero-farm.jpg',
    overlayClass: 'from-[#08130E]/88 via-[#0E1E17]/78 to-[#08130E]/86'
  },
  cloudy: {
    image: './images/weather-cloudy.jpg',
    fallbackImage: './images/hero-farm.jpg',
    overlayClass: 'from-[#0B1216]/90 via-[#121C20]/80 to-[#0B1216]/88'
  },
  fog: {
    image: './images/weather-fog.jpg',
    fallbackImage: './images/hero-farm.jpg',
    overlayClass: 'from-[#0D1417]/88 via-[#152024]/78 to-[#0D1417]/86'
  },
  drizzle: {
    image: './images/weather-drizzle.jpg',
    fallbackImage: './images/weather-rain.jpg',
    overlayClass: 'from-[#06120F]/90 via-[#0B1F19]/80 to-[#06120F]/88'
  },
  rain: {
    image: './images/weather-rain.jpg',
    fallbackImage: './images/hero-farm.jpg',
    overlayClass: 'from-[#071117]/90 via-[#0C1B21]/82 to-[#071117]/88'
  },
  heavyRain: {
    image: './images/weather-rain.jpg',
    fallbackImage: './images/hero-farm.jpg',
    overlayClass: 'from-[#060E14]/92 via-[#0B171E]/84 to-[#060E14]/90'
  },
  thunderstorm: {
    image: './images/weather-thunderstorm.jpg',
    fallbackImage: './images/weather-cloudy.jpg',
    overlayClass: 'from-[#080A12]/90 via-[#101422]/82 to-[#080A12]/88'
  },
  snow: {
    image: './images/weather-fog.jpg',
    fallbackImage: './images/weather-cloudy.jpg',
    overlayClass: 'from-[#0C1319]/88 via-[#141F27]/78 to-[#0C1319]/86'
  }
};

export const NIGHT_OVERLAY_CLASS = 'from-[#030712]/92 via-[#091426]/82 to-[#040A16]/92';

export const WEATHER_IMAGE_MAP = Object.fromEntries(
  Object.entries(WEATHER_THEMES).map(([k, v]) => [k, v.image])
);

export function getWeatherTheme(conditionKey, isDay = true) {
  const base = WEATHER_THEMES[conditionKey] || WEATHER_THEMES.partlyCloudy;
  if (!isDay) {
    // Darker, night-tinted version of the field/weather photo when is_day === 0
    const nightImage =
      conditionKey === 'thunderstorm' || conditionKey === 'rain' || conditionKey === 'heavyRain' || conditionKey === 'drizzle'
        ? base.image
        : './images/hero-farm.jpg';
    return {
      image: nightImage,
      fallbackImage: './images/weather-thunderstorm.jpg',
      overlayClass: NIGHT_OVERLAY_CLASS,
      imgClass: 'brightness-[0.42] contrast-110 saturate-[0.65]',
      isNight: true
    };
  }
  return {
    ...base,
    imgClass: '',
    isNight: false
  };
}

export function getWeatherImage(conditionKey, isDay = true) {
  return getWeatherTheme(conditionKey, isDay).image;
}

export function getConditionLabel(conditionKey, isDay = true, t) {
  if (conditionKey === 'clear' && isDay === false) {
    return t('weather.conditions.clearNight');
  }
  return t(`weather.conditions.${conditionKey || 'partlyCloudy'}`);
}

export function WeatherIcon({ conditionKey, isDay = true, className = 'w-6 h-6' }) {
  if (!isDay) {
    if (conditionKey === 'clear') {
      return <Moon className={`${className} text-indigo-200`} aria-hidden="true" />;
    }
    if (conditionKey === 'partlyCloudy') {
      return <CloudMoon className={`${className} text-indigo-200`} aria-hidden="true" />;
    }
  }

  switch (conditionKey) {
    case 'clear':
      return <Sun className={`${className} text-amber-400`} aria-hidden="true" />;
    case 'partlyCloudy':
      return <CloudSun className={`${className} text-amber-300`} aria-hidden="true" />;
    case 'cloudy':
      return <Cloud className={`${className} text-slate-300`} aria-hidden="true" />;
    case 'fog':
      return <CloudFog className={`${className} text-slate-300`} aria-hidden="true" />;
    case 'drizzle':
      return <CloudDrizzle className={`${className} text-sky-400`} aria-hidden="true" />;
    case 'rain':
    case 'heavyRain':
      return <CloudRain className={`${className} text-blue-400`} aria-hidden="true" />;
    case 'thunderstorm':
      return <CloudLightning className={`${className} text-indigo-300`} aria-hidden="true" />;
    case 'snow':
      return <CloudSnow className={`${className} text-cyan-200`} aria-hidden="true" />;
    default:
      return isDay ? (
        <CloudSun className={`${className} text-amber-300`} aria-hidden="true" />
      ) : (
        <CloudMoon className={`${className} text-indigo-200`} aria-hidden="true" />
      );
  }
}
