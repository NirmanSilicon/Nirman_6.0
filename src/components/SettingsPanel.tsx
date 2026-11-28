import React, { useEffect, useState } from 'react';
import {
  Database,
  LogOut,
  Map as MapIcon,
  Moon,
  Shield,
  Sun,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { OFFLINE_MAP_PACKAGE } from '../data/regionBhubaneswar';
import { localDb } from '../db/localDb';
import type { UserRole, UserSession } from '../types/resqnet';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsPanelProps {
  session: UserSession;
  isDark: boolean;
  onToggleDark: () => void;
  simulatedOffline: boolean;
  onToggleSimulatedOffline: () => void;
  simulateServerFailure: boolean;
  onToggleSimulateServerFailure: () => void;
  onSwitchRoleProfile: (email: string) => void;
  onSignOut: () => void;
}

const ROLE_PROFILES: Array<{
  email: string;
  role: UserRole;
  label: string;
  desc: string;
}> = [
  {
    email: 'responder@resqnet.org',
    role: 'FIELD_RESPONDER',
    label: 'Field Responder',
    desc: 'Offline maps, field incident/waypoint reporting, nearby peer transfer.',
  },
  {
    email: 'facility@resqnet.org',
    role: 'FACILITY_OPERATOR',
    label: 'Facility Operator',
    desc: 'Hospital, warehouse, and shelter stock & capacity updates.',
  },
  {
    email: 'control@resqnet.org',
    role: 'CONTROL_OPERATOR',
    label: 'Control-Centre Operator',
    desc: 'Verify incoming reports, audit trail, supply matching, public alerts.',
  },
  {
    email: 'admin@resqnet.org',
    role: 'ADMIN',
    label: 'System Administrator',
    desc: 'Full operational oversight and configuration.',
  },
];

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  session,
  isDark,
  onToggleDark,
  simulatedOffline,
  onToggleSimulatedOffline,
  simulateServerFailure,
  onToggleSimulateServerFailure,
  onSwitchRoleProfile,
  onSignOut,
}) => {
  const [diag, setDiag] = useState<{
    dbName: string;
    schemaVersion: number;
    reportsCount: number;
    outboxCount: number;
    facilitiesCount: number;
    transferLogsCount: number;
  } | null>(null);

  useEffect(() => {
    localDb.getDiagnostics().then(setDiag);
  }, []);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Session & Provisioning */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Shield className="h-4 w-4" aria-hidden="true" />
              <span>Provisioned Responder Identity</span>
            </div>
            <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
              {session.name}
            </h2>
            <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {session.userId} · {session.role} · Device {session.deviceId} · Region {session.region}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Offline session expires: {new Date(session.expiresAt).toLocaleString()} · Auth Token:{' '}
              {session.token ? 'Active in memory' : 'Offline cached profile'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <PWAInstallButton />
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Role Switcher for Multi-Role Testing */}
        <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
          <h3 className="font-display text-xs font-bold text-slate-900 dark:text-white">
            Switch Provisioned Role Profile (Online Required for Token Issue)
          </h3>
          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
            {ROLE_PROFILES.map((p) => {
              const active = session.role === p.role;
              return (
                <button
                  key={p.email}
                  type="button"
                  disabled={simulatedOffline}
                  onClick={() => onSwitchRoleProfile(p.email)}
                  className={`rounded-xl border p-3 text-left transition-colors disabled:opacity-50 ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200'
                  }`}
                >
                  <p className="text-xs font-bold">{p.label}</p>
                  <p
                    className={`mt-0.5 text-[11px] ${
                      active
                        ? 'text-slate-300 dark:text-slate-700'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {p.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Field Environment Controls & QA Simulation */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
          Field Connectivity &amp; Display Controls
        </h3>
        <div className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
          <div className="flex items-center justify-between gap-4 py-3">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Simulate Offline Field Mode (Airplane Mode Test)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Blocks outgoing internet sync requests so you can verify local persistence, offline maps, and outbox queueing.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={simulatedOffline}
              onClick={onToggleSimulatedOffline}
              className={`inline-flex min-h-[44px] min-w-[120px] items-center justify-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                simulatedOffline
                  ? 'bg-amber-600 text-white'
                  : 'border border-slate-300 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {simulatedOffline ? <WifiOff className="h-4 w-4" /> : <Wifi className="h-4 w-4" />}
              <span>{simulatedOffline ? 'Offline Active' : 'Online'}</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 py-3">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Simulate Server Sync Failure (Backoff Test)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Forces sync attempts to fail with a transient 503 error so queued reports stay in outbox with exponential backoff.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={simulateServerFailure}
              onClick={onToggleSimulateServerFailure}
              className={`inline-flex min-h-[44px] min-w-[120px] items-center justify-center rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                simulateServerFailure
                  ? 'bg-red-600 text-white'
                  : 'border border-slate-300 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {simulateServerFailure ? 'Failing Sync' : 'Normal Sync'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 py-3">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                High-Contrast Night / Daylight Field Theme
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Switch between daylight outdoor contrast and low-glare night operations.
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleDark}
              className="inline-flex min-h-[44px] min-w-[120px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              <span>{isDark ? 'Daylight Mode' : 'Night Mode'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Offline Map Package & Local Storage Diagnostics */}
      <div className="grid gap-5 sm:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <MapIcon className="h-4 w-4" aria-hidden="true" />
            <span>Preloaded Offline Map Package</span>
          </div>
          <h3 className="mt-1.5 font-display text-sm font-bold text-slate-900 dark:text-white">
            {OFFLINE_MAP_PACKAGE.regionName}
          </h3>
          <dl className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex justify-between">
              <dt>Package ID</dt>
              <dd className="font-mono">{OFFLINE_MAP_PACKAGE.packageId}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Version</dt>
              <dd className="font-mono">{OFFLINE_MAP_PACKAGE.version}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Footprint</dt>
              <dd className="font-mono">{OFFLINE_MAP_PACKAGE.sizeLabel}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Remote Tiles Needed</dt>
              <dd className="font-semibold text-emerald-700 dark:text-emerald-400">None (0)</dd>
            </div>
          </dl>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Database className="h-4 w-4" aria-hidden="true" />
            <span>Local Persistent Database (IndexedDB)</span>
          </div>
          <h3 className="mt-1.5 font-display text-sm font-bold text-slate-900 dark:text-white">
            {diag?.dbName || 'resqnet_field_db'} (Schema v{diag?.schemaVersion || 1})
          </h3>
          <dl className="mt-3 space-y-1.5 font-mono text-xs text-slate-600 tabular-nums dark:text-slate-400">
            <div className="flex justify-between">
              <dt className="font-sans">Stored Reports</dt>
              <dd>{diag?.reportsCount ?? '—'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="font-sans">Pending Outbox</dt>
              <dd>{diag?.outboxCount ?? '—'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="font-sans">Cached Facilities</dt>
              <dd>{diag?.facilitiesCount ?? '—'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="font-sans">Peer Transfer Logs</dt>
              <dd>{diag?.transferLogsCount ?? '—'}</dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Honest Architecture & Limitations Matrix */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
          Operational Scope &amp; Honest Connectivity Model
        </h3>
        <ul className="mt-2 list-disc space-y-1 pl-4">
          <li>
            <strong>Offline-first storage:</strong> Reports and regional vector maps persist in browser IndexedDB and Service Worker cache without internet.
          </li>
          <li>
            <strong>Nearby transfer:</strong> Multi-tab local peer exchange demonstrates pairing, compact JSON framing, schema validation, deduplication, and ACK; hardware Android BLE GATT background transfer requires a native Android/Flutter wrapper.
          </li>
          <li>
            <strong>Backend &amp; Dashboard:</strong> Server persistence runs on Express + SQLite with idempotent report IDs, role-based access, separate observed vs received timestamps, and full audit trails.
          </li>
        </ul>
      </section>
    </div>
  );
};
