import { localDb } from '../db/localDb';
import type { ResqReport } from '../types/resqnet';
import { computeBackoffMs } from '../utils/reportLogic';

export interface SyncRunResult {
  syncedCount: number;
  failedCount: number;
  skippedCount: number;
  message: string;
}

export async function runOutboxSync(options: {
  token: string | null;
  isOffline: boolean;
  simulateServerFailure?: boolean;
}): Promise<SyncRunResult> {
  if (options.isOffline) {
    return {
      syncedCount: 0,
      failedCount: 0,
      skippedCount: 0,
      message: 'Device is offline. Queued reports remain safely stored in local outbox.',
    };
  }

  if (!options.token) {
    return {
      syncedCount: 0,
      failedCount: 0,
      skippedCount: 0,
      message: 'Online session token required to synchronize with the central backend.',
    };
  }

  const outbox = await localDb.getOutbox();
  if (outbox.length === 0) {
    return {
      syncedCount: 0,
      failedCount: 0,
      skippedCount: 0,
      message: 'All local reports are synchronized.',
    };
  }

  const nowMs = Date.now();
  const readyReports: ResqReport[] = [];
  let skippedCount = 0;

  for (const item of outbox) {
    if (Date.parse(item.next_retry_at) > nowMs) {
      skippedCount++;
      continue;
    }
    const report = await localDb.getReportById(item.report_id);
    if (report) {
      readyReports.push(report);
    }
  }

  if (readyReports.length === 0) {
    return {
      syncedCount: 0,
      failedCount: 0,
      skippedCount,
      message: `${skippedCount} queued report(s) waiting for backoff retry window.`,
    };
  }

  try {
    if (options.simulateServerFailure) {
      throw new Error('Simulated transient backend timeout (503)');
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const res = await fetch('/api/reports/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${options.token}`,
      },
      body: JSON.stringify({ reports: readyReports }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
      throw new Error(errBody.error || `Sync failed with HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      server_received_at: string;
      acknowledgements: Array<{
        report_id: string;
        status: 'CREATED' | 'ALREADY_EXISTS' | 'REJECTED';
        server_received_at?: string;
        verification_status?: ResqReport['verification_status'];
        error?: string;
      }>;
    };

    let syncedCount = 0;
    let failedCount = 0;

    for (const ack of data.acknowledgements) {
      if (ack.status === 'CREATED' || ack.status === 'ALREADY_EXISTS') {
        await localDb.markReportSynced(
          ack.report_id,
          ack.server_received_at || data.server_received_at,
          ack.verification_status
        );
        syncedCount++;
      } else {
        const currentOutbox = outbox.find((o) => o.report_id === ack.report_id);
        const nextAttempts = (currentOutbox?.attempts || 0) + 1;
        const backoff = computeBackoffMs(nextAttempts);
        await localDb.updateOutboxRetry(
          ack.report_id,
          nextAttempts,
          new Date(Date.now() + backoff).toISOString(),
          ack.error || 'Server rejected payload'
        );
        failedCount++;
      }
    }

    return {
      syncedCount,
      failedCount,
      skippedCount,
      message: `Synchronized ${syncedCount} report(s)${failedCount ? `, ${failedCount} failed` : ''}.`,
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Network error during sync';
    for (const r of readyReports) {
      const currentOutbox = outbox.find((o) => o.report_id === r.report_id);
      const nextAttempts = (currentOutbox?.attempts || 0) + 1;
      const backoff = computeBackoffMs(nextAttempts);
      await localDb.updateOutboxRetry(
        r.report_id,
        nextAttempts,
        new Date(Date.now() + backoff).toISOString(),
        errMsg
      );
    }
    return {
      syncedCount: 0,
      failedCount: readyReports.length,
      skippedCount,
      message: `Sync deferred (${errMsg}). Reports preserved in outbox for retry.`,
    };
  }
}

export async function pullServerReportsIntoLocal(token: string): Promise<ResqReport[] | null> {
  try {
    const res = await fetch('/api/reports', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { reports: ResqReport[] };
    const localReports = await localDb.getAllReports();
    const outboxIds = new Set((await localDb.getOutbox()).map((o) => o.report_id));

    // Merge server-acknowledged records without overwriting unsent local outbox edits
    const toMerge = data.reports.filter((srv) => !outboxIds.has(srv.report_id));
    if (toMerge.length > 0) {
      await localDb.putReportsBulk(toMerge);
    }
    // Also preserve any local-only/pending reports
    const merged = await localDb.getAllReports();
    return merged.length >= localReports.length ? merged : localReports;
  } catch {
    return null;
  }
}
