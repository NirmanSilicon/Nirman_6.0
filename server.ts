import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  createSeedAlerts,
  createSeedReports,
  PREDEFINED_FACILITIES,
} from './src/data/regionBhubaneswar';
import type {
  AuditEvent,
  IncidentCategory,
  PublicAlert,
  ResqReport,
  SeverityLevel,
  UserRole,
  VerificationStatus,
} from './src/types/resqnet';
import {
  sanitizeForPublicView,
  validateCoordinates,
  validateReportInput,
} from './src/utils/reportLogic';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'resqnet.sqlite');
const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

const SESSION_SIGNING_KEY =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash: derived, salt: actualSalt };
}

function verifyPassword(password: string, storedHash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const target = Buffer.from(storedHash, 'hex');
  if (derived.length !== target.length) return false;
  return crypto.timingSafeEqual(derived, target);
}

// Initialize SQLite schema
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    user_id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    region TEXT NOT NULL,
    device_id TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS facilities (
    facility_id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    region TEXT NOT NULL,
    address TEXT NOT NULL,
    public_approved INTEGER NOT NULL DEFAULT 0,
    public_contact TEXT,
    capacity INTEGER,
    last_updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reports (
    report_id TEXT PRIMARY KEY,
    incident_type TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    location_label TEXT NOT NULL,
    facility_id TEXT,
    severity TEXT NOT NULL,
    sync_status TEXT NOT NULL,
    verification_status TEXT NOT NULL,
    observed_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    received_at TEXT NOT NULL,
    last_updated_at TEXT NOT NULL,
    reporter_id TEXT NOT NULL,
    reporter_name TEXT NOT NULL,
    reporter_role TEXT NOT NULL,
    device_id TEXT NOT NULL,
    origin_device_id TEXT NOT NULL,
    source_type TEXT NOT NULL,
    hop_count INTEGER NOT NULL DEFAULT 0,
    ttl INTEGER NOT NULL DEFAULT 4,
    version INTEGER NOT NULL DEFAULT 1,
    schema_version INTEGER NOT NULL DEFAULT 1,
    resource_json TEXT,
    reviewer_note TEXT,
    reviewed_by TEXT,
    reviewed_at TEXT
  );

  CREATE TABLE IF NOT EXISTS audit_events (
    event_id TEXT PRIMARY KEY,
    report_id TEXT NOT NULL,
    actor_id TEXT NOT NULL,
    actor_name TEXT NOT NULL,
    actor_role TEXT NOT NULL,
    action TEXT NOT NULL,
    note TEXT NOT NULL,
    timestamp TEXT NOT NULL,
    FOREIGN KEY (report_id) REFERENCES reports(report_id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS public_alerts (
    alert_id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    severity TEXT NOT NULL,
    region TEXT NOT NULL,
    issued_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    issued_by TEXT NOT NULL,
    category TEXT NOT NULL
  );
`);

function seedDatabase() {
  const defaultPasscode = process.env.RESQNET_FIELD_PASSCODE || 'RESQ-2026';
  const usersCount = db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number };

  if (usersCount.cnt === 0) {
    const seedUsers: Array<{
      user_id: string;
      email: string;
      name: string;
      role: UserRole;
      region: string;
      device_id: string;
    }> = [
      {
        user_id: 'RESP-104',
        email: 'responder@resqnet.org',
        name: 'A. Mohanty (Field Rescue)',
        role: 'FIELD_RESPONDER',
        region: 'Bhubaneswar Sector 4',
        device_id: 'AND-FIELD-04',
      },
      {
        user_id: 'FAC-OP-12',
        email: 'facility@resqnet.org',
        name: 'R. Behera (Warehouse A Lead)',
        role: 'FACILITY_OPERATOR',
        region: 'Bhubaneswar Sector 4',
        device_id: 'AND-WH-01',
      },
      {
        user_id: 'CTRL-01',
        email: 'control@resqnet.org',
        name: 'S. Patnaik (Control Operator)',
        role: 'CONTROL_OPERATOR',
        region: 'Bhubaneswar Sector 4',
        device_id: 'DESK-CTRL-01',
      },
      {
        user_id: 'ADM-01',
        email: 'admin@resqnet.org',
        name: 'D. Choudhury (System Admin)',
        role: 'ADMIN',
        region: 'All Regions',
        device_id: 'DESK-ADM-01',
      },
    ];

    const insertUser = db.prepare(`
      INSERT INTO users (user_id, email, name, role, region, device_id, password_hash, password_salt, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const now = new Date().toISOString();
    for (const u of seedUsers) {
      const { hash, salt } = hashPassword(defaultPasscode);
      insertUser.run(u.user_id, u.email, u.name, u.role, u.region, u.device_id, hash, salt, now);
    }
  }

  const facCount = db.prepare('SELECT COUNT(*) as cnt FROM facilities').get() as { cnt: number };
  if (facCount.cnt === 0) {
    const insertFac = db.prepare(`
      INSERT INTO facilities (facility_id, name, category, latitude, longitude, region, address, public_approved, public_contact, capacity, last_updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const f of PREDEFINED_FACILITIES) {
      insertFac.run(
        f.facility_id,
        f.name,
        f.category,
        f.latitude,
        f.longitude,
        f.region,
        f.address,
        f.public_approved ? 1 : 0,
        f.public_contact ?? null,
        f.capacity ?? null,
        f.last_updated_at
      );
    }
  }

  const repCount = db.prepare('SELECT COUNT(*) as cnt FROM reports').get() as { cnt: number };
  if (repCount.cnt === 0) {
    const seedReports = createSeedReports(Date.now());
    const insertRep = db.prepare(`
      INSERT INTO reports (
        report_id, incident_type, title, description, latitude, longitude, location_label,
        facility_id, severity, sync_status, verification_status, observed_at, created_at,
        received_at, last_updated_at, reporter_id, reporter_name, reporter_role, device_id,
        origin_device_id, source_type, hop_count, ttl, version, schema_version,
        resource_json, reviewer_note, reviewed_by, reviewed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertAud = db.prepare(`
      INSERT INTO audit_events (event_id, report_id, actor_id, actor_name, actor_role, action, note, timestamp)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const r of seedReports) {
      insertRep.run(
        r.report_id,
        r.incident_type,
        r.title,
        r.description,
        r.latitude,
        r.longitude,
        r.location_label,
        r.facility_id ?? null,
        r.severity,
        r.sync_status,
        r.verification_status,
        r.observed_at,
        r.created_at,
        r.received_at ?? r.created_at,
        r.last_updated_at,
        r.reporter_id,
        r.reporter_name,
        r.reporter_role,
        r.device_id,
        r.origin_device_id,
        r.source_type,
        r.hop_count,
        r.ttl,
        r.version,
        r.schema_version,
        r.resource ? JSON.stringify(r.resource) : null,
        r.reviewer_note ?? null,
        r.reviewed_by ?? null,
        r.reviewed_at ?? null
      );
      for (const a of r.audit_trail) {
        insertAud.run(
          a.event_id,
          a.report_id,
          a.actor_id,
          a.actor_name,
          a.actor_role,
          a.action,
          a.note,
          a.timestamp
        );
      }
    }
  }

  const alertCount = db.prepare('SELECT COUNT(*) as cnt FROM public_alerts').get() as { cnt: number };
  if (alertCount.cnt === 0) {
    const alerts = createSeedAlerts(Date.now());
    const insertAlert = db.prepare(`
      INSERT INTO public_alerts (alert_id, title, message, severity, region, issued_at, expires_at, issued_by, category)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const a of alerts) {
      insertAlert.run(
        a.alert_id,
        a.title,
        a.message,
        a.severity,
        a.region,
        a.issued_at,
        a.expires_at,
        a.issued_by,
        a.category
      );
    }
  }
}

seedDatabase();

interface AuthenticatedUser {
  user_id: string;
  email: string;
  name: string;
  role: UserRole;
  region: string;
  device_id: string;
}

interface AuthedRequest extends Request {
  user?: AuthenticatedUser;
}

function hashSessionToken(token: string): string {
  return crypto.createHmac('sha256', SESSION_SIGNING_KEY).update(token).digest('hex');
}

function requireAuth(allowedRoles?: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required. Provide Bearer token.' });
      return;
    }
    const rawToken = header.slice(7).trim();
    if (!rawToken) {
      res.status(401).json({ error: 'Invalid session token.' });
      return;
    }
    const tokenHash = hashSessionToken(rawToken);
    const row = db
      .prepare(
        `SELECT s.expires_at, u.user_id, u.email, u.name, u.role, u.region, u.device_id
         FROM sessions s
         JOIN users u ON u.user_id = s.user_id
         WHERE s.token_hash = ?`
      )
      .get(tokenHash) as (AuthenticatedUser & { expires_at: string }) | undefined;

    if (!row) {
      res.status(401).json({ error: 'Session expired or not found.' });
      return;
    }
    if (Date.parse(row.expires_at) <= Date.now()) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
      res.status(401).json({ error: 'Session expired. Re-authenticate while connected.' });
      return;
    }

    if (allowedRoles && !allowedRoles.includes(row.role)) {
      res.status(403).json({ error: `Role ${row.role} is not authorized for this action.` });
      return;
    }

    req.user = {
      user_id: row.user_id,
      email: row.email,
      name: row.name,
      role: row.role,
      region: row.region,
      device_id: row.device_id,
    };
    next();
  };
}

function rowToReport(row: Record<string, unknown>, auditTrail: AuditEvent[]): ResqReport {
  return {
    report_id: String(row.report_id),
    incident_type: row.incident_type as IncidentCategory,
    title: String(row.title),
    description: String(row.description),
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    location_label: String(row.location_label),
    facility_id: row.facility_id ? String(row.facility_id) : undefined,
    severity: row.severity as SeverityLevel,
    sync_status: 'SYNCED',
    verification_status: row.verification_status as VerificationStatus,
    observed_at: String(row.observed_at),
    created_at: String(row.created_at),
    received_at: String(row.received_at),
    last_updated_at: String(row.last_updated_at),
    reporter_id: String(row.reporter_id),
    reporter_name: String(row.reporter_name),
    reporter_role: row.reporter_role as UserRole,
    device_id: String(row.device_id),
    origin_device_id: String(row.origin_device_id),
    source_type: row.source_type as ResqReport['source_type'],
    hop_count: Number(row.hop_count || 0),
    ttl: Number(row.ttl || 4),
    version: Number(row.version || 1),
    schema_version: Number(row.schema_version || 1),
    retry_count: 0,
    resource: row.resource_json ? JSON.parse(String(row.resource_json)) : undefined,
    reviewer_note: row.reviewer_note ? String(row.reviewer_note) : undefined,
    reviewed_by: row.reviewed_by ? String(row.reviewed_by) : undefined,
    reviewed_at: row.reviewed_at ? String(row.reviewed_at) : undefined,
    audit_trail: auditTrail,
  };
}

function fetchAllServerReports(): ResqReport[] {
  const rows = db
    .prepare('SELECT * FROM reports ORDER BY received_at DESC')
    .all() as Array<Record<string, unknown>>;
  const auditRows = db
    .prepare('SELECT * FROM audit_events ORDER BY timestamp ASC')
    .all() as unknown as AuditEvent[];
  const auditByReport = new Map<string, AuditEvent[]>();
  for (const a of auditRows) {
    const list = auditByReport.get(a.report_id) || [];
    list.push(a);
    auditByReport.set(a.report_id, list);
  }
  return rows.map((row) => rowToReport(row, auditByReport.get(String(row.report_id)) || []));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    const counts = db
      .prepare('SELECT COUNT(*) as reports FROM reports')
      .get() as { reports: number };
    res.json({
      status: 'ok',
      storage: 'sqlite',
      server_time: new Date().toISOString(),
      reports_count: counts.reports,
    });
  });

  // Authentication endpoints
  app.post('/api/auth/login', (req, res) => {
    const { email, passcode } = req.body || {};
    if (typeof email !== 'string' || typeof passcode !== 'string') {
      res.status(400).json({ error: 'Email and passcode are required.' });
      return;
    }
    const userRow = db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(email.trim().toLowerCase()) as
      | (AuthenticatedUser & { password_hash: string; password_salt: string })
      | undefined;

    if (!userRow || !verifyPassword(passcode, userRow.password_hash, userRow.password_salt)) {
      res.status(401).json({ error: 'Invalid responder credentials.' });
      return;
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashSessionToken(rawToken);
    const now = new Date();
    const expires = new Date(now.getTime() + 24 * 3600_000);

    db.prepare(
      'INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
    ).run(tokenHash, userRow.user_id, expires.toISOString(), now.toISOString());

    res.json({
      token: rawToken,
      provisionedAt: now.toISOString(),
      expiresAt: expires.toISOString(),
      user: {
        userId: userRow.user_id,
        email: userRow.email,
        name: userRow.name,
        role: userRow.role,
        region: userRow.region,
        deviceId: userRow.device_id,
      },
    });
  });

  app.get('/api/auth/me', requireAuth(), (req: AuthedRequest, res) => {
    res.json({ user: req.user });
  });

  app.post('/api/auth/logout', requireAuth(), (req: AuthedRequest, res) => {
    const rawToken = req.headers.authorization!.slice(7).trim();
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashSessionToken(rawToken));
    res.json({ ok: true });
  });

  // Facilities endpoint (role-aware)
  app.get('/api/facilities', requireAuth(), (_req, res) => {
    const rows = db.prepare('SELECT * FROM facilities ORDER BY name ASC').all() as Array<
      Record<string, unknown>
    >;
    res.json({
      facilities: rows.map((r) => ({
        ...r,
        public_approved: Boolean(r.public_approved),
      })),
    });
  });

  // Synchronized reports list (authenticated operational users)
  app.get(
    '/api/reports',
    requireAuth(['FIELD_RESPONDER', 'FACILITY_OPERATOR', 'CONTROL_OPERATOR', 'ADMIN']),
    (req, res) => {
      const category = typeof req.query.category === 'string' ? req.query.category : '';
      const severity = typeof req.query.severity === 'string' ? req.query.severity : '';
      const verification =
        typeof req.query.verification === 'string' ? req.query.verification : '';
      const search = typeof req.query.search === 'string' ? req.query.search.toLowerCase() : '';

      let reports = fetchAllServerReports();
      if (category && category !== 'ALL') {
        reports = reports.filter((r) => r.incident_type === category);
      }
      if (severity && severity !== 'ALL') {
        reports = reports.filter((r) => r.severity === severity);
      }
      if (verification && verification !== 'ALL') {
        reports = reports.filter((r) => r.verification_status === verification);
      }
      if (search) {
        reports = reports.filter(
          (r) =>
            r.title.toLowerCase().includes(search) ||
            r.description.toLowerCase().includes(search) ||
            r.location_label.toLowerCase().includes(search) ||
            r.report_id.toLowerCase().includes(search)
        );
      }

      res.json({
        reports,
        server_time: new Date().toISOString(),
      });
    }
  );

  // Idempotent report ingestion endpoint
  app.post(
    '/api/reports/sync',
    requireAuth(['FIELD_RESPONDER', 'FACILITY_OPERATOR', 'CONTROL_OPERATOR', 'ADMIN']),
    (req: AuthedRequest, res) => {
      const payload = req.body;
      const incomingList: Partial<ResqReport>[] = Array.isArray(payload?.reports)
        ? payload.reports
        : payload?.report
          ? [payload.report]
          : [payload];

      if (incomingList.length === 0 || incomingList.length > 50) {
        res.status(400).json({ error: 'Provide between 1 and 50 reports per sync request.' });
        return;
      }

      const serverReceivedAt = new Date().toISOString();
      const acknowledgements: Array<{
        report_id: string;
        status: 'CREATED' | 'ALREADY_EXISTS' | 'REJECTED';
        server_received_at?: string;
        verification_status?: VerificationStatus;
        error?: string;
      }> = [];

      const findExisting = db.prepare('SELECT report_id, received_at, verification_status FROM reports WHERE report_id = ?');
      const findFacilityConflict = db.prepare(
        `SELECT report_id, resource_json, verification_status
         FROM reports
         WHERE facility_id = ? AND incident_type IN ('RESOURCE_SHORTAGE', 'HOSPITAL_STATUS', 'SHELTER_STATUS')
         ORDER BY received_at DESC LIMIT 5`
      );
      const insertReport = db.prepare(`
        INSERT INTO reports (
          report_id, incident_type, title, description, latitude, longitude, location_label,
          facility_id, severity, sync_status, verification_status, observed_at, created_at,
          received_at, last_updated_at, reporter_id, reporter_name, reporter_role, device_id,
          origin_device_id, source_type, hop_count, ttl, version, schema_version, resource_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'SYNCED', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const markConflict = db.prepare(
        `UPDATE reports SET verification_status = 'CONFLICTING', last_updated_at = ? WHERE report_id = ? AND verification_status = 'UNREVIEWED'`
      );
      const insertAudit = db.prepare(`
        INSERT OR IGNORE INTO audit_events (event_id, report_id, actor_id, actor_name, actor_role, action, note, timestamp)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const item of incomingList) {
        const reportId = typeof item.report_id === 'string' ? item.report_id.trim() : '';
        if (!reportId || reportId.length < 3) {
          acknowledgements.push({
            report_id: reportId || 'UNKNOWN',
            status: 'REJECTED',
            error: 'Missing unique report_id.',
          });
          continue;
        }

        // Idempotency check
        const existing = findExisting.get(reportId) as
          | { report_id: string; received_at: string; verification_status: VerificationStatus }
          | undefined;
        if (existing) {
          acknowledgements.push({
            report_id: reportId,
            status: 'ALREADY_EXISTS',
            server_received_at: existing.received_at,
            verification_status: existing.verification_status,
          });
          continue;
        }

        const validation = validateReportInput({
          incident_type: item.incident_type as IncidentCategory,
          title: String(item.title || ''),
          description: String(item.description || ''),
          latitude: Number(item.latitude),
          longitude: Number(item.longitude),
          location_label: String(item.location_label || ''),
          facility_id: item.facility_id,
          severity: item.severity as SeverityLevel,
          observed_at: String(item.observed_at || ''),
          resource: item.resource,
        });

        if (!validation.valid || !validateCoordinates(Number(item.latitude), Number(item.longitude))) {
          acknowledgements.push({
            report_id: reportId,
            status: 'REJECTED',
            error: Object.values(validation.errors).join(' '),
          });
          continue;
        }

        let initialVerification: VerificationStatus = 'UNREVIEWED';
        if (item.facility_id && item.resource) {
          const priorRows = findFacilityConflict.all(item.facility_id) as Array<{
            report_id: string;
            resource_json: string | null;
            verification_status: string;
          }>;
          const conflictingRow = priorRows.find((pr) => {
            if (!pr.resource_json) return false;
            const parsed = JSON.parse(pr.resource_json);
            return (
              parsed.resource_type === item.resource!.resource_type &&
              (parsed.availability_status !== item.resource!.availability_status ||
                parsed.available_quantity !== item.resource!.available_quantity)
            );
          });
          if (conflictingRow) {
            initialVerification = 'CONFLICTING';
            markConflict.run(serverReceivedAt, conflictingRow.report_id);
          }
        }

        const sourceType =
          item.source_type === 'BLE_DIRECT' || item.source_type === 'RELAY'
            ? item.source_type
            : 'INTERNET_SYNC';

        insertReport.run(
          reportId,
          item.incident_type!,
          item.title!.trim(),
          item.description!.trim(),
          Number(item.latitude),
          Number(item.longitude),
          item.location_label!.trim(),
          item.facility_id ?? null,
          item.severity!,
          initialVerification,
          item.observed_at!,
          item.created_at || item.observed_at!,
          serverReceivedAt,
          serverReceivedAt,
          item.reporter_id || req.user!.user_id,
          item.reporter_name || req.user!.name,
          item.reporter_role || req.user!.role,
          item.device_id || req.user!.device_id,
          item.origin_device_id || item.device_id || req.user!.device_id,
          sourceType,
          Number(item.hop_count || 0),
          Number(item.ttl || 4),
          Number(item.version || 1),
          Number(item.schema_version || 1),
          item.resource ? JSON.stringify(item.resource) : null
        );

        if (Array.isArray(item.audit_trail)) {
          for (const aud of item.audit_trail) {
            insertAudit.run(
              aud.event_id || `AUD-${crypto.randomUUID().slice(0, 8)}`,
              reportId,
              aud.actor_id || req.user!.user_id,
              aud.actor_name || req.user!.name,
              aud.actor_role || req.user!.role,
              aud.action || 'CREATED_LOCAL',
              aud.note || '',
              aud.timestamp || serverReceivedAt
            );
          }
        }

        insertAudit.run(
          `AUD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
          reportId,
          req.user!.user_id,
          req.user!.name,
          req.user!.role,
          'SYNCED_SERVER',
          `Ingested by server via ${req.user!.device_id}.`,
          serverReceivedAt
        );

        acknowledgements.push({
          report_id: reportId,
          status: 'CREATED',
          server_received_at: serverReceivedAt,
          verification_status: initialVerification,
        });
      }

      res.json({
        server_received_at: serverReceivedAt,
        acknowledgements,
      });
    }
  );

  // Control-centre verification workflow (CONTROL_OPERATOR or ADMIN only)
  app.patch(
    '/api/reports/:reportId/verify',
    requireAuth(['CONTROL_OPERATOR', 'ADMIN']),
    (req: AuthedRequest, res) => {
      const { reportId } = req.params;
      const { verification_status, note } = req.body || {};

      const allowed: VerificationStatus[] = [
        'VERIFIED',
        'NEEDS_CLARIFICATION',
        'CONFLICTING',
        'REJECTED',
        'RESOLVED',
      ];
      if (!allowed.includes(verification_status)) {
        res.status(400).json({ error: 'Invalid verification_status.' });
        return;
      }

      const existing = db
        .prepare('SELECT report_id FROM reports WHERE report_id = ?')
        .get(reportId);
      if (!existing) {
        res.status(404).json({ error: 'Report not found on server.' });
        return;
      }

      const now = new Date().toISOString();
      const reviewerLabel = `${req.user!.user_id} (${req.user!.name.split(' (')[0]})`;
      db.prepare(
        `UPDATE reports
         SET verification_status = ?, reviewer_note = ?, reviewed_by = ?, reviewed_at = ?, last_updated_at = ?
         WHERE report_id = ?`
      ).run(
        verification_status,
        typeof note === 'string' ? note.trim() : null,
        reviewerLabel,
        now,
        now,
        reportId
      );

      const actionMap: Record<VerificationStatus, AuditEvent['action']> = {
        UNREVIEWED: 'NOTE_ADDED',
        VERIFIED: 'VERIFIED',
        NEEDS_CLARIFICATION: 'FLAGGED_CLARIFICATION',
        CONFLICTING: 'MARKED_CONFLICTING',
        REJECTED: 'REJECTED',
        RESOLVED: 'RESOLVED',
      };

      db.prepare(
        `INSERT INTO audit_events (event_id, report_id, actor_id, actor_name, actor_role, action, note, timestamp)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        `AUD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
        reportId,
        req.user!.user_id,
        req.user!.name,
        req.user!.role,
        actionMap[verification_status as VerificationStatus],
        typeof note === 'string' && note.trim()
          ? note.trim()
          : `Status updated to ${verification_status}`,
        now
      );

      const updated = fetchAllServerReports().find((r) => r.report_id === reportId);
      res.json({ report: updated });
    }
  );

  // Official public alert creation (CONTROL_OPERATOR or ADMIN only)
  app.post(
    '/api/alerts',
    requireAuth(['CONTROL_OPERATOR', 'ADMIN']),
    (req: AuthedRequest, res) => {
      const { title, message, severity, category, region, hoursValid } = req.body || {};
      if (typeof title !== 'string' || title.trim().length < 4) {
        res.status(400).json({ error: 'Alert title must be at least 4 characters.' });
        return;
      }
      if (typeof message !== 'string' || message.trim().length < 10) {
        res.status(400).json({ error: 'Alert message must be at least 10 characters.' });
        return;
      }
      const validSeverities: SeverityLevel[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
      const validCats: PublicAlert['category'][] = [
        'EVACUATION',
        'SHELTER_OPEN',
        'ROAD_CLOSURE',
        'SAFETY_ADVISORY',
      ];
      const safeSev = validSeverities.includes(severity) ? severity : 'HIGH';
      const safeCat = validCats.includes(category) ? category : 'SAFETY_ADVISORY';
      const hours = Math.min(72, Math.max(1, Number(hoursValid) || 6));

      const now = new Date();
      const alert: PublicAlert = {
        alert_id: `ALT-${now.getFullYear()}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`,
        title: title.trim(),
        message: message.trim(),
        severity: safeSev,
        region: typeof region === 'string' && region.trim() ? region.trim() : 'Bhubaneswar Sector 4',
        issued_at: now.toISOString(),
        expires_at: new Date(now.getTime() + hours * 3600_000).toISOString(),
        issued_by: `${req.user!.name} · Control Centre`,
        category: safeCat,
      };

      db.prepare(
        `INSERT INTO public_alerts (alert_id, title, message, severity, region, issued_at, expires_at, issued_by, category)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        alert.alert_id,
        alert.title,
        alert.message,
        alert.severity,
        alert.region,
        alert.issued_at,
        alert.expires_at,
        alert.issued_by,
        alert.category
      );

      res.status(201).json({ alert });
    }
  );

  // Sanitized public safety endpoint (no responder PII, no raw warehouse stocks)
  app.get('/api/public/overview', (_req, res) => {
    const reports = fetchAllServerReports();
    const facRows = db.prepare('SELECT * FROM facilities').all() as Array<Record<string, unknown>>;
    const facilities = facRows.map((r) => ({
      facility_id: String(r.facility_id),
      name: String(r.name),
      category: r.category as PREDEFINED_FACILITIES_CAT,
      latitude: Number(r.latitude),
      longitude: Number(r.longitude),
      region: String(r.region),
      address: String(r.address),
      public_approved: Boolean(r.public_approved),
      public_contact: r.public_contact ? String(r.public_contact) : undefined,
      capacity: r.capacity ? Number(r.capacity) : undefined,
      last_updated_at: String(r.last_updated_at),
    }));
    const alerts = db
      .prepare('SELECT * FROM public_alerts ORDER BY issued_at DESC')
      .all() as unknown as PublicAlert[];

    res.json(sanitizeForPublicView(reports, facilities, alerts));
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RESQNET server running on http://0.0.0.0:${PORT}`);
  });
}

type PREDEFINED_FACILITIES_CAT = (typeof PREDEFINED_FACILITIES)[number]['category'];

startServer().catch((err) => {
  console.error('Failed to start RESQNET server:', err);
  process.exit(1);
});
