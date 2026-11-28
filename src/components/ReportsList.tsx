import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import {
  INCIDENT_CATEGORY_META,
  type ResqReport,
} from '../types/resqnet';
import { getDeliveryStatusLabel, getFreshnessState } from '../utils/reportLogic';

interface ReportsListProps {
  reports: ResqReport[];
  outboxCount: number;
  isOffline: boolean;
  isSyncing: boolean;
  lastSyncMessage: string | null;
  onTriggerSync: () => void;
  selectedReport: ResqReport | null;
  onSelectReport: (report: ResqReport | null) => void;
}

type QueueFilter = 'ALL' | 'OUTBOX' | 'NEARBY' | 'SYNCED';

export const ReportsList: React.FC<ReportsListProps> = ({
  reports,
  outboxCount,
  isOffline,
  isSyncing,
  lastSyncMessage,
  onTriggerSync,
  selectedReport,
  onSelectReport,
}) => {
  const [filter, setFilter] = useState<QueueFilter>('ALL');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reports.filter((r) => {
      if (filter === 'OUTBOX') {
        const isPending =
          r.sync_status === 'PENDING' ||
          r.sync_status === 'LOCAL_ONLY' ||
          r.sync_status === 'RETRY_REQUIRED' ||
          r.sync_status === 'FAILED' ||
          r.sync_status === 'NEARBY_SENT';
        if (!isPending) return false;
      } else if (filter === 'NEARBY') {
        if (r.source_type !== 'BLE_DIRECT' && r.source_type !== 'RELAY') return false;
      } else if (filter === 'SYNCED') {
        if (r.sync_status !== 'SYNCED') return false;
      }

      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.report_id.toLowerCase().includes(q) ||
        r.location_label.toLowerCase().includes(q) ||
        r.incident_type.toLowerCase().includes(q)
      );
    });
  }, [reports, filter, query]);

  const formatShortTime = (iso?: string) => {
    if (!iso) return 'Pending';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Invalid';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      {/* Sync Queue Toolbar */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Local Reports &amp; Sync Outbox
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {reports.length} stored locally · {outboxCount} queued in persistent outbox
            {lastSyncMessage ? ` · ${lastSyncMessage}` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={onTriggerSync}
          disabled={isSyncing || isOffline || outboxCount === 0}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>
            {isSyncing
              ? 'Synchronizing…'
              : isOffline
                ? 'Offline (Queued)'
                : outboxCount > 0
                  ? `Sync ${outboxCount} Pending`
                  : 'All Synced'}
          </span>
        </button>
      </div>

      {/* Filter Tabs & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {(
            [
              { id: 'ALL', label: `All (${reports.length})` },
              { id: 'OUTBOX', label: `Outbox (${outboxCount})` },
              { id: 'NEARBY', label: 'Nearby Received' },
              { id: 'SYNCED', label: 'Synced' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[38px] rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ID, title, or location…"
            aria-label="Search local reports"
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-white"
          />
        </div>
      </div>

      {/* Report List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="font-display text-sm font-semibold text-slate-800 dark:text-slate-200">
            No matching reports in this view
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Adjust the filter or create a new field report offline.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {filtered.map((rep) => {
            const delivery = getDeliveryStatusLabel(rep);
            const freshness = getFreshnessState(rep.observed_at);
            const meta = INCIDENT_CATEGORY_META[rep.incident_type];
            return (
              <button
                key={rep.report_id}
                type="button"
                onClick={() => onSelectReport(rep)}
                className="flex w-full items-start justify-between gap-4 p-4 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                      {rep.report_id}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{meta.shortLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        rep.severity === 'CRITICAL'
                          ? 'font-semibold text-red-600 dark:text-red-400'
                          : rep.severity === 'HIGH'
                            ? 'font-semibold text-orange-600 dark:text-orange-400'
                            : 'text-slate-600 dark:text-slate-300'
                      }
                    >
                      {rep.severity}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        freshness.state === 'STALE' ? 'font-medium text-amber-600 dark:text-amber-400' : ''
                      }
                    >
                      {freshness.label}
                    </span>
                  </div>

                  <h3 className="mt-1 truncate font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {rep.title}
                  </h3>
                  <p className="mt-0.5 truncate text-xs text-slate-600 dark:text-slate-400">
                    {rep.location_label}
                    {rep.resource
                      ? ` — ${rep.resource.resource_type.replace('_', ' ')}: ${rep.resource.available_quantity} ${rep.resource.unit} (${rep.resource.availability_status})`
                      : ''}
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  <div
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                      delivery.tone === 'emerald'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : delivery.tone === 'amber'
                          ? 'text-amber-700 dark:text-amber-400'
                          : delivery.tone === 'blue'
                            ? 'text-blue-700 dark:text-blue-400'
                            : delivery.tone === 'red'
                              ? 'text-red-700 dark:text-red-400'
                              : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {delivery.tone === 'emerald' ? (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : delivery.tone === 'red' ? (
                      <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{delivery.label}</span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                    Obs {formatShortTime(rep.observed_at)} · Srv {formatShortTime(rep.received_at)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Report Detail Modal / Drawer */}
      {selectedReport && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Report ${selectedReport.report_id} details`}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
        >
          <div className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
              <div>
                <p className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  {selectedReport.report_id} · Schema v{selectedReport.schema_version} ·{' '}
                  {selectedReport.source_type}
                </p>
                <h3 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white">
                  {selectedReport.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onSelectReport(null)}
                aria-label="Close report details"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm">
              <p className="leading-relaxed text-slate-700 dark:text-slate-300">
                {selectedReport.description}
              </p>

              <dl className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950">
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Delivery Status</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                    {getDeliveryStatusLabel(selectedReport).label}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Verification State</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                    {selectedReport.verification_status}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Observed (Device)</dt>
                  <dd className="mt-0.5 font-mono tabular-nums text-slate-900 dark:text-white">
                    {new Date(selectedReport.observed_at).toLocaleString()}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Server Received</dt>
                  <dd className="mt-0.5 font-mono tabular-nums text-slate-900 dark:text-white">
                    {selectedReport.received_at
                      ? new Date(selectedReport.received_at).toLocaleString()
                      : 'Not yet received'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Coordinates</dt>
                  <dd className="mt-0.5 font-mono tabular-nums text-slate-900 dark:text-white">
                    {selectedReport.latitude.toFixed(5)}, {selectedReport.longitude.toFixed(5)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Origin / Reporter</dt>
                  <dd className="mt-0.5 text-slate-900 dark:text-white">
                    {selectedReport.reporter_name} ({selectedReport.origin_device_id})
                  </dd>
                </div>
              </dl>

              {selectedReport.last_error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200">
                  Last retry error: {selectedReport.last_error} (retries: {selectedReport.retry_count})
                </div>
              )}

              {selectedReport.reviewer_note && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                  <strong>Control Note:</strong> {selectedReport.reviewer_note}
                </div>
              )}

              <div>
                <h4 className="font-display text-xs font-bold text-slate-900 dark:text-white">
                  Provenance &amp; Audit History
                </h4>
                <ul className="mt-2 space-y-2 border-t border-slate-200 pt-2 dark:border-slate-800">
                  {selectedReport.audit_trail.length === 0 ? (
                    <li className="text-xs text-slate-500">Initial record created.</li>
                  ) : (
                    selectedReport.audit_trail.map((ev) => (
                      <li key={ev.event_id} className="text-xs text-slate-600 dark:text-slate-400">
                        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                          {new Date(ev.timestamp).toLocaleTimeString()}
                        </span>{' '}
                        · <span className="font-semibold text-slate-800 dark:text-slate-200">{ev.action}</span>{' '}
                        by {ev.actor_name} — {ev.note}
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
