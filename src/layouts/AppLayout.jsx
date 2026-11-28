import {
  Bot,
  CloudSun,
  LayoutDashboard,
  Lightbulb,
  Settings,
  Sprout,
  User,
  WifiOff
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ThemeToggle } from '../components/ThemeToggle';
import { useFarmer } from '../context/FarmerContext';
import { useLanguage } from '../context/LanguageContext';

export function AppLayout() {
  const { t } = useLanguage();
  const { isOnline } = useFarmer();
  const location = useLocation();
  const isAssistantRoute = location.pathname === '/assistant';

  const navItems = [
    { to: '/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
    { to: '/weather', label: t('nav.weather'), icon: CloudSun },
    { to: '/crops', label: t('nav.crops'), icon: Sprout },
    { to: '/assistant', label: t('nav.assistant'), icon: Bot },
    { to: '/tips', label: t('nav.tips'), icon: Lightbulb },
    { to: '/profile', label: t('nav.profile'), icon: User }
  ];

  // 5 spacious primary tabs for mobile bottom bar (Tips is accessible in top header & Dashboard)
  const mobileNavItems = [
    { to: '/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
    { to: '/weather', label: t('nav.weather'), icon: CloudSun },
    { to: '/crops', label: t('nav.crops'), icon: Sprout },
    { to: '/assistant', label: t('nav.assistantShort'), icon: Bot },
    { to: '/profile', label: t('nav.profile'), icon: User }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAF7] text-[#1F2937] dark:bg-[#0E1511] dark:text-[#F3F4F6]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#166534] focus:text-white"
      >
        {t('common.skipToMain')}
      </a>

      {/* Compact Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-gray-200 dark:border-[#26382D] bg-white/95 dark:bg-[#131D17]/95 backdrop-blur-sm pt-[env(safe-area-inset-top)]">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 h-14 sm:h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/"
              className="flex items-center gap-2 font-bold text-base sm:text-lg text-[#166534] dark:text-green-400 shrink-0 min-h-[44px]"
            >
              <img
                src="./icons/logo.png"
                alt=""
                className="w-8 h-8 rounded-lg object-cover bg-white shrink-0"
                width="32"
                height="32"
              />
              <span className="whitespace-nowrap">{t('appName')}</span>
            </Link>

            {!isOnline && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200 shrink-0">
                <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{t('common.offlineBadge')}</span>
              </span>
            )}
          </div>

          {/* Desktop Nav */}
          <nav
            className="hidden lg:flex items-center justify-start xl:justify-center gap-0.5 xl:gap-1 min-w-0 flex-1 overflow-x-auto no-scrollbar"
            aria-label="Primary"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 px-2 xl:px-3 py-2 min-h-[44px] rounded-lg text-xs xl:text-sm font-medium shrink-0 transition-colors press-feedback ${
                      isActive
                        ? 'bg-[#166534] text-white dark:bg-[#22C55E] dark:text-[#0E1511]'
                        : 'text-[#1F2937] dark:text-gray-200 hover:bg-green-50 dark:hover:bg-[#1E2B22]'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Header Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden sm:block">
              <LanguageSwitcher compact />
            </div>
            <ThemeToggle />
            <NavLink
              to="/tips"
              aria-label={t('nav.tips')}
              title={t('nav.tips')}
              className={({ isActive }) =>
                `lg:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg border transition-colors press-feedback ${
                  isActive
                    ? 'border-[#166534] bg-[#166534] text-white dark:border-[#22C55E] dark:bg-[#22C55E] dark:text-[#0E1511]'
                    : 'border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] text-[#1F2937] dark:text-gray-100 hover:bg-green-50 dark:hover:bg-[#223328]'
                }`
              }
            >
              <Lightbulb className="w-4 h-4" aria-hidden="true" />
            </NavLink>
            <NavLink
              to="/settings"
              aria-label={t('nav.settings')}
              title={t('nav.settings')}
              className={({ isActive }) =>
                `inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg border transition-colors press-feedback ${
                  isActive
                    ? 'border-[#166534] bg-[#166534] text-white dark:border-[#22C55E] dark:bg-[#22C55E] dark:text-[#0E1511]'
                    : 'border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] text-[#1F2937] dark:text-gray-100 hover:bg-green-50 dark:hover:bg-[#223328]'
                }`
              }
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
            </NavLink>
          </div>
        </div>

        {/* Mobile compact bar for Language */}
        <div className="sm:hidden border-t border-gray-100 dark:border-[#26382D] px-3 py-1.5 flex items-center justify-between gap-2 bg-[#F8FAF7] dark:bg-[#111914]">
          <LanguageSwitcher compact />
          <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400 truncate">
            {t('tagline')}
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="main-content"
        key={location.pathname}
        className={`flex-1 w-full max-w-6xl mx-auto px-3 sm:px-4 animate-fade-in ${
          isAssistantRoute
            ? 'py-2 sm:py-5 pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:pb-8'
            : 'py-4 sm:py-6 pb-[calc(5.75rem+env(safe-area-inset-bottom))] lg:pb-10'
        }`}
      >
        <Outlet />
      </main>

      {/* Mobile & Tablet Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-gray-200 dark:border-[#26382D] bg-white/95 dark:bg-[#131D17]/95 backdrop-blur-sm pb-[env(safe-area-inset-bottom)]"
        aria-label="Mobile Navigation"
      >
        <div className="grid grid-cols-5 max-w-xl mx-auto">
          {mobileNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center py-1.5 px-1 text-[11px] font-medium leading-tight text-center min-h-[56px] transition-colors press-feedback ${
                    isActive
                      ? 'text-[#166534] dark:text-[#22C55E] bg-green-50/80 dark:bg-[#1C2A21]'
                      : 'text-gray-600 dark:text-gray-300'
                  }`
                }
              >
                <Icon className="w-5 h-5 mb-0.5 shrink-0" aria-hidden="true" />
                <span className="max-w-full truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
