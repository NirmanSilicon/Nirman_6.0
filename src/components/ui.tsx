import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { LuX, LuCircleCheck, LuTriangleAlert, LuCircleX, LuInfo } from 'react-icons/lu';
import { useApp } from '../lib/store';

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'cool' | 'danger' | 'outline';
const btnCls: Record<BtnVariant, string> = {
  primary: 'btn-primary', cool: 'btn-cool', secondary: 'btn-secondary', outline: 'btn-outline', ghost: 'btn-ghost', danger: 'btn-danger',
};
/** Sizes keep a ≥36 px hit area (≥44 px for md/lg on touch screens). */
export function Button({ variant = 'secondary', size = 'md', className = '', children, loading, ...p }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md' | 'lg'; loading?: boolean }) {
  const sz = size === 'sm' ? 'min-h-9 px-3.5 text-[13px] gap-1.5' : size === 'lg' ? 'min-h-12 px-6 text-base gap-2' : 'min-h-11 px-4 text-sm gap-2';
  return (
    <button type="button" aria-busy={loading || undefined} {...p} disabled={p.disabled || loading}
      className={`btn inline-flex items-center justify-center cursor-pointer whitespace-nowrap ${sz} ${btnCls[variant]} ${className}`}>
      {loading && <span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden />}
      <span className="relative z-[1] inline-flex items-center" style={{ gap: "inherit" }}>{children}</span>
    </button>
  );
}

export function Card({ children, className = '', title, action, subtitle }: { children: ReactNode; className?: string; title?: ReactNode; action?: ReactNode; subtitle?: ReactNode }) {
  return (
    <section className={`panel p-4 sm:p-5 ${className}`}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0">
            {title && <h3 className="font-display text-[15px] font-semibold text-white">{title}</h3>}
            {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

const badgeTones = {
  heat: 'bg-heat-500/12 text-heat-300 border-heat-500/30',
  cool: 'bg-cool-400/10 text-cool-300 border-cool-400/30',
  green: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
  red: 'bg-red-500/10 text-red-300 border-red-500/30',
  violet: 'bg-violet-500/10 text-violet-300 border-violet-500/30',
  slate: 'bg-slate-500/10 text-slate-300 border-slate-500/30',
  amber: 'bg-amber-500/10 text-amber-200 border-amber-500/30',
};
export type Tone = keyof typeof badgeTones;
export function Badge({ tone = 'slate', children, className = '' }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap ${badgeTones[tone]} ${className}`}>{children}</span>;
}

/** Data-provenance tag required on every figure: is it simulated, estimated, verified or self-reported? */
export function DataTag({ kind }: { kind: 'simulated' | 'estimated' | 'verified' | 'self-reported' | 'unverified' | 'demo' }) {
  const map = {
    simulated: ['violet', 'Simulated'], estimated: ['amber', 'Estimated'], verified: ['green', 'Verified'],
    'self-reported': ['cool', 'Self-reported'], unverified: ['red', 'Unverified'], demo: ['slate', 'Demo data'],
  } as const;
  const [tone, label] = map[kind];
  return <Badge tone={tone}>{label}</Badge>;
}

export function Stat({ label, value, unit, tag, hint, accent = 'heat', icon }: { label: string; value: ReactNode; unit?: string; tag?: ReactNode; hint?: ReactNode; accent?: 'heat' | 'cool' | 'green' | 'violet'; icon?: ReactNode }) {
  const ac = { heat: 'text-heat-400', cool: 'text-cool-300', green: 'text-emerald-300', violet: 'text-violet-300' }[accent];
  return (
    <div className="panel p-4 relative overflow-hidden">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-slate-400 flex items-center gap-1.5">{icon && <span className={ac}>{icon}</span>}{label}</span>
        {tag}
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className={`font-display text-2xl font-semibold tabular text-white`}>{value}</span>
        {unit && <span className="text-xs text-slate-400">{unit}</span>}
      </div>
      {hint && <div className="mt-1 text-[11px] text-slate-500">{hint}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide, footer }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; wide?: boolean | 'xl'; footer?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  const w = wide === 'xl' ? 'max-w-5xl' : wide ? 'max-w-3xl' : 'max-w-lg';
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-ink-950/75 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative w-full ${w} max-h-[92vh] flex flex-col rise panel !rounded-b-none sm:!rounded-2xl shadow-2xl`}>
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-ink-600/60">
          <h2 className="font-display text-base font-semibold text-white min-w-0">{title}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-ink-700 cursor-pointer" aria-label="Close"><LuX size={18} /></button>
        </div>
        <div className="overflow-y-auto px-5 py-4 flex-1">{children}</div>
        {footer && <div className="px-5 py-3 border-t border-ink-600/60 flex flex-wrap justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}

export function Field({ label, error, hint, children, required, className = '' }: { label: string; error?: string; hint?: string; children: ReactNode; required?: boolean; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="block text-xs font-medium text-slate-300 mb-1.5">{label}{required && <span className="text-heat-400"> *</span>}</span>
      {children}
      {error ? <span className="block text-[11px] text-red-400 mt-1">{error}</span> : hint ? <span className="block text-[11px] text-slate-500 mt-1">{hint}</span> : null}
    </label>
  );
}

export type Choice = string | { value: string; label: string };
const OTHER = '__other__';
/**
 * Drop-down with common answers plus "Other…", which reveals a text box.
 * The stored value is always plain text, so existing data and validation keep working.
 */
export function ChoiceInput({ value, onChange, options, placeholder = 'Choose…', otherLabel = 'Other…', otherPlaceholder = 'Type here', invalid, inputMode, ariaLabel }: {
  value: string; onChange: (v: string) => void; options: Choice[]; placeholder?: string; otherLabel?: string; otherPlaceholder?: string;
  invalid?: boolean; inputMode?: 'text' | 'decimal' | 'numeric'; ariaLabel?: string;
}) {
  const opts = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o));
  const known = opts.some((o) => o.value === value);
  const [other, setOther] = useState(!!value && !known);
  const txt = useRef<HTMLInputElement>(null);
  useEffect(() => { if (known) setOther(false); else if (value) setOther(true); }, [value, known]);
  return (
    <span className="block space-y-2">
      <select className={`input ${invalid ? 'invalid' : ''}`} aria-label={ariaLabel} value={other ? OTHER : known ? value : ''}
        onChange={(e) => {
          if (e.target.value === OTHER) { setOther(true); onChange(''); setTimeout(() => txt.current?.focus(), 0); }
          else { setOther(false); onChange(e.target.value); }
        }}>
        <option value="" disabled>{placeholder}</option>
        {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        <option value={OTHER}>{otherLabel}</option>
      </select>
      {other && <input ref={txt} className={`input ${invalid ? 'invalid' : ''}`} inputMode={inputMode} value={value} placeholder={otherPlaceholder} aria-label={`${ariaLabel ?? 'Value'} — other`} onChange={(e) => onChange(e.target.value)} />}
    </span>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: ReactNode; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center text-center py-10 px-4">
      <div className="w-12 h-12 rounded-2xl bg-ink-700 grid place-items-center text-slate-400 mb-3">{icon}</div>
      <p className="font-display text-white font-medium">{title}</p>
      <p className="text-sm text-slate-400 mt-1 max-w-sm">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, tabs }: { value: T; onChange: (v: T) => void; tabs: { id: T; label: ReactNode }[] }) {
  return (
    <div role="tablist" className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-ink-900 border border-ink-600/60">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)}
          className={`px-3.5 min-h-9 rounded-lg text-[13px] font-medium transition cursor-pointer ${value === t.id ? 'bg-ink-600 text-white shadow' : 'text-slate-300 hover:text-white hover:bg-ink-700/60'}`}>{t.label}</button>
      ))}
    </div>
  );
}

export function ScoreRing({ score, size = 56, muted }: { score: number; size?: number; muted?: boolean }) {
  const r = size / 2 - 5, c = 2 * Math.PI * r, p = Math.max(0, Math.min(100, score)) / 100;
  const color = muted ? '#475569' : score >= 75 ? '#22d3ee' : score >= 55 ? '#fbbf24' : '#f97316';
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0" role="img" aria-label={`Score ${score} of 100`}>
      <circle cx={size / 2} cy={size / 2} r={r} stroke="#1c2740" strokeWidth="5" fill="none" />
      <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth="5" fill="none" strokeLinecap="round"
        strokeDasharray={`${c * p} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ transition: 'stroke-dasharray .6s ease' }} />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" fill="#fff" fontSize={size * 0.3} fontWeight="600" fontFamily="Space Grotesk, Inter, sans-serif">{muted ? '—' : score}</text>
    </svg>
  );
}

export function Bar({ value, max, tone = 'heat' }: { value: number; max: number; tone?: 'heat' | 'cool' | 'red' }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  const bg = tone === 'cool' ? 'from-cool-500 to-cool-300' : tone === 'red' ? 'from-red-600 to-red-400' : 'from-ember-500 to-heat-400';
  return <div className="h-1.5 rounded-full bg-ink-700 overflow-hidden"><div className={`h-full rounded-full bg-gradient-to-r ${bg}`} style={{ width: pct + '%', transition: 'width .5s ease' }} /></div>;
}

export function Skeleton({ className = '' }: { className?: string }) { return <div className={`skeleton ${className}`} />; }

export function Toasts() {
  const { toasts } = useApp();
  const icon = { ok: <LuCircleCheck className="text-emerald-400" />, warn: <LuTriangleAlert className="text-amber-400" />, err: <LuCircleX className="text-red-400" />, info: <LuInfo className="text-cool-300" /> };
  return (
    <div className="fixed z-[80] bottom-4 right-4 left-4 sm:left-auto flex flex-col gap-2 items-end pointer-events-none" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="rise pointer-events-auto panel !bg-ink-800 px-4 py-3 text-sm text-slate-100 flex items-center gap-2.5 shadow-2xl max-w-sm">
          <span className="shrink-0">{icon[t.tone]}</span>{t.text}
        </div>
      ))}
    </div>
  );
}

export function Notice({ tone = 'amber', icon, children, className = '' }: { tone?: 'amber' | 'cool' | 'violet' | 'red'; icon?: ReactNode; children: ReactNode; className?: string }) {
  const t = { amber: 'border-amber-500/30 bg-amber-500/[.07] text-amber-100', cool: 'border-cool-400/30 bg-cool-400/[.06] text-cyan-50', violet: 'border-violet-400/30 bg-violet-500/[.07] text-violet-100', red: 'border-red-500/30 bg-red-500/[.07] text-red-100' }[tone];
  return <div className={`flex gap-2.5 rounded-xl border px-3.5 py-2.5 text-[13px] leading-relaxed ${t} ${className}`}><span className="shrink-0 mt-0.5 opacity-80">{icon ?? <LuInfo />}</span><div className="min-w-0">{children}</div></div>;
}

export function PageHeader({ title, subtitle, actions, eyebrow }: { title: string; subtitle?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
      <div className="min-w-0">
        {eyebrow && <div className="text-[11px] uppercase tracking-[.18em] text-heat-400 font-semibold mb-1.5">{eyebrow}</div>}
        <h1 className="font-display text-2xl sm:text-[28px] font-semibold text-white leading-tight">{title}</h1>
        {subtitle && <p className="text-sm text-slate-400 mt-1.5 max-w-3xl">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export const Logo = ({ size = 28 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
    <defs>
      <linearGradient id="lg-h" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#f97316" /><stop offset="1" stopColor="#fcd34d" /></linearGradient>
    </defs>
    <rect width="32" height="32" rx="9" fill="#0f172a" stroke="#283552" />
    <path d="M9.5 21.5c0-4.6 3.6-5.6 3.6-10.3 2.8 1.8 3.8 4.6 3 7.3 1-.8 1.8-2 1.9-3.6 2.7 2.8 2.6 7.3-.9 9.4" stroke="url(#lg-h)" strokeWidth="2.3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M17.5 24.5h6.5" stroke="#22d3ee" strokeWidth="2.3" strokeLinecap="round" />
    <circle cx="24.5" cy="24.5" r="1.6" fill="#22d3ee" />
  </svg>
);
