import React, { useState } from 'react';
import { useAuth, type UserRole } from './context/AuthContext';

interface LoginPageProps {
  onNavigate: (page: 'LANDING' | 'NAVIGATOR' | 'COMMAND_CENTER' | 'PREDICTIONS' | 'REROUTING' | 'INTERVENTIONS' | 'LOGIN') => void;
  initialMode?: 'signin' | 'signup';
}

export default function LoginPage({ onNavigate, initialMode = 'signin' }: LoginPageProps) {
  const { loginWithGoogle, loginWithEmail, signupWithEmail } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('OPERATOR');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLoading(true);

    try {
      if (mode === 'signin') {
        await loginWithEmail(email, password, role);
      } else {
        await signupWithEmail(name, email, password, role);
      }
      onNavigate('NAVIGATOR');
    } catch (err: any) {
      setErrorMsg(err.message || 'Authentication failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickGoogleLogin = async (
    gEmail: string,
    gName: string,
    gRole: UserRole,
    avatarUrl: string
  ) => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      await loginWithGoogle({
        email: gEmail,
        name: gName,
        role: gRole,
        avatar: avatarUrl,
      });
      onNavigate('NAVIGATOR');
    } catch (err: any) {
      setErrorMsg(err.message || 'Google Login failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-zinc-950 text-zinc-100 flex flex-col justify-between overflow-hidden font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Background Animated Gradients */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-cyan-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Header */}
      <header className="relative z-10 w-full px-6 lg:px-12 py-5 flex items-center justify-between border-b border-zinc-800/80 bg-zinc-950/60 backdrop-blur-xl">
        <button
          onClick={() => onNavigate('LANDING')}
          className="flex items-center gap-2.5 bg-transparent border-none cursor-pointer group"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/30 group-hover:scale-105 transition">
            ⚡
          </div>
          <span className="text-lg font-bold text-white tracking-tight">
            Transit<span className="text-cyan-400">Twin</span>
          </span>
        </button>

        <button
          onClick={() => onNavigate('LANDING')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-300 transition"
        >
          <span>←</span>
          <span>Back to Home</span>
        </button>
      </header>

      {/* Main Form Center */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-4 sm:p-6 my-6">
        <div className="w-full max-w-md bg-zinc-900/90 border border-zinc-800/90 rounded-3xl shadow-2xl p-6 sm:p-8 backdrop-blur-2xl">
          {/* Title */}
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-white">
              {mode === 'signin' ? 'Sign in to TransitTwin' : 'Create an Account'}
            </h1>
            <p className="text-xs text-zinc-400 mt-1.5">
              {mode === 'signin'
                ? 'Welcome back! Enter your credentials or sign in with Google.'
                : 'Get started with digital twin transit simulations & dispatch.'}
            </p>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex bg-zinc-950/80 border border-zinc-800 rounded-xl p-1 mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setErrorMsg(null);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
                mode === 'signin'
                  ? 'bg-zinc-800 text-cyan-400 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setErrorMsg(null);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
                mode === 'signup'
                  ? 'bg-zinc-800 text-cyan-400 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Sign Up
            </button>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 bg-red-950/60 border border-red-500/40 rounded-xl text-xs text-red-300 flex items-center gap-2">
              <span>⚠️</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Continue with Google Button */}
          <div className="space-y-2 mb-5">
            <button
              type="button"
              disabled={isLoading}
              onClick={() =>
                handleQuickGoogleLogin(
                  'aditya.bisoi@gmail.com',
                  'Aditya Bisoi',
                  'OPERATOR',
                  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80'
                )
              }
              className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl bg-white hover:bg-zinc-100 text-zinc-900 font-bold text-xs shadow-lg transition hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
            >
              {/* Google G Logo */}
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Continue with Google / Gmail</span>
            </button>

            {/* 1-Click Persona Demo Switcher */}
            <div className="pt-2">
              <div className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider text-center mb-1.5">
                Instant 1-Click Evaluation Profiles
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleQuickGoogleLogin(
                      'aditya.operator@gmail.com',
                      'Aditya (Operator)',
                      'OPERATOR',
                      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80'
                    )
                  }
                  className="px-2.5 py-2 rounded-xl bg-zinc-950/70 hover:bg-zinc-800/80 border border-zinc-800 text-[11px] text-zinc-300 flex items-center justify-center gap-1.5 transition text-left"
                >
                  <span>🛡️</span>
                  <span className="truncate font-semibold">Transit Operator</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleQuickGoogleLogin(
                      'priya.commuter@gmail.com',
                      'Priya (Passenger)',
                      'PASSENGER',
                      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80'
                    )
                  }
                  className="px-2.5 py-2 rounded-xl bg-zinc-950/70 hover:bg-zinc-800/80 border border-zinc-800 text-[11px] text-zinc-300 flex items-center justify-center gap-1.5 transition text-left"
                >
                  <span>👥</span>
                  <span className="truncate font-semibold">Commuter Mode</span>
                </button>
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="flex items-center gap-3 my-4">
            <div className="flex-1 h-px bg-zinc-800" />
            <span className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider">
              or enter details
            </span>
            <div className="flex-1 h-px bg-zinc-800" />
          </div>

          {/* Standard Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aditya Bisoi"
                  className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-cyan-500 transition"
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">
                Gmail / Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@gmail.com"
                className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-cyan-500 transition"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-cyan-500 transition pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-zinc-500 hover:text-zinc-300 text-xs"
                >
                  {showPassword ? '👁️' : '🙈'}
                </button>
              </div>
            </div>

            {/* Role Selection */}
            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">
                Select Your Role
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'OPERATOR', label: 'Operator', icon: '🛡️' },
                  { id: 'PASSENGER', label: 'Commuter', icon: '👥' },
                  { id: 'PLANNER', label: 'Planner', icon: '📐' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRole(item.id as UserRole)}
                    className={`py-2 px-2 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition ${
                      role === item.id
                        ? 'bg-cyan-500/15 border-cyan-500/80 text-cyan-300 shadow-sm'
                        : 'bg-zinc-950/60 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                    }`}
                  >
                    <span>{item.icon}</span>
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-3 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-cyan-500/25 transition hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
            >
              {isLoading
                ? 'Processing...'
                : mode === 'signin'
                ? 'Sign In to Dashboard'
                : 'Create Account & Enter'}
            </button>
          </form>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full py-4 text-center text-xs text-zinc-500 border-t border-zinc-900 bg-zinc-950/40">
        Smart India Hackathon 2026 • Problem Statement S15 • TransitTwin Digital Twin IAM
      </footer>
    </div>
  );
}
