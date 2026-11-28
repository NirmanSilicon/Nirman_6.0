import { ArrowLeft, Info, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ThemeToggle } from '../components/ThemeToggle';
import { SUPPORTED_LANGUAGES, useLanguage } from '../context/LanguageContext';
import { useFarmer } from '../context/FarmerContext';
import { CROP_IDS, CROPS_DATA } from '../data/cropsData';

export function RegisterPage() {
  const { language, t } = useLanguage();
  const { registerFarmer, enterGuestMode } = useFarmer();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    mobile: '',
    village: '',
    district: '',
    state: 'Odisha',
    preferredLanguage: language,
    farmSize: '2',
    crops: ['rice']
  });
  const [error, setError] = useState('');

  const toggleCrop = (cropId) => {
    setForm((prev) => {
      const exists = prev.crops.includes(cropId);
      const nextCrops = exists
        ? prev.crops.filter((id) => id !== cropId)
        : [...prev.crops, cropId];
      return { ...prev, crops: nextCrops };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      setError(t('register.validationName'));
      return;
    }
    if (!form.village.trim() || !form.district.trim()) {
      setError(t('register.validationLocation'));
      return;
    }
    const sizeNum = Number(form.farmSize);
    if (!sizeNum || sizeNum <= 0) {
      setError(t('register.validationFarmSize'));
      return;
    }
    if (form.crops.length === 0) {
      setError(t('register.validationCrops'));
      return;
    }

    setError('');
    registerFarmer(form);
    navigate('/dashboard');
  };

  const handleGuest = () => {
    enterGuestMode();
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#F8FAF7] text-[#1F2937] dark:bg-[#0E1511] dark:text-[#F3F4F6]">
      <header className="border-b border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#131D17]">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#166534] dark:text-green-400 hover:underline"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{t('appName')}</span>
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8">
        <div className="rounded-2xl border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-[#1F2937] dark:text-white">
              {t('register.title')}
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
              {t('register.subtitle')}
            </p>
          </div>

          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-900/60 text-xs sm:text-sm text-[#166534] dark:text-green-300">
            <Info className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <p>{t('register.localNotice')}</p>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1" htmlFor="reg-name">
                  {t('register.fullName')} *
                </label>
                <input
                  id="reg-name"
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder={t('register.fullNamePlaceholder')}
                  className="w-full rounded-xl border border-gray-300 dark:border-[#26382D] bg-white dark:bg-[#0E1511] px-3.5 py-2.5 text-base"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1" htmlFor="reg-mobile">
                  {t('register.mobile')}
                </label>
                <input
                  id="reg-mobile"
                  type="tel"
                  inputMode="numeric"
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  placeholder={t('register.mobilePlaceholder')}
                  className="w-full rounded-xl border border-gray-300 dark:border-[#26382D] bg-white dark:bg-[#0E1511] px-3.5 py-2.5 text-base"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1" htmlFor="reg-village">
                  {t('register.village')} *
                </label>
                <input
                  id="reg-village"
                  type="text"
                  value={form.village}
                  onChange={(e) => setForm({ ...form, village: e.target.value })}
                  placeholder={t('register.villagePlaceholder')}
                  className="w-full rounded-xl border border-gray-300 dark:border-[#26382D] bg-white dark:bg-[#0E1511] px-3.5 py-2.5 text-base"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1" htmlFor="reg-district">
                  {t('register.district')} *
                </label>
                <input
                  id="reg-district"
                  type="text"
                  value={form.district}
                  onChange={(e) => setForm({ ...form, district: e.target.value })}
                  placeholder={t('register.districtPlaceholder')}
                  className="w-full rounded-xl border border-gray-300 dark:border-[#26382D] bg-white dark:bg-[#0E1511] px-3.5 py-2.5 text-base"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1" htmlFor="reg-state">
                  {t('register.state')} *
                </label>
                <input
                  id="reg-state"
                  type="text"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  placeholder={t('register.statePlaceholder')}
                  className="w-full rounded-xl border border-gray-300 dark:border-[#26382D] bg-white dark:bg-[#0E1511] px-3.5 py-2.5 text-base"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1" htmlFor="reg-lang">
                  {t('register.preferredLanguage')}
                </label>
                <select
                  id="reg-lang"
                  value={form.preferredLanguage}
                  onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 dark:border-[#26382D] bg-white dark:bg-[#0E1511] px-3.5 py-2.5 text-base"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1" htmlFor="reg-size">
                  {t('register.farmSize')} *
                </label>
                <input
                  id="reg-size"
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={form.farmSize}
                  onChange={(e) => setForm({ ...form, farmSize: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 dark:border-[#26382D] bg-white dark:bg-[#0E1511] px-3.5 py-2.5 text-base"
                />
              </div>
            </div>

            <div>
              <p className="block text-sm font-medium mb-2">
                {t('register.primaryCrops')} *
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {CROP_IDS.map((cropId) => {
                  const crop = CROPS_DATA[cropId];
                  const selected = form.crops.includes(cropId);
                  return (
                    <button
                      key={cropId}
                      type="button"
                      onClick={() => toggleCrop(cropId)}
                      aria-pressed={selected}
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        selected
                          ? 'border-[#166534] bg-green-50 text-[#166534] dark:border-[#22C55E] dark:bg-green-950/50 dark:text-green-300 font-semibold'
                          : 'border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#0E1511] text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      <span className="mr-2">{crop.emoji}</span>
                      <span>{crop.shortName[language] || crop.shortName.en}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 min-h-[48px] rounded-xl font-semibold text-base bg-[#166534] hover:bg-[#14532d] text-white dark:bg-[#22C55E] dark:hover:bg-green-400 dark:text-[#0E1511] transition-colors press-feedback"
            >
              {t('register.submit')}
            </button>
          </form>

          <div className="pt-4 border-t border-gray-200 dark:border-[#26382D] flex flex-col sm:flex-row items-center justify-between gap-3">
            <span className="text-sm text-gray-600 dark:text-gray-400">
              {t('register.orGuest')}
            </span>
            <button
              type="button"
              onClick={handleGuest}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold border border-[#166534] text-[#166534] dark:border-green-400 dark:text-green-300 hover:bg-green-50 dark:hover:bg-[#1E2B22]"
            >
              <UserCheck className="w-4 h-4" aria-hidden="true" />
              <span>{t('register.continueGuest')}</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
