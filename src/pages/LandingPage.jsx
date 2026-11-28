import { ArrowRight, Bot, CloudSun, Languages, LayoutDashboard, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HERO_FARM_IMAGE } from '../components/CropIllustration';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ThemeToggle } from '../components/ThemeToggle';
import { useFarmer } from '../context/FarmerContext';
import { useLanguage } from '../context/LanguageContext';

export function LandingPage() {
  const { t } = useLanguage();
  const { enterGuestMode } = useFarmer();
  const navigate = useNavigate();
  const [heroError, setHeroError] = useState(false);

  const handleGuest = () => {
    enterGuestMode();
    navigate('/dashboard');
  };

  const features = [
    {
      icon: CloudSun,
      title: t('landing.features.weatherTitle'),
      desc: t('landing.features.weatherDesc')
    },
    {
      icon: Bot,
      title: t('landing.features.aiTitle'),
      desc: t('landing.features.aiDesc')
    },
    {
      icon: Languages,
      title: t('landing.features.multilangTitle'),
      desc: t('landing.features.multilangDesc')
    },
    {
      icon: LayoutDashboard,
      title: t('landing.features.dashboardTitle'),
      desc: t('landing.features.dashboardDesc')
    }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAF7] text-[#1F2937] dark:bg-[#0E1511] dark:text-[#F3F4F6]">
      {/* Clean Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-gray-200 dark:border-[#26382D] bg-white/95 dark:bg-[#131D17]/95 backdrop-blur-sm pt-[env(safe-area-inset-top)]">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="./icons/logo.png"
              alt=""
              className="w-9 h-9 rounded-lg object-cover bg-white shrink-0"
              width="36"
              height="36"
            />
            <div className="min-w-0">
              <span className="font-bold text-lg sm:text-xl text-[#166534] dark:text-green-400 block truncate">
                {t('appName')}
              </span>
              <p className="text-xs text-gray-500 dark:text-gray-400 hidden sm:block truncate">
                {t('tagline')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <LanguageSwitcher compact />
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 animate-fade-in">
        <section className="max-w-6xl mx-auto px-3 sm:px-4 py-7 sm:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-8 items-center">
            <div className="lg:col-span-7 space-y-5 sm:space-y-6 animate-fade-in-up">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-[#166534] dark:bg-green-900/50 dark:text-green-300">
                {t('landing.zeroCostBadge')}
              </span>

              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#1F2937] dark:text-white leading-tight">
                {t('landing.heroTitle')}
              </h1>

              <p className="text-base sm:text-lg text-gray-600 dark:text-gray-300 max-w-2xl leading-relaxed">
                {t('landing.heroSubtitle')}
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleGuest}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[48px] rounded-xl text-base font-semibold bg-[#166534] hover:bg-[#14532d] text-white dark:bg-[#22C55E] dark:hover:bg-green-400 dark:text-[#0E1511] transition-all press-feedback shadow-sm"
                >
                  <UserCheck className="w-5 h-5" aria-hidden="true" />
                  <span>{t('landing.continueGuest')}</span>
                </button>

                <Link
                  to="/register"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[48px] rounded-xl text-base font-semibold border-2 border-[#166534] text-[#166534] hover:bg-green-50 dark:border-green-400 dark:text-green-300 dark:hover:bg-[#17221B] transition-all press-feedback"
                >
                  <span>{t('landing.getStarted')}</span>
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </Link>
              </div>

              <p className="text-sm text-gray-600 dark:text-gray-400">
                {t('landing.guestHint')}
              </p>
            </div>

            {/* Real Agricultural Photograph */}
            <div className="lg:col-span-5 animate-fade-in-up stagger-2">
              <div className="relative rounded-2xl overflow-hidden border border-gray-200 dark:border-[#26382D] bg-green-950/10 dark:bg-[#17221B] shadow-sm aspect-[4/3]">
                {!heroError ? (
                  <img
                    src={HERO_FARM_IMAGE}
                    alt={t('landing.heroPhotoAlt')}
                    loading="eager"
                    decoding="async"
                    onError={() => setHeroError(true)}
                    className="w-full h-full object-cover object-center"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-green-700 to-emerald-900 text-white text-5xl">
                    🌾
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent pointer-events-none" />
                <div className="absolute bottom-0 inset-x-0 p-4 sm:p-5 text-white">
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#22C55E] text-[#0E1511] mb-1.5">
                    {t('appName')}
                  </span>
                  <p className="text-sm sm:text-base font-semibold leading-snug drop-shadow-sm">
                    {t('landing.heroCaption')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Four Compact Feature Highlights */}
        <section className="max-w-6xl mx-auto px-3 sm:px-4 pb-12 sm:pb-16">
          <h2 className="text-xl sm:text-2xl font-bold text-[#1F2937] dark:text-white mb-5 sm:mb-6">
            {t('landing.highlightsTitle')}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {features.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className={`rounded-xl border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] p-5 space-y-2.5 animate-fade-in-up stagger-${idx + 1} card-interactive`}
                >
                  <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/40 flex items-center justify-center text-[#166534] dark:text-green-400">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-semibold text-base text-[#1F2937] dark:text-white">
                    {feat.title}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
