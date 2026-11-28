import { CheckCircle2, Edit3, RotateCcw, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFarmer } from '../context/FarmerContext';
import { SUPPORTED_LANGUAGES, useLanguage } from '../context/LanguageContext';
import { CROP_IDS, CROPS_DATA } from '../data/cropsData';

export function ProfilePage() {
  const { language, t } = useLanguage();
  const { activeProfile, isGuest, updateProfile, enterGuestMode } = useFarmer();

  const [editing, setEditing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [form, setForm] = useState({ ...activeProfile });

  const showToast = (msg) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(''), 3500);
  };

  const startEditing = () => {
    setForm({ ...activeProfile });
    setStatusMessage('');
    setEditing(true);
  };

  const toggleCrop = (cropId) => {
    setForm((prev) => {
      const exists = prev.crops.includes(cropId);
      const next = exists
        ? prev.crops.filter((c) => c !== cropId)
        : [...prev.crops, cropId];
      return { ...prev, crops: next.length > 0 ? next : [cropId] };
    });
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.village.trim() || !form.district.trim()) return;
    updateProfile({
      fullName: form.fullName.trim(),
      mobile: (form.mobile || '').trim(),
      village: form.village.trim(),
      district: form.district.trim(),
      state: (form.state || 'Odisha').trim(),
      farmSize: String(form.farmSize || '1'),
      preferredLanguage: form.preferredLanguage || language,
      crops: form.crops
    });
    setEditing(false);
    showToast(t('profile.savedMessage'));
  };

  const handleResetGuest = () => {
    const guest = enterGuestMode();
    setForm(guest);
    setEditing(false);
    showToast(t('profile.resetMessage'));
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1F2937] dark:text-white">
            {t('profile.title')}
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
            {t('profile.subtitle')}
          </p>
        </div>

        {!editing && (
          <button
            type="button"
            onClick={startEditing}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold bg-[#166534] hover:bg-[#14532d] text-white dark:bg-[#22C55E] dark:hover:bg-green-400 dark:text-[#0E1511] transition-colors press-feedback"
          >
            <Edit3 className="w-4 h-4" aria-hidden="true" />
            <span>{t('profile.editProfile')}</span>
          </button>
        )}
      </div>

      {statusMessage && (
        <div
          role="status"
          className="flex items-center gap-2 p-3.5 rounded-xl bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-900 text-sm text-[#166534] dark:text-green-300"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}

      <div className="rounded-2xl border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] p-6 space-y-6">
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-gray-100 dark:border-[#26382D]">
          <span className="font-bold text-lg text-[#1F2937] dark:text-white">
            {activeProfile.fullName}
          </span>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-amber-900 dark:bg-yellow-900/40 dark:text-yellow-200">
            {isGuest ? t('common.guestBadge') : t('common.registeredBadge')}
          </span>
        </div>

        {editing ? (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1" htmlFor="prof-name">
                  {t('profile.name')}
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 dark:border-[#26382D] bg-white dark:bg-[#0E1511] px-3.5 py-2.5 text-base"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1" htmlFor="prof-mobile">
                  {t('profile.mobile')}
                </label>
                <input
                  id="prof-mobile"
                  type="tel"
                  value={form.mobile || ''}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 dark:border-[#26382D] bg-white dark:bg-[#0E1511] px-3.5 py-2.5 text-base"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1" htmlFor="prof-village">
                  {t('profile.village')}
                </label>
                <input
                  id="prof-village"
                  type="text"
                  required
                  value={form.village}
                  onChange={(e) => setForm({ ...form, village: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 dark:border-[#26382D] bg-white dark:bg-[#0E1511] px-3.5 py-2.5 text-base"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1" htmlFor="prof-district">
                  {t('profile.district')}
                </label>
                <input
                  id="prof-district"
                  type="text"
                  required
                  value={form.district}
                  onChange={(e) => setForm({ ...form, district: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 dark:border-[#26382D] bg-white dark:bg-[#0E1511] px-3.5 py-2.5 text-base"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1" htmlFor="prof-state">
                  {t('profile.state')}
                </label>
                <input
                  id="prof-state"
                  type="text"
                  required
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 dark:border-[#26382D] bg-white dark:bg-[#0E1511] px-3.5 py-2.5 text-base"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1" htmlFor="prof-size">
                  {t('profile.farmSize')} ({t('common.acres')})
                </label>
                <input
                  id="prof-size"
                  type="number"
                  step="0.5"
                  min="0.5"
                  required
                  value={form.farmSize}
                  onChange={(e) => setForm({ ...form, farmSize: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 dark:border-[#26382D] bg-white dark:bg-[#0E1511] px-3.5 py-2.5 text-base"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1" htmlFor="prof-lang">
                  {t('profile.language')}
                </label>
                <select
                  id="prof-lang"
                  value={form.preferredLanguage}
                  onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 dark:border-[#26382D] bg-white dark:bg-[#0E1511] px-3.5 py-2.5 text-base"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <p className="block text-sm font-medium mb-2">{t('profile.selectedCrops')}</p>
              <div className="grid grid-cols-3 gap-2.5">
                {CROP_IDS.map((id) => {
                  const crop = CROPS_DATA[id];
                  const selected = form.crops.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => toggleCrop(id)}
                      className={`p-2.5 rounded-xl border text-sm font-medium ${
                        selected
                          ? 'border-[#166534] bg-green-50 text-[#166534] dark:border-[#22C55E] dark:bg-green-950/50 dark:text-green-300'
                          : 'border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#0E1511]'
                      }`}
                    >
                      {crop.emoji} {crop.shortName[language] || crop.shortName.en}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl font-semibold text-sm bg-[#166534] hover:bg-[#14532d] text-white dark:bg-[#22C55E] dark:hover:bg-green-400 dark:text-[#0E1511]"
              >
                {t('profile.saveProfile')}
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-5 py-2.5 rounded-xl font-medium text-sm border border-gray-300 dark:border-[#26382D]"
              >
                {t('common.cancel')}
              </button>
            </div>
          </form>
        ) : (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-gray-500 dark:text-gray-400">{t('profile.name')}</dt>
              <dd className="font-semibold mt-0.5">{activeProfile.fullName}</dd>
            </div>
            <div>
              <dt className="text-gray-500 dark:text-gray-400">{t('profile.mobile')}</dt>
              <dd className="font-semibold mt-0.5">
                {activeProfile.mobile || t('profile.noMobile')}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500 dark:text-gray-400">{t('profile.village')}</dt>
              <dd className="font-semibold mt-0.5">{activeProfile.village}</dd>
            </div>
            <div>
              <dt className="text-gray-500 dark:text-gray-400">{t('profile.district')}</dt>
              <dd className="font-semibold mt-0.5">{activeProfile.district}</dd>
            </div>
            <div>
              <dt className="text-gray-500 dark:text-gray-400">{t('profile.state')}</dt>
              <dd className="font-semibold mt-0.5">{activeProfile.state}</dd>
            </div>
            <div>
              <dt className="text-gray-500 dark:text-gray-400">{t('profile.farmSize')}</dt>
              <dd className="font-semibold mt-0.5">
                {activeProfile.farmSize} {t('common.acres')}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500 dark:text-gray-400">{t('profile.language')}</dt>
              <dd className="font-semibold mt-0.5">
                {SUPPORTED_LANGUAGES.find((l) => l.code === language)?.label}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500 dark:text-gray-400">{t('profile.selectedCrops')}</dt>
              <dd className="font-semibold mt-0.5 flex flex-wrap gap-1.5">
                {activeProfile.crops.map((id) => {
                  const crop = CROPS_DATA[id];
                  if (!crop) return null;
                  return (
                    <span
                      key={id}
                      className="px-2.5 py-0.5 rounded-full text-xs bg-green-100 text-[#166534] dark:bg-green-900/40 dark:text-green-300"
                    >
                      {crop.emoji} {crop.shortName[language] || crop.shortName.en}
                    </span>
                  );
                })}
              </dd>
            </div>
          </dl>
        )}
      </div>

      {/* Account Actions */}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleResetGuest}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-medium border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] hover:bg-green-50 dark:hover:bg-[#223328] press-feedback"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>{t('profile.resetGuest')}</span>
        </button>

        <Link
          to="/register"
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-medium border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] hover:bg-green-50 dark:hover:bg-[#223328] press-feedback"
        >
          <UserPlus className="w-4 h-4" aria-hidden="true" />
          <span>{t('profile.switchAccount')}</span>
        </Link>
      </div>
    </div>
  );
}
