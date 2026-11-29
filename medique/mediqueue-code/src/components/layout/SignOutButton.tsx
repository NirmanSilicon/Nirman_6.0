import { LogOut } from 'lucide-react'
import { useState } from 'react'

import { api } from '@/lib/api'
import { cn } from '@/lib/cn'
import { forgetRole } from '@/lib/roles'

export function SignOutButton({ compact = false, className }: { compact?: boolean; className?: string }) {
  const [busy, setBusy] = useState(false)
  const classes = cn(
    'inline-flex items-center justify-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-[11.5px] font-bold text-ink-soft transition hover:border-brand/30 hover:bg-brand-soft/40 hover:text-brand',
    compact && 'h-9 w-9 px-0',
    className,
  )

  async function signOut() {
    setBusy(true)
    forgetRole()
    try {
      await api.logout()
    } catch {
      // The cookie may already be gone; still leave the dashboard.
    }
    // A full reload drops every user-specific cache and subscription.
    window.location.assign('/')
  }

  return (
    <button
      type="button"
      className={classes}
      onClick={() => void signOut()}
      disabled={busy}
      title={compact ? 'Sign out' : undefined}
      aria-label={compact ? 'Sign out' : undefined}
    >
      <LogOut className="h-4 w-4" aria-hidden />
      {compact ? null : busy ? 'Signing out…' : 'Sign out'}
    </button>
  )
}
