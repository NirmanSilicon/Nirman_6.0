"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError } from "@/lib/api";

export interface ApiState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
  lastSyncedAt: Date | null;
  reload: () => void;
}

export interface ApiOptions {
  /**
   * Background re-sync interval in milliseconds. While the tab is visible the
   * path is re-fetched on this cadence so database changes appear without a
   * manual refresh. Omit it for data that only changes through this page.
   */
  refreshMs?: number;
}

/** Fetch a path with loading/error state, an explicit reload action and optional polling. */
export function useApi<T>(path: string | null, options: ApiOptions = {}): ApiState<T> {
  const refreshMs = options.refreshMs ?? 0;
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [tick, setTick] = useState(0);
  const mounted = useRef(true);
  const syncedPath = useRef<string | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (!path) {
      setLoading(false);
      setData(null);
      setError(null);
      syncedPath.current = null;
      return;
    }

    // A new path shows the loading state; a poll keeps the current rows on screen.
    if (syncedPath.current !== path) setLoading(true);

    const load = () => {
      api
        .get<T>(path)
        .then((result) => {
          if (cancelled || !mounted.current) return;
          syncedPath.current = path;
          setData(result);
          setError(null);
          setLastSyncedAt(new Date());
        })
        .catch((err: unknown) => {
          if (cancelled || !mounted.current) return;
          setError(err instanceof ApiError ? err.message : "Unable to load data.");
        })
        .finally(() => {
          if (!cancelled && mounted.current) setLoading(false);
        });
    };

    load();
    if (!refreshMs) return () => { cancelled = true; };

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, refreshMs);
    // Returning to the tab re-syncs immediately instead of waiting for the next tick.
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [path, tick, refreshMs]);

  const reload = useCallback(() => setTick((value) => value + 1), []);
  return { data, error, loading, lastSyncedAt, reload };
}
