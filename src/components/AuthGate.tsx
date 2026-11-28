import React, { useState } from 'react';
import { Lock, ShieldAlert, ShieldCheck, Smartphone } from 'lucide-react';
import type { UserSession } from '../types/resqnet';

interface AuthGateProps {
  onAuthenticated: (session: UserSession) => void;
  onOpenPublicView: () => void;
  defaultDeviceId?: string;
}

const DEMO_ACCOUNTS = [
  {
    email: 'responder@resqnet.org',
    label: 'Field Responder',
    sub: 'A. Mohanty · Rescue Unit 4',
  },
  {
    email: 'facility@resqnet.org',
    label: 'Facility Operator',
    sub: 'R. Behera · Warehouse A',
  },
  {
    email: 'control@resqnet.org',
    label: 'Control Operator',
    sub: 'S. Patnaik · District Centre',
  },
  {
    email: 'admin@resqnet.org',
    label: 'System Admin',
    sub: 'D. Choudhury · Configuration',
  },
];

export const AuthGate: React.FC<AuthGateProps> = ({
  onAuthenticated,
  onOpenPublicView,
  defaultDeviceId,
}) => {
  const [email, setEmail] = useState('responder@resqnet.org');
  const [passcode, setPasscode] = useState('RESQ-2026');
  const [deviceOverride, setDeviceOverride] = useState(defaultDeviceId || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const performLogin = async (targetEmail: string, targetPasscode: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, passcode: targetPasscode }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed');
      }
      const session: UserSession = {
        userId: data.user.userId,
        name: data.user.name,
        email: data.user.email,
        role: data.user.role,
        region: data.user.region,
        deviceId: deviceOverride.trim() || data.user.deviceId,
        token: data.token,
        provisionedAt: data.provisionedAt,
        expiresAt: data.expiresAt,
      };
      onAuthenticated(session);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach provisioning server. Offline access requires prior provisioning.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLogin(email, passcode);
  };

  return (
    <div className="min-h-dvh bg-slate-50 px-4 py-8 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto grid max-w-5xl items-stretch gap-8 lg:grid-cols-12">
        {/* Left Context Column */}
        <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <p className="text-xs font-semibold text-red-600 dark:text-red-400">
              Offline-First Disaster Response Platform
            </p>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              When the network fails, response information should still survive.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              RESQNET equips field responders, facility operators, and district control centres with preloaded offline maps, structured incident and shortage reporting, persistent outbox queuing, nearby device transfer, and verified coordination.
            </p>

            <div className="mt-6 space-y-3 border-t border-slate-200 pt-5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>
                  <strong>Role-based access:</strong> Operational reports and warehouse inventories are restricted to provisioned personnel.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-slate-700 dark:text-slate-300" aria-hidden="true" />
                <span>
                  <strong>Offline continuity:</strong> Authenticate once while connected to provision your local database and Bhubaneswar Sector 4 vector map pack.
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
            <button
              type="button"
              onClick={onOpenPublicView}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-slate-300 bg-slate-50 px-4 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              View Public Safety Shelters &amp; Official Alerts (No Sign-In)
            </button>
          </div>
        </div>

        {/* Right Provisioning Form */}
        <div className="flex flex-col justify-center rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Responder Provisioning &amp; Sign-In</span>
          </div>
          <h2 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
            Sign in to RESQNET
          </h2>

          {/* Quick Role Selection */}
          <div className="mt-4">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Select Provisioned Role Account
            </span>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => setEmail(acc.email)}
                  className={`rounded-xl border p-2.5 text-left transition-colors ${
                    email === acc.email
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200'
                  }`}
                >
                  <p className="text-xs font-bold">{acc.label}</p>
                  <p
                    className={`truncate text-[11px] ${
                      email === acc.email
                        ? 'text-slate-300 dark:text-slate-700'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {acc.sub}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Authorized Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="login-passcode"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Field Passcode
                </label>
                <input
                  id="login-passcode"
                  type="password"
                  required
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div>
                <label
                  htmlFor="login-device"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Device ID (Optional)
                </label>
                <input
                  id="login-device"
                  type="text"
                  value={deviceOverride}
                  onChange={(e) => setDeviceOverride(e.target.value)}
                  placeholder="Default from profile"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="min-h-[48px] w-full rounded-xl bg-red-600 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-60"
            >
              {loading ? 'Provisioning Session…' : 'Authenticate & Open Field App'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
