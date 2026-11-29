import { useState, useRef, useEffect } from 'react';
import { useAuth, type UserRole } from './context/AuthContext';

export default function UserNavProfile() {
  const { user, isAuthenticated, logout, openAuthModal, switchRole } = useAuth();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!isAuthenticated || !user) {
    return (
      <button
        onClick={() => openAuthModal('signin')}
        className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-800/80 hover:bg-zinc-700/80 border border-zinc-700 text-xs font-semibold text-white shadow-sm hover:border-cyan-500/50 transition active:scale-95"
      >
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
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
        <span>Sign In</span>
      </button>
    );
  }

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'OPERATOR':
        return { label: 'Operator', bg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30' };
      case 'PASSENGER':
        return { label: 'Passenger', bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' };
      case 'PLANNER':
        return { label: 'Planner', bg: 'bg-purple-500/10 text-purple-400 border-purple-500/30' };
      default:
        return { label: role, bg: 'bg-zinc-800 text-zinc-300 border-zinc-700' };
    }
  };

  const badge = getRoleBadge(user.role);

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Profile Trigger Button */}
      <button
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        className="flex items-center gap-2 p-1 pl-2 pr-2.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 transition"
      >
        <img
          src={user.avatar}
          alt={user.name}
          className="w-6 h-6 rounded-full object-cover border border-zinc-700 bg-zinc-800"
          onError={(e) => {
            (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/bottts/svg?seed=${user.email}`;
          }}
        />
        <div className="text-left hidden sm:block">
          <div className="text-[11px] font-semibold text-zinc-200 leading-tight truncate max-w-[100px]">
            {user.name.split(' ')[0]}
          </div>
        </div>
        <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-bold border ${badge.bg}`}>
          {badge.label}
        </span>
        <svg
          className={`w-3 h-3 text-zinc-500 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown Menu */}
      {isDropdownOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-zinc-900/95 border border-zinc-800 rounded-2xl shadow-2xl p-3 z-50 text-zinc-200 backdrop-blur-xl animate-fade-in">
          {/* User Info Header */}
          <div className="flex items-center gap-3 pb-3 border-b border-zinc-800">
            <img
              src={user.avatar}
              alt={user.name}
              className="w-10 h-10 rounded-full object-cover border border-zinc-700"
            />
            <div className="overflow-hidden">
              <div className="text-xs font-bold text-white truncate">{user.name}</div>
              <div className="text-[10px] text-zinc-400 truncate">{user.email}</div>
              <div className="text-[9px] text-cyan-400 mt-0.5 flex items-center gap-1">
                <span>●</span> Connected via {user.auth_provider === 'google' ? 'Google / Gmail' : 'Email'}
              </div>
            </div>
          </div>

          {/* Role Switcher */}
          <div className="py-2.5">
            <div className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider mb-1.5">
              Active Mode / Role
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(['OPERATOR', 'PASSENGER', 'PLANNER'] as UserRole[]).map((r) => (
                <button
                  key={r}
                  onClick={() => switchRole(r)}
                  className={`py-1 text-[10px] rounded-lg font-medium border transition ${
                    user.role === r
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50 font-bold'
                      : 'bg-zinc-950/40 text-zinc-400 border-zinc-800 hover:text-zinc-200'
                  }`}
                >
                  {r === 'OPERATOR' ? '🛡️ Operator' : r === 'PASSENGER' ? '👥 Commuter' : '📐 Planner'}
                </button>
              ))}
            </div>
          </div>

          {/* Sign Out */}
          <div className="pt-2 border-t border-zinc-800">
            <button
              onClick={() => {
                logout();
                setIsDropdownOpen(false);
              }}
              className="w-full py-1.5 px-3 rounded-lg text-xs font-semibold text-red-400 hover:bg-red-950/30 hover:text-red-300 transition flex items-center justify-center gap-2"
            >
              <span>🚪</span>
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
