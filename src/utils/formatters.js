const LOCALE_MAP = {
  en: 'en-IN',
  hi: 'hi-IN',
  or: 'or-IN'
};

const OR_WEEKDAYS = ['ରବି', 'ସୋମ', 'ମଙ୍ଗଳ', 'ବୁଧ', 'ଗୁରୁ', 'ଶୁକ୍ର', 'ଶନି'];
const OR_MONTHS = [
  'ଜାନୁଆରୀ',
  'ଫେବୃଆରୀ',
  'ମାର୍ଚ୍ଚ',
  'ଅପ୍ରେଲ',
  'ମେ',
  'ଜୁନ୍',
  'ଜୁଲାଇ',
  'ଅଗଷ୍ଟ',
  'ସେପ୍ଟେମ୍ବର',
  'ଅକ୍ଟୋବର',
  'ନଭେମ୍ବର',
  'ଡିସେମ୍ବର'
];

export function formatLocalizedDate(dateInput, language = 'en', options) {
  const date = dateInput ? new Date(dateInput) : new Date();
  if (language === 'or') {
    if (options && options.hour) {
      const hh = String(date.getHours()).padStart(2, '0');
      const mm = String(date.getMinutes()).padStart(2, '0');
      return `${date.getDate()} ${OR_MONTHS[date.getMonth()]}, ${hh}:${mm}`;
    }
    return `${OR_WEEKDAYS[date.getDay()]}, ${date.getDate()} ${OR_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
  }

  const locale = LOCALE_MAP[language] || 'en-IN';
  try {
    return new Intl.DateTimeFormat(
      locale,
      options || { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }
    ).format(date);
  } catch {
    return date.toDateString();
  }
}

export function formatShortDay(dateStr, language = 'en') {
  const date = new Date(`${dateStr}T00:00:00`);
  if (language === 'or') {
    return `${OR_WEEKDAYS[date.getDay()]}, ${date.getDate()} ${OR_MONTHS[date.getMonth()]}`;
  }
  const locale = LOCALE_MAP[language] || 'en-IN';
  try {
    return new Intl.DateTimeFormat(locale, {
      weekday: 'short',
      day: 'numeric',
      month: 'short'
    }).format(date);
  } catch {
    return dateStr;
  }
}

export function getFirstName(fullName = '') {
  const trimmed = fullName.trim();
  if (!trimmed) return 'Farmer';
  return trimmed.split(/\s+/)[0];
}
