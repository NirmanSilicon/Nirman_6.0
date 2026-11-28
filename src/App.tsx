import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ClipboardList,
  LayoutDashboard,
  Map as MapIcon,
  PlusCircle,
  Radio,
  Settings,
  Shield,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AuthGate } from './components/AuthGate';
import { ControlDashboard } from './components/ControlDashboard';
import { NearbyTransferPanel } from './components/NearbyTransferPanel';
import { OfflineMap } from './components/OfflineMap';
import { PublicSafetyView } from './components/PublicSafetyView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ReportForm } from './components/ReportForm';
import { ReportsList } from './components/ReportsList';
import { SettingsPanel } from './components/SettingsPanel';
import { localDb } from './db/localDb';
import { NearbyPeerManager, type DiscoveredPeer } from './services/peerTransfer';
import { pullServerReportsIntoLocal, runOutboxSync } from './services/syncEngine';
import type { Facility, ResqReport, UserSession } from './types/resqnet';

type ActiveTab =
  | 'MAP'
  | 'REPORTS'
  | 'NEW_REPORT'
  | 'NEARBY'
  | 'DASHBOARD'
  | 'PUBLIC'
  | 'SETTINGS';

export default function App() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [publicGuestMode, setPublicGuestMode] = useState(false);
  const [bootstrapping, setBootstrapping] = useState(true);

  const [activeTab, setActiveTab] = useState<ActiveTab>('MAP');
  const [reports, setReports] = useState<ResqReport[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [outboxCount, setOutboxCount] = useState(0);
  const [selectedReport, setSelectedReport] = useState<ResqReport | null>(null);
  const [preselectedFacility, setPreselectedFacility] = useState<Facility | null>(null);

  const [browserOnline, setBrowserOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [simulatedOffline, setSimulatedOffline] = useState<boolean>(() => {
    try {
      return typeof sessionStorage !== 'undefined' && sessionStorage.getItem('resqnet_sim_offline') === '1';
    } catch {
      return false;
    }
  });
  const [simulateServerFailure, setSimulateServerFailure] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    try {
      sessionStorage.setItem('resqnet_sim_offline', simulatedOffline ? '1' : '0');
    } catch {
      // ignore storage quota errors
    }
  }, [simulatedOffline]);

  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncMessage, setLastSyncMessage] = useState<string | null>(null);
  const [peers, setPeers] = useState<DiscoveredPeer[]>([]);
  const [nearbyToast, setNearbyToast] = useState<string | null>(null);

  const peerManagerRef = useRef<NearbyPeerManager | null>(null);
  const isOffline = !browserOnline || simulatedOffline;

  const queryParams =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const deviceParam = queryParams?.get('device') || undefined;
  const autostartParam = queryParams?.get('autostart') === '1';
  const roleParam = queryParams?.get('role');

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  // Real browser connectivity listeners
  useEffect(() => {
    const onOnline = () => setBrowserOnline(true);
    const onOffline = () => setBrowserOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const refreshLocalData = useCallback(async () => {
    const [allReports, outbox, facs] = await Promise.all([
      localDb.getAllReports(),
      localDb.getOutbox(),
      localDb.getFacilities(),
    ]);
    setReports(allReports);
    setOutboxCount(outbox.length);
    setFacilities(facs);
  }, []);

  // Bootstrap IndexedDB & optional ?autostart=1 or offline provisioned profile
  useEffect(() => {
    let active = true;
    (async () => {
      await localDb.ensureSeeded();
      await refreshLocalData();

      if (autostartParam && !simulatedOffline && navigator.onLine) {
        const email =
          roleParam === 'control'
            ? 'control@resqnet.org'
            : roleParam === 'facility'
              ? 'facility@resqnet.org'
              : 'responder@resqnet.org';
        try {
          const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, passcode: 'RESQ-2026' }),
          });
          if (res.ok && active) {
            const data = await res.json();
            const sess: UserSession = {
              userId: data.user.userId,
              name: data.user.name,
              email: data.user.email,
              role: data.user.role,
              region: data.user.region,
              deviceId: deviceParam || data.user.deviceId,
              token: data.token,
              provisionedAt: data.provisionedAt,
              expiresAt: data.expiresAt,
            };
            await localDb.saveProvisionedProfile({
              userId: sess.userId,
              name: sess.name,
              email: sess.email,
              role: sess.role,
              region: sess.region,
              deviceId: sess.deviceId,
              provisionedAt: sess.provisionedAt,
              expiresAt: sess.expiresAt,
            });
            setSession(sess);
            if (roleParam === 'control') setActiveTab('DASHBOARD');
          }
        } catch {
          // If offline during autostart, fall through to provisioned profile check
        }
      }

      if (active) {
        const cachedProfile = await localDb.getProvisionedProfile();
        if (cachedProfile && Date.parse(cachedProfile.expiresAt) > Date.now()) {
          // Restore offline-capable profile; if online without token, keep user in offline-ready state until re-auth or autostart
          setSession((prev) =>
            prev
              ? prev
              : {
                  ...cachedProfile,
                  deviceId: deviceParam || cachedProfile.deviceId,
                  token: null,
                }
          );
        }
        setBootstrapping(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [autostartParam, deviceParam, roleParam, refreshLocalData]);

  // Run outbox sync automatically when connectivity returns
  const triggerSync = useCallback(async () => {
    if (!session) return;
    setIsSyncing(true);
    const result = await runOutboxSync({
      token: session.token,
      isOffline,
      simulateServerFailure,
    });
    setLastSyncMessage(result.message);
    if (session.token && !isOffline && !simulateServerFailure) {
      await pullServerReportsIntoLocal(session.token);
    }
    await refreshLocalData();
    setIsSyncing(false);
  }, [session, isOffline, simulateServerFailure, refreshLocalData]);

  useEffect(() => {
    if (autostartParam && !isOffline && session && !session.token) {
      fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: session.email, passcode: 'RESQ-2026' }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.token) {
            setSession((prev) => (prev ? { ...prev, token: data.token } : prev));
          }
        })
        .catch(() => undefined);
    }
  }, [autostartParam, isOffline, session?.email, session?.token]);

  useEffect(() => {
    if (session?.token && !isOffline && outboxCount > 0 && !simulateServerFailure) {
      triggerSync();
    }
  }, [isOffline, session?.token]);

  // Nearby Peer Transfer manager lifecycle
  useEffect(() => {
    if (!session) return;
    const mgr = new NearbyPeerManager({
      deviceId: session.deviceId,
      responderName: session.name,
      role: session.role,
      onPeersChange: (list) => setPeers(list),
      onIncomingReport: async (rep, fromDeviceId, status) => {
        await refreshLocalData();
        setNearbyToast(
          status === 'CONFLICT_FLAGGED'
            ? `Received conflicting report ${rep.report_id} from ${fromDeviceId} (flagged for review).`
            : `Received nearby report ${rep.report_id} from ${fromDeviceId} and saved locally.`
        );
      },
      onAckReceived: async (reportId, fromDeviceId, status) => {
        await refreshLocalData();
        setNearbyToast(`Peer ${fromDeviceId} acknowledged ${reportId} (${status}).`);
      },
    });
    mgr.start();
    peerManagerRef.current = mgr;
    return () => {
      mgr.stop();
      peerManagerRef.current = null;
    };
  }, [session?.deviceId, session?.name, session?.role, refreshLocalData]);

  const handleAuthenticated = async (newSession: UserSession) => {
    await localDb.saveProvisionedProfile({
      userId: newSession.userId,
      name: newSession.name,
      email: newSession.email,
      role: newSession.role,
      region: newSession.region,
      deviceId: newSession.deviceId,
      provisionedAt: newSession.provisionedAt,
      expiresAt: newSession.expiresAt,
    });
    setSession(newSession);
    setPublicGuestMode(false);
    if (newSession.role === 'CONTROL_OPERATOR' || newSession.role === 'ADMIN') {
      setActiveTab('DASHBOARD');
    } else {
      setActiveTab('MAP');
    }
    if (newSession.token && !isOffline) {
      await pullServerReportsIntoLocal(newSession.token);
      await refreshLocalData();
    }
  };

  const handleSwitchRoleProfile = async (email: string) => {
    if (isOffline) return;
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, passcode: 'RESQ-2026' }),
      });
      if (!res.ok) return;
      const data = await res.json();
      await handleAuthenticated({
        userId: data.user.userId,
        name: data.user.name,
        email: data.user.email,
        role: data.user.role,
        region: data.user.region,
        deviceId: data.user.deviceId,
        token: data.token,
        provisionedAt: data.provisionedAt,
        expiresAt: data.expiresAt,
      });
    } catch {
      // Ignore transient switch error
    }
  };

  const handleSignOut = async () => {
    if (session?.token && !isOffline) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.token}` },
      }).catch(() => undefined);
    }
    await localDb.saveProvisionedProfile(null);
    setSession(null);
    setPublicGuestMode(false);
  };

  if (bootstrapping) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-50 text-sm font-medium text-slate-600 dark:bg-slate-950 dark:text-slate-300">
        Initializing local RESQNET storage and offline map…
      </div>
    );
  }

  if (!session && publicGuestMode) {
    return (
      <div className="min-h-dvh bg-slate-50 dark:bg-slate-950">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
          <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6">
            <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
              RESQNET
            </span>
            <button
              type="button"
              onClick={() => setPublicGuestMode(false)}
              className="min-h-[40px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white dark:bg-slate-100 dark:text-slate-900 whitespace-nowrap shrink-0"
            >
              Responder Sign-In
            </button>
          </div>
        </header>
        <main className="px-4 py-6 sm:px-6">
          <PublicSafetyView reports={reports} isOffline={isOffline} />
        </main>
      </div>
    );
  }

  if (!session) {
    return (
      <AuthGate
        onAuthenticated={handleAuthenticated}
        onOpenPublicView={() => setPublicGuestMode(true)}
        defaultDeviceId={deviceParam}
      />
    );
  }

  const desktopNavItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'MAP', label: 'Map' },
    { id: 'REPORTS', label: 'Reports' },
    { id: 'NEARBY', label: 'Nearby' },
    { id: 'DASHBOARD', label: 'Dashboard' },
    { id: 'PUBLIC', label: 'Public' },
  ];

  return (
    <div className="min-h-dvh bg-slate-50 pb-20 text-slate-900 md:pb-8 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex h-[52px] max-w-7xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('MAP')}
            className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            RESQNET
          </button>

          {/* Zone 2: 5 concise single-line text links (Desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 md:flex"
          >
            {desktopNavItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[40px] text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === item.id
                    ? 'text-red-600 underline decoration-2 underline-offset-8 dark:text-red-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {item.label}
                {item.id === 'REPORTS' && outboxCount > 0 ? ` (${outboxCount})` : ''}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setActiveTab('SETTINGS')}
              className={`min-h-[40px] text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'SETTINGS'
                  ? 'text-red-600 underline decoration-2 underline-offset-8 dark:text-red-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Settings
            </button>
          </nav>

          {/* Zone 3: Single primary action button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('NEW_REPORT')}
              className="hidden min-h-[40px] items-center justify-center rounded-xl bg-red-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-red-700 md:inline-flex whitespace-nowrap shrink-0"
            >
              New Report
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('SETTINGS')}
              aria-label="Open responder settings and connectivity controls"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 md:hidden dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Settings className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main className="mx-auto max-w-7xl space-y-4 px-3 py-4 sm:px-6">
        {/* Honest Offline / Sync Context Strip inside workspace (non-sticky, respects mobile sticky cap) */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            {isOffline ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-400">
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                Offline Mode — Using local database &amp; preloaded map
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
                Connected — Sync Ready
              </span>
            )}
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-slate-600 tabular-nums dark:text-slate-400">
              {session.role} ({session.deviceId})
            </span>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-slate-600 tabular-nums dark:text-slate-400">
              Outbox: {outboxCount}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => setSimulatedOffline((v) => !v)}
              className="min-h-[36px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
            >
              {simulatedOffline ? 'Restore Link' : 'Test Offline'}
            </button>
            {outboxCount > 0 && !isOffline && (
              <button
                type="button"
                onClick={triggerSync}
                disabled={isSyncing}
                className="min-h-[36px] rounded-lg bg-slate-900 px-2.5 text-[11px] font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 whitespace-nowrap"
              >
                {isSyncing ? 'Syncing…' : `Sync (${outboxCount})`}
              </button>
            )}
          </div>
        </div>

        {nearbyToast && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-medium text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-200"
          >
            <span>{nearbyToast}</span>
            <button
              type="button"
              onClick={() => setNearbyToast(null)}
              className="font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Active Screen */}
        {activeTab === 'MAP' && (
          <div className="space-y-3">
            <OfflineMap
              facilities={facilities}
              reports={reports}
              isDark={isDark}
              onSelectFacilityForReport={(fac) => {
                setPreselectedFacility(fac);
                setActiveTab('NEW_REPORT');
              }}
              onInspectReport={(rep) => {
                setSelectedReport(rep);
                setActiveTab('REPORTS');
              }}
            />
          </div>
        )}

        {activeTab === 'REPORTS' && (
          <ReportsList
            reports={reports}
            outboxCount={outboxCount}
            isOffline={isOffline}
            isSyncing={isSyncing}
            lastSyncMessage={lastSyncMessage}
            onTriggerSync={triggerSync}
            selectedReport={selectedReport}
            onSelectReport={setSelectedReport}
          />
        )}

        {activeTab === 'NEW_REPORT' && (
          <ReportForm
            session={session}
            facilities={facilities}
            reports={reports}
            isOffline={isOffline}
            isDark={isDark}
            preselectedFacility={preselectedFacility}
            onClearPreselectedFacility={() => setPreselectedFacility(null)}
            onReportSaved={async (_rep, shouldSync) => {
              await refreshLocalData();
              if (shouldSync) {
                await triggerSync();
              }
            }}
          />
        )}

        {activeTab === 'NEARBY' && (
          <NearbyTransferPanel
            session={session}
            reports={reports}
            peers={peers}
            peerManager={peerManagerRef.current}
            onRefreshData={refreshLocalData}
          />
        )}

        {activeTab === 'DASHBOARD' && (
          <ControlDashboard
            session={session}
            facilities={facilities}
            isOffline={isOffline}
            isDark={isDark}
          />
        )}

        {activeTab === 'PUBLIC' && (
          <PublicSafetyView reports={reports} isOffline={isOffline} />
        )}

        {activeTab === 'SETTINGS' && (
          <SettingsPanel
            session={session}
            isDark={isDark}
            onToggleDark={() => setIsDark((v) => !v)}
            simulatedOffline={simulatedOffline}
            onToggleSimulatedOffline={() => setSimulatedOffline((v) => !v)}
            simulateServerFailure={simulateServerFailure}
            onToggleSimulateServerFailure={() => setSimulateServerFailure((v) => !v)}
            onSwitchRoleProfile={handleSwitchRoleProfile}
            onSignOut={handleSignOut}
          />
        )}
      </main>

      {/* Mobile Bottom Thumb-Zone Navigation Bar (64px height, within 15% sticky cap) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe md:hidden dark:border-slate-800 dark:bg-slate-900/95"
      >
        <div className="grid h-16 grid-cols-5 items-center">
          {(
            [
              { id: 'MAP', label: 'Map', icon: MapIcon },
              { id: 'REPORTS', label: 'Reports', icon: ClipboardList },
              { id: 'NEW_REPORT', label: 'Report', icon: PlusCircle },
              { id: 'NEARBY', label: 'Nearby', icon: Radio },
              {
                id: session.role === 'CONTROL_OPERATOR' || session.role === 'ADMIN' ? 'DASHBOARD' : 'PUBLIC',
                label: session.role === 'CONTROL_OPERATOR' || session.role === 'ADMIN' ? 'Control' : 'Public',
                icon: session.role === 'CONTROL_OPERATOR' || session.role === 'ADMIN' ? LayoutDashboard : Shield,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  active
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span>{tab.label}</span>
                {tab.id === 'REPORTS' && outboxCount > 0 && (
                  <span className="absolute right-2.5 top-1.5 font-mono text-[10px] font-bold text-red-600 tabular-nums">
                    {outboxCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
