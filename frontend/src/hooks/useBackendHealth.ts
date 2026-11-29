import { useEffect } from 'react';
import { HEALTH_POLL_INTERVAL_MS } from '../constants/designTokens';
import { checkBackendHealth } from '../services/apiClient';
import { useIshiStore } from '../store/useIshiStore';

/**
 * Polls /api/health every 5 seconds when active so the top bar pill
 * smoothly transitions between AI Server Ready and Server Offline.
 */
export function useBackendHealth(enabled = true) {
  const setBackendOnline = useIshiStore((s) => s.setBackendOnline);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;

    async function poll() {
      const healthy = await checkBackendHealth();
      if (!cancelled) {
        setBackendOnline(healthy);
      }
    }

    poll();
    const timer = window.setInterval(poll, HEALTH_POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [enabled, setBackendOnline]);
}
