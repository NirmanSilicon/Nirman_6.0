import { Bell, BellOff, BellRing, CheckCheck, ChevronRight, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import type { NotificationCenterResponse, QueueNotificationView } from '@shared/api'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Feedback'
import {
  browserNotificationPreference,
  browserNotificationsSupported,
  enableBrowserNotifications,
  setBrowserNotificationPreference,
  showBrowserNotification,
} from '@/lib/browserNotifications'
import { api } from '@/lib/api'
import { cn } from '@/lib/cn'
import { STATUS_LABEL } from '@/lib/format'

function when(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function NotificationBell() {
  const navigate = useNavigate()
  const [data, setData] = useState<NotificationCenterResponse | null>(null)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [preference, setPreference] = useState(browserNotificationPreference())

  const seen = useRef<Set<string>>(new Set())
  const initialised = useRef(false)

  const load = useCallback(async () => {
    try {
      const response = await api.notifications()
      setData(response)
      setError(null)

      if (!initialised.current) {
        // Do not pop up browser notifications for history on first load.
        for (const item of response.notifications) seen.current.add(item.id)
        initialised.current = true
        return
      }

      for (const item of response.notifications) {
        if (item.read || seen.current.has(item.id)) continue
        seen.current.add(item.id)
        showBrowserNotification(item.title, item.message, () => {
          navigate(`/app/appointments/${item.appointmentId}`)
        })
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load notifications')
    }
  }, [navigate])

  useEffect(() => {
    void load()
    const timer = window.setInterval(() => void load(), 5000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') void load()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [load])

  async function markRead(notification: QueueNotificationView) {
    if (!notification.read) {
      setData((current) =>
        current
          ? {
              ...current,
              unreadCount: Math.max(0, current.unreadCount - 1),
              notifications: current.notifications.map((item) =>
                item.id === notification.id ? { ...item, read: true } : item,
              ),
            }
          : current,
      )
      try {
        await api.markNotificationRead(notification.id)
      } catch {
        // The next poll restores the server state if this failed.
      }
    }
    setOpen(false)
    navigate(`/app/appointments/${notification.appointmentId}`)
  }

  async function markAllRead() {
    setBusy(true)
    try {
      await api.markAllNotificationsRead()
      setData((current) =>
        current
          ? {
              ...current,
              unreadCount: 0,
              notifications: current.notifications.map((item) => ({ ...item, read: true })),
            }
          : current,
      )
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not mark all as read')
    } finally {
      setBusy(false)
    }
  }

  async function toggleBrowserNotifications() {
    if (preference === 'on') {
      setBrowserNotificationPreference('off')
      setPreference('off')
      return
    }
    const result = await enableBrowserNotifications()
    setPreference(result === 'granted' ? 'on' : 'off')
    if (result === 'denied') {
      setError(
        'Browser notifications are blocked for this site. Dashboard notifications still work.',
      )
    }
  }

  const unread = data?.unreadCount ?? 0
  const supported = browserNotificationsSupported()

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={open}
        className="relative grid h-9 w-9 place-items-center rounded-lg border border-line/85 bg-white text-brand transition duration-200 hover:border-brand/25 hover:bg-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
      >
        <Bell className="h-4 w-4" aria-hidden />
        {unread > 0 ? (
          <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full border-2 border-white bg-rose-500 px-0.5 text-[8px] font-extrabold leading-none text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <>
          <button
            type="button"
            aria-label="Close notifications"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-20 cursor-default"
            tabIndex={-1}
          />
          <div
            className="animate-scale-in fixed inset-x-3 top-[4.75rem] z-30 origin-top overflow-hidden rounded-xl border border-line/80 bg-white shadow-[0_28px_70px_-24px_rgba(16,42,67,0.35)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[23rem] sm:max-w-[calc(100vw-2rem)]"
            role="dialog"
            aria-label="Notifications"
          >
            <div className="flex items-center justify-between gap-3 border-b border-line/75 bg-paper px-4 py-3">
              <div className="flex items-center gap-2">
                <BellRing className="h-3.5 w-3.5 text-brand" aria-hidden />
                <p className="text-[11.5px] font-extrabold text-brand-dark">Notifications</p>
                {unread > 0 ? <Badge tone="rose">{unread} new</Badge> : null}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void markAllRead()}
                disabled={busy || unread === 0}
              >
                <CheckCheck className="h-3 w-3" aria-hidden />
                Mark all read
              </Button>
            </div>

            <div className="flex items-center justify-between gap-3 border-b border-line/60 px-4 py-2.5">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold text-ink-soft">
                {preference === 'on' ? (
                  <BellRing className="h-3.5 w-3.5 text-emerald-600" aria-hidden />
                ) : (
                  <BellOff className="h-3.5 w-3.5 text-ink-soft/70" aria-hidden />
                )}
                Browser alerts
              </p>
              {supported ? (
                <button
                  type="button"
                  onClick={() => void toggleBrowserNotifications()}
                  role="switch"
                  aria-checked={preference === 'on'}
                  aria-label="Browser alerts"
                  className={cn(
                    'relative h-5 w-9 rounded-full border transition-colors duration-200',
                    preference === 'on'
                      ? 'border-brand bg-brand'
                      : 'border-line-strong/80 bg-paper',
                  )}
                >
                  <span
                    className={cn(
                      'absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full bg-white shadow-sm transition-all duration-200',
                      preference === 'on' ? 'left-[18px]' : 'left-[2px]',
                    )}
                  />
                </button>
              ) : (
                <span className="text-[9.5px] text-ink-soft">Not supported here</span>
              )}
            </div>
            {preference === 'on' ? (
              <p className="border-b border-emerald-100 bg-emerald-50/60 px-4 py-2 text-[9px] leading-relaxed text-emerald-800">
                Shown while MediQueue is open in this browser. Background push is not configured
                for this deployment.
              </p>
            ) : null}

            {error ? (
              <p className="border-b border-rose-100 bg-rose-50 px-4 py-2 text-[9.5px] text-rose-700" role="alert">
                {error}
              </p>
            ) : null}

            <div className="max-h-[60vh] overflow-y-auto sm:max-h-[21rem]">
              {data === null ? (
                <div className="grid place-items-center py-10">
                  <Spinner className="h-5 w-5 text-brand" />
                </div>
              ) : data.notifications.length === 0 ? (
                <div className="px-4 py-9 text-center">
                  <span className="mx-auto grid h-10 w-10 place-items-center rounded-lg border border-brand/10 bg-brand-soft/60 text-brand">
                    <Sparkles className="h-4 w-4" aria-hidden />
                  </span>
                  <p className="mt-3 text-[11.5px] font-extrabold text-brand-dark">
                    No notifications yet
                  </p>
                  <p className="mx-auto mt-1 max-w-[15rem] text-[9.5px] leading-relaxed text-ink-soft">
                    You&apos;ll be alerted here when your turn in the queue is approaching.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-line/60">
                  {data.notifications.map((notification) => (
                    <li key={notification.id}>
                      <button
                        type="button"
                        onClick={() => void markRead(notification)}
                        className={cn(
                          'group flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-paper',
                          !notification.read && 'bg-brand-soft/25',
                        )}
                      >
                        <span
                          className={cn(
                            'mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md',
                            notification.read
                              ? 'bg-paper text-ink-soft/60'
                              : 'bg-brand-soft/70 text-brand',
                          )}
                        >
                          <Bell className="h-3 w-3" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-start justify-between gap-2">
                            <span className="text-[10.5px] font-extrabold text-brand-dark">
                              {notification.title}
                            </span>
                            <ChevronRight
                              className="mt-0.5 h-3 w-3 shrink-0 text-ink-soft/35 transition group-hover:translate-x-0.5 group-hover:text-brand"
                              aria-hidden
                            />
                          </span>
                          <span className="mt-0.5 block text-[9.5px] leading-relaxed text-ink-soft">
                            {notification.message}
                          </span>
                          <span className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[8px] font-semibold uppercase tracking-[0.04em] text-ink-soft/65">
                            <span className="text-brand">{notification.doctorName}</span>
                            <span>· Token #{notification.tokenNo}</span>
                            <span>· {STATUS_LABEL[notification.appointmentStatus]}</span>
                          </span>
                          <span className="mt-1 block text-[8px] text-ink-soft/55">
                            {when(notification.createdAt)}
                          </span>
                        </span>
                        {!notification.read ? (
                          <span
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500"
                            aria-label="Unread"
                          />
                        ) : null}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border-t border-line/70 bg-paper px-4 py-2.5">
              <p className="text-[8.5px] leading-relaxed text-ink-soft">
                Alerts use your live queue position and start when {data ? data.threshold : 2} or
                fewer patients are ahead of you.
              </p>
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}
