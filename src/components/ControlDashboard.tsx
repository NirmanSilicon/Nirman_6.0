import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Megaphone,
  RefreshCw,
  Search,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';
import {
  INCIDENT_CATEGORY_META,
  type Facility,
  type IncidentCategory,
  type PublicAlert,
  type ResqReport,
  type SeverityLevel,
  type UserSession,
  type VerificationStatus,
} from '../types/resqnet';
import { getFreshnessState, recommendSupplySources } from '../utils/reportLogic';
import { OfflineMap } from './OfflineMap';

interface ControlDashboardProps {
  session: UserSession;
  facilities: Facility[];
  isOffline: boolean;
  isDark?: boolean;
}

export const ControlDashboard: React.FC<ControlDashboardProps> = ({
  session,
  facilities,
  isOffline,
  isDark = false,
}) => {
  const [serverReports, setServerReports] = useState<ResqReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | IncidentCategory>('ALL');
  const [severityFilter, setSeverityFilter] = useState<'ALL' | SeverityLevel>('ALL');
  const [verificationFilter, setVerificationFilter] = useState<'ALL' | VerificationStatus>('ALL');
  const [activeSubTab, setActiveSubTab] = useState<'REPORTS' | 'RESOURCES'>('REPORTS');

  // Review drawer state
  const [reviewTarget, setReviewTarget] = useState<ResqReport | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  // Alert publisher modal
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [alertSeverity, setAlertSeverity] = useState<SeverityLevel>('HIGH');
  const [alertCategory, setAlertCategory] = useState<PublicAlert['category']>('SAFETY_ADVISORY');
  const [alertSubmitting, setAlertSubmitting] = useState(false);
  const [alertFeedback, setAlertFeedback] = useState<string | null>(null);

  const canVerify = session.role === 'CONTROL_OPERATOR' || session.role === 'ADMIN';

  const fetchServerData = async () => {
    if (isOffline || !session.token) {
      setLoading(false);
      setError(
        isOffline
          ? 'Dashboard offline — showing last fetched server records. Connect to load new central submissions.'
          : 'Authenticated online session required to query central control server.'
      );
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/reports', {
        headers: { Authorization: `Bearer ${session.token}` },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
        throw new Error(body.error || 'Failed to fetch central reports');
      }
      const data = (await res.json()) as { reports: ResqReport[]; server_time: string };
      setServerReports(data.reports);
      setLastFetchedAt(data.server_time);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach control server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServerData();
  }, [isOffline, session.token]);

  const metrics = useMemo(() => {
    const now = Date.now();
    const unreviewed = serverReports.filter(
      (r) => r.verification_status === 'UNREVIEWED' || r.verification_status === 'CONFLICTING'
    ).length;
    const critical = serverReports.filter(
      (r) =>
        (r.severity === 'CRITICAL' || r.severity === 'HIGH') &&
        r.verification_status !== 'RESOLVED' &&
        r.verification_status !== 'REJECTED'
    ).length;
    const stale = serverReports.filter(
      (r) => getFreshnessState(r.observed_at, now).state === 'STALE'
    ).length;
    return {
      total: serverReports.length,
      unreviewed,
      critical,
      stale,
    };
  }, [serverReports]);

  const filteredReports = useMemo(() => {
    const q = search.trim().toLowerCase();
    return serverReports.filter((r) => {
      if (categoryFilter !== 'ALL' && r.incident_type !== categoryFilter) return false;
      if (severityFilter !== 'ALL' && r.severity !== severityFilter) return false;
      if (verificationFilter !== 'ALL' && r.verification_status !== verificationFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.report_id.toLowerCase().includes(q) ||
        r.location_label.toLowerCase().includes(q) ||
        r.reporter_name.toLowerCase().includes(q)
      );
    });
  }, [serverReports, categoryFilter, severityFilter, verificationFilter, search]);

  const shortageReports = useMemo(
    () =>
      serverReports.filter(
        (r) =>
          r.resource &&
          (r.resource.availability_status === 'EXHAUSTED' ||
            r.resource.availability_status === 'LOW' ||
            r.resource.availability_status === 'LIMITED' ||
            r.resource.availability_status === 'REQUEST_SUBMITTED')
      ),
    [serverReports]
  );

  const handleVerifyAction = async (nextStatus: VerificationStatus) => {
    if (!reviewTarget || !session.token) return;
    setReviewSubmitting(true);
    setReviewError(null);
    try {
      const res = await fetch(`/api/reports/${reviewTarget.report_id}/verify`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({
          verification_status: nextStatus,
          note: reviewNote,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
        throw new Error(body.error || 'Verification update failed');
      }
      const data = (await res.json()) as { report: ResqReport };
      setServerReports((prev) =>
        prev.map((r) => (r.report_id === data.report.report_id ? data.report : r))
      );
      setReviewTarget(data.report);
      setReviewNote('');
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Unable to save review');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handlePublishAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session.token) return;
    setAlertSubmitting(true);
    setAlertFeedback(null);
    try {
      const res = await fetch('/api/alerts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({
          title: alertTitle,
          message: alertMessage,
          severity: alertSeverity,
          category: alertCategory,
          region: 'Bhubaneswar Sector 4',
          hoursValid: 8,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || 'Failed to publish alert');
      setAlertFeedback(`Published official public alert ${body.alert.alert_id}.`);
      setAlertTitle('');
      setAlertMessage('');
    } catch (err) {
      setAlertFeedback(err instanceof Error ? err.message : 'Failed to publish alert');
    } finally {
      setAlertSubmitting(false);
    }
  };

  const formatTime = (iso?: string) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      {/* Control Header */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Control-Centre Operations Dashboard
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            Displays server-acknowledged records only · Role: {session.role}
            {lastFetchedAt ? ` · Last refresh ${formatTime(lastFetchedAt)}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canVerify && (
            <button
              type="button"
              onClick={() => {
                setAlertFeedback(null);
                setShowAlertModal(true);
              }}
              disabled={isOffline}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 whitespace-nowrap"
            >
              <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Publish Public Alert</span>
            </button>
          )}
          <button
            type="button"
            onClick={fetchServerData}
            disabled={loading || isOffline}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh Server</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200"
        >
          {error}
        </div>
      )}

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Server-Received Reports
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {metrics.total}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Awaiting Verification
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-amber-600 tabular-nums dark:text-amber-400">
            {metrics.unreviewed}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Active Critical / High
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-red-600 tabular-nums dark:text-red-400">
            {metrics.critical}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Stale Observations (&gt;2h)
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {metrics.stale}
          </p>
        </div>
      </div>

      {/* Synchronized Map + Subview Switch */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <OfflineMap
            facilities={facilities}
            reports={filteredReports}
            isDark={isDark}
            compactHeight
            onInspectReport={(rep) => {
              setReviewTarget(rep);
              setReviewError(null);
            }}
          />
        </div>

        <div className="space-y-4 lg:col-span-7">
          {/* Sub-navigation & Filters */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setActiveSubTab('REPORTS')}
                className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors ${
                  activeSubTab === 'REPORTS'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Incoming Reports ({filteredReports.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveSubTab('RESOURCES')}
                className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors ${
                  activeSubTab === 'RESOURCES'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Resource Matching ({shortageReports.length})
              </button>
            </div>

            <div className="relative min-w-[180px] flex-1 sm:max-w-xs">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter ID, facility, reporter…"
                aria-label="Filter server reports"
                className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          {activeSubTab === 'REPORTS' ? (
            <>
              {/* Filter Bar */}
              <div className="grid grid-cols-3 gap-2">
                <select
                  aria-label="Filter by category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | IncidentCategory)}
                  className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <option value="ALL">All Categories</option>
                  {Object.entries(INCIDENT_CATEGORY_META).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.shortLabel}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by severity"
                  value={severityFilter}
                  onChange={(e) => setSeverityFilter(e.target.value as 'ALL' | SeverityLevel)}
                  className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <option value="ALL">All Severities</option>
                  <option value="CRITICAL">Critical</option>
                  <option value="HIGH">High</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="LOW">Low</option>
                </select>

                <select
                  aria-label="Filter by verification state"
                  value={verificationFilter}
                  onChange={(e) =>
                    setVerificationFilter(e.target.value as 'ALL' | VerificationStatus)
                  }
                  className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <option value="ALL">All Verification</option>
                  <option value="UNREVIEWED">Unreviewed</option>
                  <option value="CONFLICTING">Conflicting</option>
                  <option value="VERIFIED">Verified</option>
                  <option value="NEEDS_CLARIFICATION">Needs Clarification</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="REJECTED">Rejected</option>
                </select>
              </div>

              {/* High-Density Server Report Table */}
              {loading ? (
                <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-12 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800"
                    />
                  ))}
                </div>
              ) : filteredReports.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                  No server-received reports match the selected filters.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                        <th className="px-3 py-2.5">Report &amp; Category</th>
                        <th className="px-3 py-2.5">Observed / Received</th>
                        <th className="px-3 py-2.5">Status</th>
                        <th className="px-3 py-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {filteredReports.map((rep) => {
                        const fresh = getFreshnessState(rep.observed_at);
                        return (
                          <tr
                            key={rep.report_id}
                            className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                          >
                            <td className="px-3 py-2.5">
                              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                                <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                                  {rep.report_id}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span
                                  className={
                                    rep.severity === 'CRITICAL'
                                      ? 'font-bold text-red-600 dark:text-red-400'
                                      : 'font-semibold'
                                  }
                                >
                                  {rep.severity}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{INCIDENT_CATEGORY_META[rep.incident_type].shortLabel}</span>
                              </div>
                              <p className="mt-0.5 font-medium text-slate-900 dark:text-white">
                                {rep.title}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {rep.location_label} · {rep.reporter_name} ({rep.source_type})
                              </p>
                            </td>
                            <td className="px-3 py-2.5 font-mono text-[11px] tabular-nums">
                              <div
                                className={
                                  fresh.state === 'STALE'
                                    ? 'font-semibold text-amber-600 dark:text-amber-400'
                                    : 'text-slate-700 dark:text-slate-300'
                                }
                              >
                                Obs: {formatTime(rep.observed_at)} ({fresh.label})
                              </div>
                              <div className="text-slate-500 dark:text-slate-400">
                                Srv: {formatTime(rep.received_at)}
                              </div>
                            </td>
                            <td className="px-3 py-2.5">
                              <span
                                className={`inline-flex items-center gap-1 font-semibold ${
                                  rep.verification_status === 'VERIFIED'
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : rep.verification_status === 'CONFLICTING' ||
                                        rep.verification_status === 'REJECTED'
                                      ? 'text-red-600 dark:text-red-400'
                                      : 'text-amber-700 dark:text-amber-400'
                                }`}
                              >
                                {rep.verification_status === 'VERIFIED' ? (
                                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : rep.verification_status === 'CONFLICTING' ? (
                                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                                {rep.verification_status}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setReviewTarget(rep);
                                  setReviewNote(rep.reviewer_note || '');
                                  setReviewError(null);
                                }}
                                className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                              >
                                Review
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : (
            /* Resource Matching & Advisory Allocation View */
            <div className="space-y-3">
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                <strong>Advisory Decision Support Only:</strong> Candidate supply matches are ranked by reported quantity, distance, data freshness, and nearby road blockages. Reported stock is not guaranteed live — human authorization is required before dispatch.
              </div>

              {shortageReports.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                  No active resource shortages reported on the server.
                </div>
              ) : (
                shortageReports.map((shortage) => {
                  const recs = recommendSupplySources(shortage, serverReports, facilities);
                  return (
                    <div
                      key={shortage.report_id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                            {shortage.report_id} · {shortage.facility_id} ·{' '}
                            {shortage.resource?.availability_status}
                          </p>
                          <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                            {shortage.title}
                          </h4>
                        </div>
                        <span className="font-mono text-xs font-semibold text-red-600 tabular-nums dark:text-red-400">
                          Avail {shortage.resource?.available_quantity} / Need{' '}
                          {shortage.resource?.required_quantity} {shortage.resource?.unit}
                        </span>
                      </div>

                      <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                        <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          Candidate Supply Sources ({recs.length})
                        </p>
                        {recs.length === 0 ? (
                          <p className="mt-1 text-xs text-slate-500">
                            No matching surplus facilities found in synchronized records.
                          </p>
                        ) : (
                          <div className="mt-2 space-y-2">
                            {recs.map((rec) => (
                              <div
                                key={rec.facility.facility_id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-950"
                              >
                                <div className="flex items-start gap-2">
                                  <Truck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                                  <div>
                                    <p className="font-semibold text-slate-900 dark:text-white">
                                      {rec.facility.name}
                                    </p>
                                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                                      {rec.rationale}
                                    </p>
                                    {rec.route_warning && (
                                      <p className="mt-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                                        {rec.route_warning}
                                      </p>
                                    )}
                                  </div>
                                </div>
                                <span className="font-mono text-[11px] font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                                  {rec.distance_km} km · {rec.freshness}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      {/* Verification & Audit Drawer */}
      {reviewTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Verify report ${reviewTarget.report_id}`}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
        >
          <div className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
              <div>
                <p className="font-mono text-xs text-slate-500 tabular-nums">
                  {reviewTarget.report_id} · {reviewTarget.verification_status}
                </p>
                <h3 className="mt-0.5 font-display text-base font-bold text-slate-900 dark:text-white">
                  {reviewTarget.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                aria-label="Close review modal"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <p className="text-sm text-slate-700 dark:text-slate-300">
                {reviewTarget.description}
              </p>

              <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                <div>
                  <span className="text-slate-500">Observed (Device):</span>
                  <p className="font-mono font-medium tabular-nums">
                    {new Date(reviewTarget.observed_at).toLocaleString()}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Received (Server):</span>
                  <p className="font-mono font-medium tabular-nums">
                    {reviewTarget.received_at
                      ? new Date(reviewTarget.received_at).toLocaleString()
                      : 'Pending'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Reporter / Origin:</span>
                  <p className="font-medium">
                    {reviewTarget.reporter_name} ({reviewTarget.origin_device_id})
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Transfer Path:</span>
                  <p className="font-medium">
                    {reviewTarget.source_type} (hops: {reviewTarget.hop_count})
                  </p>
                </div>
              </div>

              {canVerify ? (
                <div className="space-y-3 border-t border-slate-200 pt-3 dark:border-slate-800">
                  <label
                    htmlFor="reviewer-note"
                    className="block font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Official Control-Centre Review Note
                  </label>
                  <textarea
                    id="reviewer-note"
                    rows={2}
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder="Document verification source, dispatch note, or conflict explanation…"
                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                  {reviewError && <p className="font-medium text-red-600">{reviewError}</p>}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={reviewSubmitting}
                      onClick={() => handleVerifyAction('VERIFIED')}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>Verify Report</span>
                    </button>
                    <button
                      type="button"
                      disabled={reviewSubmitting}
                      onClick={() => handleVerifyAction('NEEDS_CLARIFICATION')}
                      className="min-h-[40px] rounded-xl border border-amber-300 bg-amber-50 px-3 font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200"
                    >
                      Needs Clarification
                    </button>
                    <button
                      type="button"
                      disabled={reviewSubmitting}
                      onClick={() => handleVerifyAction('RESOLVED')}
                      className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      Mark Resolved
                    </button>
                    <button
                      type="button"
                      disabled={reviewSubmitting}
                      onClick={() => handleVerifyAction('REJECTED')}
                      className="min-h-[40px] rounded-xl border border-red-300 bg-red-50 px-3 font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ) : (
                <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                  Verification actions require Control-Centre Operator or System Admin permissions. Switch role in Settings to test verification.
                </p>
              )}

              {/* Audit Trail */}
              <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
                <h4 className="font-display font-bold text-slate-900 dark:text-white">
                  Audit History
                </h4>
                <ul className="mt-2 space-y-1.5">
                  {reviewTarget.audit_trail.map((ev) => (
                    <li key={ev.event_id} className="text-slate-600 dark:text-slate-400">
                      <span className="font-mono text-[11px] tabular-nums">
                        {new Date(ev.timestamp).toLocaleTimeString()}
                      </span>{' '}
                      · <strong>{ev.action}</strong> ({ev.actor_name}): {ev.note}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Official Public Alert Modal */}
      {showAlertModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Publish Official Public Alert"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handlePublishAlert}
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Publish Sanitized Public Alert
              </h3>
              <button
                type="button"
                onClick={() => setShowAlertModal(false)}
                aria-label="Close alert publisher"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label htmlFor="alert-cat" className="block text-xs font-semibold">
                Alert Category
              </label>
              <select
                id="alert-cat"
                value={alertCategory}
                onChange={(e) => setAlertCategory(e.target.value as PublicAlert['category'])}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="SAFETY_ADVISORY">Safety Advisory</option>
                <option value="ROAD_CLOSURE">Road Closure Notice</option>
                <option value="SHELTER_OPEN">Verified Shelter Open</option>
                <option value="EVACUATION">Official Evacuation Notice</option>
              </select>
            </div>

            <div>
              <label htmlFor="alert-sev" className="block text-xs font-semibold">
                Severity
              </label>
              <select
                id="alert-sev"
                value={alertSeverity}
                onChange={(e) => setAlertSeverity(e.target.value as SeverityLevel)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="CRITICAL">CRITICAL</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>
            </div>

            <div>
              <label htmlFor="alert-title" className="block text-xs font-semibold">
                Public Headline
              </label>
              <input
                id="alert-title"
                type="text"
                required
                value={alertTitle}
                onChange={(e) => setAlertTitle(e.target.value)}
                placeholder="e.g., Additional Relief Shelter Open at Patia"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div>
              <label htmlFor="alert-msg" className="block text-xs font-semibold">
                Official Public Instructions
              </label>
              <textarea
                id="alert-msg"
                rows={3}
                required
                value={alertMessage}
                onChange={(e) => setAlertMessage(e.target.value)}
                placeholder="Provide clear, verified public guidance without internal responder details…"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            {alertFeedback && (
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                {alertFeedback}
              </p>
            )}

            <button
              type="submit"
              disabled={alertSubmitting}
              className="min-h-[44px] w-full rounded-xl bg-red-600 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {alertSubmitting ? 'Publishing…' : 'Publish to Public View'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
