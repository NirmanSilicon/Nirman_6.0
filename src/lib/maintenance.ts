// Maintenance tracking for heat-exchange assets: due dates, on-time record, and the heat lost when
// a gas-side exchanger is not cleaned on time (fouling). Fouling rates are screening assumptions.
import type { HeatSource, MaintTask } from '../types';
import { ENGINE } from './matching';

const DAY = 86400000;
export type DueStatus = 'overdue' | 'due-soon' | 'ok';

export interface TaskStatus {
  lastDone: string | null;
  nextDue: Date;
  daysLeft: number; // negative = overdue
  status: DueStatus;
  onTimePct: number | null; // share of past intervals completed on time (10 % grace)
}

export function taskStatus(t: MaintTask, now = Date.now()): TaskStatus {
  const last = t.history[0]?.date ?? null;
  const base = last ? +new Date(last) : now - t.intervalDays * DAY;
  const nextDue = new Date(base + t.intervalDays * DAY);
  const daysLeft = Math.floor((+nextDue - now) / DAY);
  const soon = Math.max(3, Math.min(30, t.intervalDays * 0.2));
  const gaps = t.history.slice(0, -1).map((h, i) => (+new Date(h.date) - +new Date(t.history[i + 1].date)) / DAY);
  const onTimePct = gaps.length ? (gaps.filter((g) => g <= t.intervalDays * 1.1).length / gaps.length) * 100 : null;
  return { lastDone: last, nextDue, daysLeft, status: daysLeft < 0 ? 'overdue' : daysLeft <= soon ? 'due-soon' : 'ok', onTimePct };
}

export const statusLabel: Record<DueStatus, string> = { overdue: 'Overdue', 'due-soon': 'Due soon', ok: 'On schedule' };
export const statusTone: Record<DueStatus, 'red' | 'amber' | 'green'> = { overdue: 'red', 'due-soon': 'amber', ok: 'green' };

/** Routine cleaning of a gas-side exchanger: the tasks whose delay causes fouling losses. */
export const isFoulingTask = (t: MaintTask) => t.assetType === 'Heat exchanger' && !t.needsShutdown && t.intervalDays <= 31;

/** % of heat-transfer capacity lost to deposits, per day since the last cleaning. */
function foulingRate(s: HeatSource | undefined) {
  if (!s) return 0.15;
  if (s.medium === 'liquid') return 0.1;
  return s.contaminant === 'dust' ? 0.45 : s.contaminant === 'corrosive' ? 0.3 : 0.15;
}
const MAX_FOULING = 20;

export interface Fouling { lossPct: number; lostKW: number; ratePerDay: number; atCleanPct: number }
export function foulingNow(t: MaintTask, s: HeatSource | undefined, now = Date.now()): Fouling {
  const days = t.history[0] ? (now - +new Date(t.history[0].date)) / DAY : t.intervalDays;
  const rate = foulingRate(s);
  const lossPct = Math.min(MAX_FOULING, rate * days);
  const recoverable = (s?.powerKW ?? 0) * (s ? ENGINE.exchangerEff[s.medium] : 0.7);
  return { lossPct, lostKW: (recoverable * lossPct) / 100, ratePerDay: rate, atCleanPct: Math.min(MAX_FOULING, rate * t.intervalDays) };
}

/** Exchanger performance (% of clean capacity) for each of the last `days` days — a saw-tooth. */
export function foulingSeries(t: MaintTask, s: HeatSource | undefined, now = Date.now(), days = 90) {
  const rate = foulingRate(s);
  const cleanings = t.history.map((h) => +new Date(h.date)).sort((a, b) => a - b);
  return Array.from({ length: days + 1 }, (_, i) => {
    const day = now - (days - i) * DAY;
    const last = [...cleanings].reverse().find((c) => c <= day);
    const since = last != null ? (day - last) / DAY : t.intervalDays;
    const perf = 100 - Math.min(MAX_FOULING, rate * since);
    return { d: new Date(day).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), perf: +perf.toFixed(1), target: +(100 - rate * t.intervalDays).toFixed(1) };
  });
}

/** Hours per year the heat supply stops for maintenance on this source (tasks needing a shutdown). */
export function maintenanceDowntime(tasks: MaintTask[], sourceId: string) {
  return tasks.filter((t) => t.sourceId === sourceId && t.needsShutdown).reduce((a, t) => a + (365 / t.intervalDays) * t.durationH, 0);
}

/** Overall on-time completion for a set of tasks. */
export function compliance(tasks: MaintTask[]) {
  let ok = 0, n = 0;
  for (const t of tasks) for (let i = 0; i < t.history.length - 1; i++) { n++; if ((+new Date(t.history[i].date) - +new Date(t.history[i + 1].date)) / DAY <= t.intervalDays * 1.1) ok++; }
  return n ? (ok / n) * 100 : null;
}
