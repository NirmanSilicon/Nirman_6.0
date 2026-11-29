import { BarChart3, Camera, Layers, Sprout, Volume2, VolumeX } from 'lucide-react';
import { STATE_THEMES } from '../constants/designTokens';
import { TRANSLATIONS } from '../constants/translations';
import { releaseCameraStream } from '../hooks/useCameraStream';
import { cancelSpeech, unlockAudioOnGesture } from '../logic/feedbackEngine';
import { useIshiStore } from '../store/useIshiStore';
import type { AppLanguage, AppScreen } from '../types/detection';
import { PatternIcon } from './PatternIcon';

const LANGUAGES: AppLanguage[] = ['en-IN', 'hi-IN', 'or-IN'];

function BotanicalCrestSeal() {
  return (
    <svg
      width="44"
      height="44"
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className="w-9 h-9 sm:w-11 sm:h-11 shrink-0"
    >
      <circle cx="24" cy="24" r="22" fill="#0B382A" stroke="#F59E0B" strokeWidth="2" />
      <circle
        cx="24"
        cy="24"
        r="17.5"
        stroke="#A7D4BE"
        strokeWidth="1"
        strokeDasharray="2.5 2.5"
        className="animate-crest-halo"
      />
      {/* Stylized tomato fruit + botanical calyx */}
      <circle cx="24" cy="26.5" r="9.5" fill="#FDFCF8" fillOpacity="0.14" stroke="#FDFCF8" strokeWidth="1.8" />
      <path
        d="M24 14.5 C21 14.5, 18.5 16.5, 17 18.5 C20 18.5, 22.2 17.5, 24 16 C25.8 17.5, 28 18.5, 31 18.5 C29.5 16.5, 27 14.5, 24 14.5 Z"
        fill="#A7D4BE"
      />
      <path d="M24 11.5 L24 16.5" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
      {/* Subtle geometric pattern mark inside crest */}
      <path d="M19.5 23.5 L28.5 30.5 M28.5 23.5 L19.5 30.5" stroke="#FDFCF8" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function PortalHeader() {
  const screen = useIshiStore((s) => s.screen);
  const language = useIshiStore((s) => s.language);
  const audioEnabled = useIshiStore((s) => s.audioEnabled);
  const backendOnline = useIshiStore((s) => s.backendOnline);
  const batchCount = useIshiStore((s) => s.batchHistory.length);
  const farmCaptureCount = useIshiStore((s) => s.farmCaptures.length);

  const setScreen = useIshiStore((s) => s.setScreen);
  const setLanguage = useIshiStore((s) => s.setLanguage);
  const toggleAudio = useIshiStore((s) => s.toggleAudio);
  const setCameraActive = useIshiStore((s) => s.setCameraActive);

  const t = TRANSLATIONS[language];

  const handleToggleAudio = () => {
    if (audioEnabled) {
      cancelSpeech();
    } else {
      unlockAudioOnGesture();
    }
    toggleAudio();
  };

  const handleNav = (target: AppScreen) => {
    if (target !== 'scanner') {
      releaseCameraStream();
      setCameraActive(false);
    }
    setScreen(target);
  };

  return (
    <header className="sm:sticky sm:top-0 z-30 w-full bg-[#FDFCF8]/95 backdrop-blur-md border-b border-[#D6D3C4] shadow-xs">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-[#124E3B] focus:text-white focus:px-4 focus:py-2 focus:rounded-lg"
      >
        {t.portal.skipToContent}
      </a>

      {/* Official Tricolor Accent Hairline */}
      <div className="h-1 w-full grid grid-cols-3" aria-hidden="true">
        <div className="bg-[#FF9933]" />
        <div className="bg-[#FAF8F2]" />
        <div className="bg-[#138808]" />
      </div>

      {/* Main Botanical Ministry Masthead */}
      <div
        className="relative overflow-hidden text-white"
        style={{
          backgroundColor: '#124E3B',
          backgroundImage:
            'radial-gradient(circle at 86% 18%, rgba(254, 243, 199, 0.14) 0%, transparent 45%), linear-gradient(115deg, #124E3B 0%, #0D3F2F 62%, #0B382A 100%)',
        }}
      >
        {/* Subtle agronomic terrace contour SVG watermark inside header */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 90"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.07]"
          fill="none"
        >
          <path d="M-20 75 Q140 20 310 58 T620 26" stroke="#A7D4BE" strokeWidth="1.5" />
          <path d="M-20 88 Q160 38 330 70 T620 42" stroke="#FDE68A" strokeWidth="1" strokeDasharray="4 4" />
        </svg>

        <div className="relative max-w-7xl mx-auto px-3 sm:px-6 py-2 sm:py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3.5 min-w-0">
            <BotanicalCrestSeal />
            <div className="min-w-0">
              <h1 className="font-display text-[14px] sm:text-[22px] font-extrabold leading-snug text-white">
                {t.portal.title}
              </h1>
              <p className="hidden sm:block text-xs text-[#D8EFE4] mt-0.5 truncate">
                {t.portal.govRibbon}
              </p>
            </div>
          </div>

          {/* Right Utility Cluster: Connection Status + Language + Audio */}
          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-1.5 sm:gap-2 shrink-0">
            <span
              role="status"
              className={`inline-flex items-center gap-1.5 px-2 sm:px-3 py-1 rounded-full border text-[11px] sm:text-xs font-bold ${
                backendOnline
                  ? 'bg-[#E4F2EB] text-[#0B382A] border-[#86EFAC]'
                  : 'bg-[#FEF3C7] text-[#854D0E] border-[#F59E0B]'
              }`}
            >
              <span className="relative flex w-2 h-2" aria-hidden="true">
                {backendOnline && (
                  <span className="animate-status-ring absolute inset-0 rounded-full bg-[#138808]" />
                )}
                <span
                  className={`relative inline-flex w-2 h-2 rounded-full ${
                    backendOnline ? 'bg-[#138808]' : 'bg-[#D97706]'
                  }`}
                />
              </span>
              {backendOnline ? t.portal.apiOnline : t.portal.apiOffline}
            </span>

            <div className="flex items-center gap-1.5">
              <div
                role="group"
                aria-label="Language"
                className="inline-flex rounded-lg border border-white/20 bg-[#0B382A] p-0.5"
              >
                {LANGUAGES.map((lang) => {
                  const active = language === lang;
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setLanguage(lang)}
                      aria-pressed={active}
                      className={`min-h-9 px-2 sm:px-2.5 rounded-md text-xs font-bold cursor-pointer press-tactile ${
                        active
                          ? 'bg-[#FDFCF8] text-[#124E3B] shadow-xs'
                          : 'text-[#D8EFE4] hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {t.languageNames[lang]}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleToggleAudio}
                aria-label={audioEnabled ? 'Mute audio' : 'Enable audio'}
                aria-pressed={!audioEnabled}
                className="min-h-9 min-w-9 px-2.5 rounded-lg border border-white/20 bg-[#0B382A] text-white inline-flex items-center justify-center hover:bg-white/15 cursor-pointer press-tactile"
              >
                {audioEnabled ? (
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Desktop Segmented Navigation + Live Pattern Reference Strip (mobile uses bottom thumb dock) */}
      <nav aria-label="Portal Sections" className="hidden md:block bg-[#FAF8F2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EFECE2] border border-[#D6D3C4]">
            <button
              type="button"
              onClick={() => handleNav('scanner')}
              aria-current={screen === 'scanner' ? 'page' : undefined}
              className={`min-h-9 px-4 py-1.5 rounded-lg text-sm font-bold inline-flex items-center gap-2 cursor-pointer press-tactile ${
                screen === 'scanner'
                  ? 'bg-[#124E3B] text-white shadow-xs'
                  : 'bg-transparent text-[#2E3D36] hover:text-[#111C17] hover:bg-white/60'
              }`}
            >
              <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.nav.scan}</span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('dashboard')}
              aria-current={screen === 'dashboard' ? 'page' : undefined}
              className={`min-h-9 px-4 py-1.5 rounded-lg text-sm font-bold inline-flex items-center gap-2 cursor-pointer press-tactile ${
                screen === 'dashboard'
                  ? 'bg-[#124E3B] text-white shadow-xs'
                  : 'bg-transparent text-[#2E3D36] hover:text-[#111C17] hover:bg-white/60'
              }`}
            >
              <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.nav.dashboard}</span>
              {batchCount > 0 && (
                <span
                  className={`ml-0.5 px-2 py-0.5 text-xs rounded-full font-numeric ${
                    screen === 'dashboard'
                      ? 'bg-white text-[#124E3B]'
                      : 'bg-[#124E3B] text-white'
                  }`}
                >
                  {batchCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNav('farm_scan')}
              aria-current={screen === 'farm_scan' ? 'page' : undefined}
              className={`min-h-9 px-4 py-1.5 rounded-lg text-sm font-bold inline-flex items-center gap-2 cursor-pointer press-tactile ${
                screen === 'farm_scan'
                  ? 'bg-[#124E3B] text-white shadow-xs'
                  : 'bg-transparent text-[#2E3D36] hover:text-[#111C17] hover:bg-white/60'
              }`}
            >
              <Sprout className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.nav.farmScan}</span>
              {farmCaptureCount > 0 && (
                <span
                  className={`ml-0.5 px-2 py-0.5 text-xs rounded-full font-numeric ${
                    screen === 'farm_scan'
                      ? 'bg-white text-[#124E3B]'
                      : 'bg-[#124E3B] text-white'
                  }`}
                >
                  {farmCaptureCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNav('farm_split')}
              aria-current={screen === 'farm_split' ? 'page' : undefined}
              className={`min-h-9 px-4 py-1.5 rounded-lg text-sm font-bold inline-flex items-center gap-2 cursor-pointer press-tactile ${
                screen === 'farm_split'
                  ? 'bg-[#124E3B] text-white shadow-xs'
                  : 'bg-transparent text-[#2E3D36] hover:text-[#111C17] hover:bg-white/60'
              }`}
            >
              <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.nav.farmSplit}</span>
            </button>
          </div>

          {/* Signature Mini Pattern Reference Key right inside header bar */}
          <div className="hidden lg:flex items-center gap-2 text-xs font-bold">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border"
              style={{
                backgroundColor: STATE_THEMES.ripe.badgeBgHex,
                borderColor: STATE_THEMES.ripe.badgeBorderHex,
                color: STATE_THEMES.ripe.badgeInkHex,
              }}
            >
              <PatternIcon pattern="criss_cross_grid" size={14} />
              <span>
                {t.batch.ripeLabel}: {t.scanner.patternRipeName}
              </span>
            </span>
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border"
              style={{
                backgroundColor: STATE_THEMES.near_ripe.badgeBgHex,
                borderColor: STATE_THEMES.near_ripe.badgeBorderHex,
                color: STATE_THEMES.near_ripe.badgeInkHex,
              }}
            >
              <PatternIcon pattern="slanting_lines" size={14} />
              <span>
                {t.batch.nearRipeLabel}: {t.scanner.patternNearName}
              </span>
            </span>
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border"
              style={{
                backgroundColor: STATE_THEMES.unripe.badgeBgHex,
                borderColor: STATE_THEMES.unripe.badgeBorderHex,
                color: STATE_THEMES.unripe.badgeInkHex,
              }}
            >
              <PatternIcon pattern="polka_dots" size={14} />
              <span>
                {t.batch.unripeLabel}: {t.scanner.patternUnripeName}
              </span>
            </span>
          </div>
        </div>
      </nav>
    </header>
  );
}
