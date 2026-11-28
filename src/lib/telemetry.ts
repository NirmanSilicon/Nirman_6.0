// SIMULATED telemetry for registered heat sources. No sensors or SCADA are connected in this MVP:
// series are generated deterministically from the registration (pattern, schedule, seasonality)
// so every viewer sees the same history. A real deployment would replace `history()` with an
// ingest API (OPC-UA / MQTT gateway → time-series DB).
import type { HeatSource } from '../types';

export interface TelemetryPoint { t: number; tempC: number; powerKW: number; running: boolean }

function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed: number) { let a = seed || 1; return () => { a ^= a << 13; a ^= a >>> 17; a ^= a << 5; return ((a >>> 0) % 100000) / 100000; }; }

const STEP_MIN = 15;
export const hasTelemetry = (s: HeatSource) => s.tempC != null && s.powerKW != null && s.hoursPerDay != null;

/** Is the source scheduled to run at this timestamp? (shift window + planned outage days) */
function scheduled(s: HeatSource, t: number, r: () => number) {
  const d = new Date(t);
  const hour = d.getHours() + d.getMinutes() / 60;
  const hpd = s.hoursPerDay ?? 24;
  const start = 6 - (hpd - 16) / 2; // centre the operating window on the day shift
  const inShift = hpd >= 24 || (((hour - start + 24) % 24) < hpd);
  const dayOfYear = Math.floor(t / 86400000);
  const offDays = 365 - (s.daysPerYear ?? 365);
  const outage = offDays > 0 && (hash(s.id + ':' + dayOfYear) % 365) < offDays; // planned outage days
  let run = inShift && !outage;
  if (s.pattern === 'intermittent' && run) run = r() > 0.32;
  return run;
}

/** Deterministic history: one point per 15 min. */
export function history(s: HeatSource, hours = 24, end = Date.now()): TelemetryPoint[] {
  if (!hasTelemetry(s)) return [];
  const stepMs = STEP_MIN * 60000;
  const endAligned = Math.floor(end / stepMs) * stepMs;
  const n = Math.round((hours * 60) / STEP_MIN);
  const amp = { low: 0.04, medium: 0.08, high: 0.14 }[s.seasonal];
  const out: TelemetryPoint[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const t = endAligned - i * stepMs;
    const r = rng(hash(s.id + ':' + t));
    const running = scheduled(s, t, r);
    const wave = Math.sin((t / 3600000 / 24) * Math.PI * 2) * amp * 0.5;
    const batchDip = s.pattern === 'batch' ? (r() < 0.12 ? -0.25 : 0) : 0;
    const p = running ? s.powerKW! * Math.max(0.15, 0.93 + wave + batchDip + (r() - 0.5) * amp) : 0;
    const temp = running ? s.tempC! * (0.97 + wave * 0.4 + (r() - 0.5) * amp * 0.4) : Math.max(35, s.tempC! * 0.18);
    out.push({ t, tempC: Math.round(temp * 10) / 10, powerKW: Math.round(p), running });
  }
  return out;
}

export interface AvailabilityStats {
  availabilityPct: number; // share of 7-day intervals running
  hours24: number; // operating hours in the last 24 h
  avgPowerRunning: number;
  powerCV: number; // coefficient of variation while running
  dips: number; // intervals below 70 % of registered power while running
  current: TelemetryPoint | null;
  byDay: { day: string; hours: number }[];
}
export function availabilityStats(s: HeatSource, end = Date.now()): AvailabilityStats | null {
  if (!hasTelemetry(s)) return null;
  const wk = history(s, 24 * 7, end);
  const run = wk.filter((p) => p.running);
  const avg = run.reduce((a, p) => a + p.powerKW, 0) / Math.max(1, run.length);
  const sd = Math.sqrt(run.reduce((a, p) => a + (p.powerKW - avg) ** 2, 0) / Math.max(1, run.length));
  const last24 = wk.slice(-96);
  const byDay: { day: string; hours: number }[] = [];
  for (let d = 6; d >= 0; d--) {
    const seg = wk.slice(wk.length - (d + 1) * 96, wk.length - d * 96);
    byDay.push({ day: new Date(seg[0]?.t ?? end).toLocaleDateString('en-IN', { weekday: 'short' }), hours: (seg.filter((p) => p.running).length * STEP_MIN) / 60 });
  }
  return {
    availabilityPct: (run.length / wk.length) * 100,
    hours24: (last24.filter((p) => p.running).length * STEP_MIN) / 60,
    avgPowerRunning: avg, powerCV: avg ? sd / avg : 0,
    dips: run.filter((p) => p.powerKW < s.powerKW! * 0.7).length,
    current: wk[wk.length - 1] ?? null, byDay,
  };
}

/** Share of a consumer's demand window (centred on the day shift) during which the source was running, last 7 days. */
export function whenNeededCoverage(s: HeatSource, demandHoursPerDay: number, end = Date.now()) {
  const wk = history(s, 24 * 7, end);
  const start = 6 - (demandHoursPerDay - 16) / 2; // same day-shift centring as supplier schedules
  const inDemand = wk.filter((p) => { const d = new Date(p.t); const h = d.getHours() + d.getMinutes() / 60; return demandHoursPerDay >= 24 || ((h - start + 24) % 24) < demandHoursPerDay; });
  return inDemand.length ? (inDemand.filter((p) => p.running).length / inDemand.length) * 100 : 0;
}

/** "Live" reading for the current second (simulated sensor jitter around the latest 15-min value). */
export function liveReading(s: HeatSource, now = Date.now()): TelemetryPoint | null {
  if (!hasTelemetry(s)) return null;
  const base = history(s, 0.25, now).slice(-1)[0];
  if (!base) return null;
  const r = rng(hash(s.id + ':live:' + Math.floor(now / 2000)));
  if (!base.running) return { ...base, t: now };
  return { t: now, running: true, tempC: Math.round(base.tempC * (1 + (r() - 0.5) * 0.012) * 10) / 10, powerKW: Math.round(base.powerKW * (1 + (r() - 0.5) * 0.03)) };
}
