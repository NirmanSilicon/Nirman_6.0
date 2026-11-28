import React, { useEffect, useState } from 'react';
import { AlertTriangle, Building2, Phone, ShieldCheck } from 'lucide-react';
import { createSeedAlerts, PREDEFINED_FACILITIES } from '../data/regionBhubaneswar';
import type { Facility, PublicAlert, ResqReport } from '../types/resqnet';
import { sanitizeForPublicView } from '../utils/reportLogic';

interface PublicSafetyViewProps {
  reports: ResqReport[];
  isOffline: boolean;
}

export const PublicSafetyView: React.FC<PublicSafetyViewProps> = ({ reports, isOffline }) => {
  const [alerts, setAlerts] = useState<PublicAlert[]>(() => createSeedAlerts());
  const [facilities, setFacilities] = useState<Facility[]>(PREDEFINED_FACILITIES);
  const [verifiedIncidents, setVerifiedIncidents] = useState<
    Array<{
      report_id: string;
      incident_type: string;
      title: string;
      location_label: string;
      severity: string;
      observed_at: string;
    }>
  >([]);

  useEffect(() => {
    let active = true;
    if (!isOffline) {
      fetch('/api/public/overview')
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!active || !data) return;
          setFacilities(data.publicFacilities || []);
          setAlerts(data.activeAlerts || []);
          setVerifiedIncidents(data.publicIncidents || []);
        })
        .catch(() => {
          // Fall back cleanly to sanitized local cache
        });
    } else {
      const sanitized = sanitizeForPublicView(reports, PREDEFINED_FACILITIES, alerts);
      setFacilities(sanitized.publicFacilities);
      setAlerts(sanitized.activeAlerts);
      setVerifiedIncidents(sanitized.publicIncidents);
    }
    return () => {
      active = false;
    };
  }, [isOffline, reports]);

  const safeFallback = sanitizeForPublicView(reports, facilities, alerts);
  const shownFacilities = facilities.filter((f) => f.public_approved);
  const shownIncidents =
    verifiedIncidents.length > 0 ? verifiedIncidents : safeFallback.publicIncidents;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Official Public Safety &amp; Verified Shelters
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Public view displays only authority-verified shelters, hospitals, and official advisories. Sensitive responder identities, internal depots, and unverified field reports are excluded.
            </p>
          </div>
        </div>
      </div>

      {/* Active Official Alerts */}
      <section className="space-y-3">
        <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
          Active Official Advisories ({safeFallback.activeAlerts.length})
        </h3>
        {safeFallback.activeAlerts.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            No active public advisories for Bhubaneswar Sector 4.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {safeFallback.activeAlerts.map((alert) => (
              <article
                key={alert.alert_id}
                className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span
                    className={`font-semibold ${
                      alert.severity === 'CRITICAL'
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {alert.category.replace('_', ' ')} · {alert.severity}
                  </span>
                  <span className="font-mono tabular-nums">
                    Expires {new Date(alert.expires_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <h4 className="mt-1.5 font-display text-sm font-bold text-slate-900 dark:text-white">
                  {alert.title}
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {alert.message}
                </p>
                <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                  Issued by {alert.issued_by} · {alert.region}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Approved Public Facilities & Shelters */}
      <section className="space-y-3">
        <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
          Verified Emergency Facilities &amp; Shelters
        </h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shownFacilities.map((fac) => (
            <div
              key={fac.facility_id}
              className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{fac.category.replace('_', ' ')}</span>
              </div>
              <h4 className="mt-1 font-display text-sm font-bold text-slate-900 dark:text-white">
                {fac.name}
              </h4>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{fac.address}</p>
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
                {fac.public_contact ? (
                  <span className="inline-flex items-center gap-1 font-mono font-semibold text-slate-900 dark:text-white">
                    <Phone className="h-3 w-3" aria-hidden="true" />
                    {fac.public_contact}
                  </span>
                ) : (
                  <span className="text-slate-400">Emergency Dispatch</span>
                )}
                {fac.capacity && (
                  <span className="font-mono text-slate-500 tabular-nums">
                    Cap {fac.capacity}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Verified Route & Hazard Notices */}
      <section className="space-y-3">
        <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
          Verified Route Restrictions ({shownIncidents.length})
        </h3>
        <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {shownIncidents.map((inc) => (
            <div key={inc.report_id} className="flex items-center justify-between gap-3 p-3.5 text-xs">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{inc.title}</p>
                  <p className="text-slate-500 dark:text-slate-400">{inc.location_label}</p>
                </div>
              </div>
              <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                {new Date(inc.observed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
