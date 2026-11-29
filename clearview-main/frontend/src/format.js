// Indian number formatting (₹8.4 lakh, 1,23,456) and plain dates.
const MONTHS = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
}

const trim = (n) => n.toFixed(2).replace(/\.?0+$/, '')

export function group(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return '—'
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: Math.abs(n) < 100 ? 1 : 0 }).format(n)
}

export function inr(n, lang = 'en') {
  if (n === null || n === undefined) return '—'
  const a = Math.abs(n)
  const [lakh, crore] = lang === 'hi' ? ['लाख', 'करोड़'] : ['lakh', 'crore']
  if (a >= 1e7) return `₹${trim(n / 1e7)} ${crore}`
  if (a >= 1e5) return `₹${trim(n / 1e5)} ${lakh}`
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n)}`
}

export function inrFull(n) {
  if (n === null || n === undefined) return '—'
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(n)}`
}

export function qty(n, unit = '') {
  if (n === null || n === undefined) return '—'
  return `${group(n)}${unit ? ' ' + unit : ''}`
}

export function days(n) {
  if (n === null || n === undefined) return '—'
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}

export function day(iso, lang = 'en', withYear = false) {
  if (!iso) return '—'
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return `${d} ${MONTHS[lang][m - 1]}${withYear ? ' ' + y : ''}`
}

export function dateTime(iso, lang = 'en') {
  if (!iso) return '—'
  const dt = new Date(iso)
  const time = dt.toLocaleTimeString(lang === 'hi' ? 'hi-IN' : 'en-IN', { hour: 'numeric', minute: '2-digit' })
  return `${day(iso.slice(0, 10), lang)}, ${time}`
}

export function daysBetween(fromIso, toIso) {
  const a = new Date(fromIso.slice(0, 10))
  const b = new Date(toIso.slice(0, 10))
  return Math.round((b - a) / 86400000)
}
