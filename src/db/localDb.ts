import { PREDEFINED_FACILITIES, createSeedReports } from '../data/regionBhubaneswar';
import type { Facility, ResqReport, UserSession } from '../types/resqnet';

const DB_NAME = 'resqnet_field_db';
const DB_VERSION = 1;

export interface OutboxItem {
  report_id: string;
  queued_at: string;
  attempts: number;
  next_retry_at: string;
  last_error?: string;
}

export interface TransferLogEntry {
  id: string;
  direction: 'OUTGOING' | 'INCOMING';
  peer_device_id: string;
  report_id: string;
  status: 'ACKED' | 'REJECTED' | 'DUPLICATE' | 'FAILED';
  bytes: number;
  timestamp: string;
  detail: string;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('reports')) {
        const store = db.createObjectStore('reports', { keyPath: 'report_id' });
        store.createIndex('sync_status', 'sync_status', { unique: false });
        store.createIndex('observed_at', 'observed_at', { unique: false });
      }
      if (!db.objectStoreNames.contains('outbox')) {
        db.createObjectStore('outbox', { keyPath: 'report_id' });
      }
      if (!db.objectStoreNames.contains('facilities')) {
        db.createObjectStore('facilities', { keyPath: 'facility_id' });
      }
      if (!db.objectStoreNames.contains('meta')) {
        db.createObjectStore('meta', { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains('transfer_logs')) {
        db.createObjectStore('transfer_logs', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txPromise<T>(tx: IDBTransaction, resultFn?: () => T): Promise<T> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(resultFn ? resultFn() : (undefined as T));
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

function reqPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const localDb = {
  schemaVersion: DB_VERSION,
  dbName: DB_NAME,

  async ensureSeeded(): Promise<void> {
    const db = await openDb();
    const tx = db.transaction(['meta', 'facilities', 'reports'], 'readwrite');
    const metaStore = tx.objectStore('meta');
    const seededFlag = await reqPromise(metaStore.get('seeded_v1'));

    if (!seededFlag) {
      const facStore = tx.objectStore('facilities');
      for (const f of PREDEFINED_FACILITIES) {
        facStore.put(f);
      }
      const repStore = tx.objectStore('reports');
      for (const r of createSeedReports(Date.now())) {
        repStore.put(r);
      }
      metaStore.put({ key: 'seeded_v1', value: new Date().toISOString() });
    }
    await txPromise(tx);
    db.close();
  },

  async getAllReports(): Promise<ResqReport[]> {
    const db = await openDb();
    const tx = db.transaction(['reports'], 'readonly');
    const items = (await reqPromise(tx.objectStore('reports').getAll())) as ResqReport[];
    db.close();
    return items.sort((a, b) => Date.parse(b.observed_at) - Date.parse(a.observed_at));
  },

  async getReportById(reportId: string): Promise<ResqReport | undefined> {
    const db = await openDb();
    const tx = db.transaction(['reports'], 'readonly');
    const item = (await reqPromise(tx.objectStore('reports').get(reportId))) as ResqReport | undefined;
    db.close();
    return item;
  },

  async saveReportWithOutbox(report: ResqReport, enqueueOutbox = true): Promise<void> {
    const db = await openDb();
    const tx = db.transaction(['reports', 'outbox'], 'readwrite');
    tx.objectStore('reports').put(report);
    if (enqueueOutbox) {
      const outboxEntry: OutboxItem = {
        report_id: report.report_id,
        queued_at: new Date().toISOString(),
        attempts: report.retry_count || 0,
        next_retry_at: new Date().toISOString(),
      };
      tx.objectStore('outbox').put(outboxEntry);
    }
    await txPromise(tx);
    db.close();
  },

  async putReportsBulk(reports: ResqReport[]): Promise<void> {
    const db = await openDb();
    const tx = db.transaction(['reports'], 'readwrite');
    const store = tx.objectStore('reports');
    for (const r of reports) {
      store.put(r);
    }
    await txPromise(tx);
    db.close();
  },

  async getOutbox(): Promise<OutboxItem[]> {
    const db = await openDb();
    const tx = db.transaction(['outbox'], 'readonly');
    const items = (await reqPromise(tx.objectStore('outbox').getAll())) as OutboxItem[];
    db.close();
    return items.sort((a, b) => Date.parse(a.queued_at) - Date.parse(b.queued_at));
  },

  async updateOutboxRetry(reportId: string, attempts: number, nextRetryAt: string, error: string): Promise<void> {
    const db = await openDb();
    const tx = db.transaction(['outbox', 'reports'], 'readwrite');
    const outboxStore = tx.objectStore('outbox');
    const existing = (await reqPromise(outboxStore.get(reportId))) as OutboxItem | undefined;
    if (existing) {
      outboxStore.put({
        ...existing,
        attempts,
        next_retry_at: nextRetryAt,
        last_error: error,
      });
    }
    const repStore = tx.objectStore('reports');
    const rep = (await reqPromise(repStore.get(reportId))) as ResqReport | undefined;
    if (rep) {
      repStore.put({
        ...rep,
        sync_status: 'RETRY_REQUIRED',
        retry_count: attempts,
        last_error: error,
      });
    }
    await txPromise(tx);
    db.close();
  },

  async markReportSynced(
    reportId: string,
    serverReceivedAt: string,
    verificationStatus?: ResqReport['verification_status']
  ): Promise<void> {
    const db = await openDb();
    const tx = db.transaction(['outbox', 'reports'], 'readwrite');
    tx.objectStore('outbox').delete(reportId);
    const repStore = tx.objectStore('reports');
    const rep = (await reqPromise(repStore.get(reportId))) as ResqReport | undefined;
    if (rep) {
      repStore.put({
        ...rep,
        sync_status: 'SYNCED',
        received_at: serverReceivedAt,
        verification_status: verificationStatus || rep.verification_status,
        last_error: undefined,
      });
    }
    await txPromise(tx);
    db.close();
  },

  async getFacilities(): Promise<Facility[]> {
    const db = await openDb();
    const tx = db.transaction(['facilities'], 'readonly');
    const items = (await reqPromise(tx.objectStore('facilities').getAll())) as Facility[];
    db.close();
    return items.length > 0 ? items : PREDEFINED_FACILITIES;
  },

  async saveProvisionedProfile(profile: Omit<UserSession, 'token'> | null): Promise<void> {
    const db = await openDb();
    const tx = db.transaction(['meta'], 'readwrite');
    if (profile) {
      tx.objectStore('meta').put({ key: 'provisioned_profile', value: profile });
    } else {
      tx.objectStore('meta').delete('provisioned_profile');
    }
    await txPromise(tx);
    db.close();
  },

  async getProvisionedProfile(): Promise<Omit<UserSession, 'token'> | null> {
    const db = await openDb();
    const tx = db.transaction(['meta'], 'readonly');
    const row = (await reqPromise(tx.objectStore('meta').get('provisioned_profile'))) as
      | { key: string; value: Omit<UserSession, 'token'> }
      | undefined;
    db.close();
    return row ? row.value : null;
  },

  async addTransferLog(entry: TransferLogEntry): Promise<void> {
    const db = await openDb();
    const tx = db.transaction(['transfer_logs'], 'readwrite');
    tx.objectStore('transfer_logs').put(entry);
    await txPromise(tx);
    db.close();
  },

  async getTransferLogs(): Promise<TransferLogEntry[]> {
    const db = await openDb();
    const tx = db.transaction(['transfer_logs'], 'readonly');
    const items = (await reqPromise(tx.objectStore('transfer_logs').getAll())) as TransferLogEntry[];
    db.close();
    return items.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
  },

  async getDiagnostics() {
    const [reports, outbox, facilities, logs] = await Promise.all([
      this.getAllReports(),
      this.getOutbox(),
      this.getFacilities(),
      this.getTransferLogs(),
    ]);
    return {
      dbName: DB_NAME,
      schemaVersion: DB_VERSION,
      reportsCount: reports.length,
      outboxCount: outbox.length,
      facilitiesCount: facilities.length,
      transferLogsCount: logs.length,
    };
  },
};
