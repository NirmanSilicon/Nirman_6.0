/**
 * Browser notifications for queue alerts.
 *
 * MediQueue has no push service configured on this deployment, so these fire
 * only while a MediQueue tab is open and polling the API. The dashboard
 * notification centre is the source of truth and works without them.
 */
const STORAGE_KEY = 'mq.browserNotifications'

export type BrowserNotificationPreference = 'on' | 'off' | 'unset'
export type BrowserNotificationResult = 'granted' | 'denied' | 'default' | 'unsupported'

export function browserNotificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window
}

export function browserNotificationPreference(): BrowserNotificationPreference {
  if (typeof window === 'undefined') return 'unset'
  const value = window.localStorage.getItem(STORAGE_KEY)
  return value === 'on' || value === 'off' ? value : 'unset'
}

export function setBrowserNotificationPreference(preference: 'on' | 'off'): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(STORAGE_KEY, preference)
}

/**
 * Asks for permission exactly once, from an explicit user action. A previous
 * grant or denial is never re-prompted.
 */
export async function enableBrowserNotifications(): Promise<BrowserNotificationResult> {
  if (!browserNotificationsSupported()) return 'unsupported'
  if (Notification.permission === 'granted') {
    setBrowserNotificationPreference('on')
    return 'granted'
  }
  if (Notification.permission === 'denied') {
    setBrowserNotificationPreference('off')
    return 'denied'
  }
  try {
    const result = await Notification.requestPermission()
    if (result === 'granted') {
      setBrowserNotificationPreference('on')
      return 'granted'
    }
    if (result === 'denied') setBrowserNotificationPreference('off')
    return result
  } catch {
    return 'unsupported'
  }
}

/** Shows a desktop notification now; does nothing unless the patient opted in. */
export function showBrowserNotification(title: string, body: string, onClick?: () => void): void {
  if (!browserNotificationsSupported()) return
  if (browserNotificationPreference() !== 'on') return
  if (Notification.permission !== 'granted') return
  try {
    const notification = new Notification(title, {
      body,
      icon: '/favicon.ico',
      tag: `mediqueue-${title}-${body}`.slice(0, 120),
    })
    notification.onclick = () => {
      window.focus()
      onClick?.()
      notification.close()
    }
  } catch {
    // A browser can refuse construction even with permission (for example on
    // some mobile browsers without a service worker). The in-dashboard
    // notification remains the fallback.
  }
}
