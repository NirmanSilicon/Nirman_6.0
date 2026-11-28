import type { Facility, Fuel } from '../types';

export const uid = (p = 'id') => `${p}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
export const nowISO = () => new Date().toISOString();
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export const distanceKm = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);
export const bearingDeg = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  (Math.atan2(b.x - a.x, b.y - a.y) * 180) / Math.PI;

const nf = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 });
export const fmt = (v: number | null | undefined, digits = 0) =>
  v == null || !isFinite(v) ? '—' : (digits ? nf1 : nf).format(v);

/** Indian-style currency: ₹ 4.2 Cr / ₹ 18.5 L / ₹ 54,000 */
export function inr(v: number | null | undefined, plain = false): string {
  if (v == null || !isFinite(v)) return '—';
  const sign = v < 0 ? '-' : '';
  const a = Math.abs(v);
  const sym = plain ? 'Rs ' : '₹';
  if (a >= 1e7) return `${sign}${sym}${(a / 1e7).toFixed(a >= 1e9 ? 0 : 2)} Cr`;
  if (a >= 1e5) return `${sign}${sym}${(a / 1e5).toFixed(1)} L`;
  return `${sign}${sym}${nf.format(Math.round(a))}`;
}

export const fmtDate = (iso: string | null | undefined) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return isNaN(+d) ? iso : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};
export const fmtTime = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  return d.toDateString() === today.toDateString()
    ? d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};
export const timeAgo = (iso: string) => {
  const s = (Date.now() - +new Date(iso)) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} d ago`;
  return fmtDate(iso);
};

// Typical CO2 emission factors per kWh of FUEL energy (derived from IPCC 2006 default
// combustion factors; grid factor is an approximate Indian grid average). Editable in the calculator.
export const FUELS: Record<Fuel, { label: string; kgPerKWh: number; costPerKWhTh: number }> = {
  natural_gas: { label: 'Natural gas', kgPerKWh: 0.202, costPerKWhTh: 4.6 },
  coal: { label: 'Coal', kgPerKWh: 0.341, costPerKWhTh: 2.4 },
  fuel_oil: { label: 'Fuel oil', kgPerKWh: 0.279, costPerKWhTh: 6.2 },
  lpg: { label: 'LPG', kgPerKWh: 0.227, costPerKWhTh: 7.1 },
  electricity: { label: 'Grid electricity', kgPerKWh: 0.71, costPerKWhTh: 8.5 },
  biomass: { label: 'Biomass', kgPerKWh: 0.0, costPerKWhTh: 2.1 },
};

export const facilityById = (fs: Facility[], id: string | null | undefined) => fs.find((f) => f.id === id);

export const INDUSTRY_COLORS: Record<string, string> = {
  Steel: '#f97316', Cement: '#fbbf24', Chemical: '#a78bfa', 'Food Processing': '#22d3ee', Textile: '#34d399',
  Paper: '#60a5fa', Dairy: '#67e8f9', Pharmaceutical: '#f472b6', Hospital: '#fb7185', Hotel: '#c084fc', Residential: '#2dd4bf', Institutional: '#818cf8', Other: '#94a3b8',
};

export function downloadFallback(filename: string, data: Blob) {
  const url = URL.createObjectURL(data);
  const a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

type DownloadsNS = { save(r: { filename: string; data: Blob | string }): Promise<{ status: string }> };
let downloadsNS: Promise<DownloadsNS | null> | null = null;
function getDownloads(): Promise<DownloadsNS | null> {
  const w = window as unknown as { claude?: { use(n: string): Promise<unknown> } };
  if (!w.claude?.use) return Promise.resolve(null);
  if (!downloadsNS) downloadsNS = w.claude.use('downloads').then((d) => (d as DownloadsNS) || null).catch(() => null);
  return downloadsNS;
}

/** Saves a file: uses the host's download capability when embedded, falls back to a normal browser download. */
export async function saveFile(filename: string, data: Blob | string): Promise<'saved' | 'declined' | 'fallback'> {
  const ns = await getDownloads();
  if (ns) {
    try { await ns.save({ filename, data }); return 'saved'; }
    catch (e) { const code = (e as { code?: string })?.code; if (code === 'declined') return 'declined'; }
  }
  downloadFallback(filename, typeof data === 'string' ? new Blob([data], { type: 'text/plain' }) : data);
  return 'fallback';
}
