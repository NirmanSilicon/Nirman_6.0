import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { speakInLanguage, stopAllMultilingualSpeech } from '../../utils/multilingualTTS';
import { Search, Globe2, X, Check, Volume2, Square, Languages } from 'lucide-react';

interface LanguageModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LanguageModal: React.FC<LanguageModalProps> = ({ isOpen, onClose }) => {
  const {
    currentLanguage,
    audioLanguage,
    changeLanguage,
    changeAudioLanguage,
    allLanguages,
    t,
  } = useLanguage();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<string>('ALL');
  const [isTestingAudio, setIsTestingAudio] = useState(false);

  useEffect(() => {
    if (!isOpen && isTestingAudio) {
      stopAllMultilingualSpeech();
      setIsTestingAudio(false);
    }
  }, [isOpen, isTestingAudio]);

  if (!isOpen) return null;

  const regions = ['ALL', 'India', 'Global', 'Europe', 'East Asia', 'Middle East', 'Africa'];

  const filteredLanguages = allLanguages.filter((lang) => {
    const matchesSearch =
      lang.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lang.nativeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lang.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lang.region.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesRegion =
      selectedRegion === 'ALL' ||
      lang.region.toLowerCase().includes(selectedRegion.toLowerCase());

    return matchesSearch && matchesRegion;
  });

  const handleTestAudio = () => {
    if (isTestingAudio) {
      stopAllMultilingualSpeech();
      setIsTestingAudio(false);
      return;
    }

    speakInLanguage(
      'Welcome to AccessWay Sugamya. All step-free routes and voice directions are now ready in your selected language.',
      {
        languageCode: audioLanguage.code,
        languageName: audioLanguage.name,
        translateFirst: true,
        onStart: () => setIsTestingAudio(true),
        onEnd: () => setIsTestingAudio(false),
        onError: () => setIsTestingAudio(false),
      }
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="language-modal-title"
    >
      <div className="w-full max-w-3xl max-h-[88vh] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-600/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
              <Languages className="w-6 h-6" />
            </div>
            <div>
              <h2 id="language-modal-title" className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                {t('language')} / Website & Audio Language
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                Translates all website text and speaks voice navigation in your chosen language
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close language selector"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Dedicated Audio Voice Language Control Bar */}
        <div className="px-5 sm:px-6 py-3.5 bg-blue-50/70 dark:bg-blue-950/30 border-b border-blue-200/70 dark:border-blue-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-blue-600 text-white shrink-0">
              <Volume2 className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Audio & Voice Guidance Language
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400">
                Auto-syncs with website language, or pick a separate voice language below
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              data-no-translate="true"
              value={audioLanguage.code}
              onChange={(e) => changeAudioLanguage(e.target.value)}
              aria-label="Select audio guidance language"
              className="px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-blue-300 dark:border-blue-700 text-xs font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-600 focus:outline-hidden max-w-[190px]"
            >
              {allLanguages.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.flag} {lang.nativeName} ({lang.name})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleTestAudio}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
                isTestingAudio
                  ? 'bg-rose-600 hover:bg-rose-700 text-white'
                  : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
              }`}
            >
              {isTestingAudio ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Test Audio</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Search & Region Filter */}
        <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 space-y-3.5">
          <div className="relative">
            <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search language name, script, or country (e.g. Hindi, Odia, French, 日本語)..."
              className="w-full pl-11 pr-4 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-blue-600 focus:outline-hidden text-sm sm:text-base"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {regions.map((region) => (
              <button
                key={region}
                onClick={() => setSelectedRegion(region)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  selectedRegion === region
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {region === 'ALL' ? 'All Languages' : region}
              </button>
            ))}
          </div>
        </div>

        {/* Languages Grid */}
        <div className="p-5 sm:p-6 overflow-y-auto max-h-[45vh] grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {filteredLanguages.map((lang) => {
            const isSelected = currentLanguage.code === lang.code;
            return (
              <button
                key={lang.code}
                data-no-translate="true"
                onClick={() => {
                  changeLanguage(lang.code);
                  onClose();
                }}
                className={`p-3.5 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 ring-2 ring-blue-600'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl" role="img" aria-label={lang.name}>
                    {lang.flag}
                  </span>
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                      <span>{lang.nativeName}</span>
                      {lang.dir === 'rtl' && (
                        <span className="text-[10px] uppercase px-1.5 py-0.5 bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 rounded font-bold">
                          RTL
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {lang.name} • {lang.region}
                    </div>
                  </div>
                </div>
                {isSelected && <Check className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <Globe2 className="w-3.5 h-3.5 text-blue-600" />
            <span>Selected website & audio language persists across pages.</span>
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 font-medium text-slate-800 dark:text-slate-200 rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
