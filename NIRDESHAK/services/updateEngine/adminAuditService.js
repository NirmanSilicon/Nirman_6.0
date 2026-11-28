// =========================================================
// Nirdeshak - Admin Audit Service
// Module: services/updateEngine/adminAuditService.js
//
// Responsibilities:
// - Immutable audit logging for all administrative & system actions
// - Preserves accountability, user identities, and IP addresses
// - Provides query and filtering methods for the Administrative Dashboard
// =========================================================

const { query } = require('../../database');

/**
 * Records an entry into the administrative audit log.
 * Accepts optional client object for transactional logging.
 *
 * @param {Object} entry
 * @param {string} entry.action Action name (e.g. UPDATE_APPROVED, MONITORING_RUN)
 * @param {string} entry.entityType Entity category ('standard', 'pending_update', etc.)
 * @param {number} [entry.entityId] Optional entity foreign key
 * @param {string} [entry.performedBy='System Administrator']
 * @param {Object} [entry.details={}] Structured action details
 * @param {string} [entry.ipAddress='127.0.0.1']
 * @param {Object} [dbClient] Optional pg client in active transaction
 * @returns {Promise<Object>} Inserted audit log record
 */
async function recordAuditLog(entry, dbClient = null) {
  const {
    action,
    entityType,
    entityId = null,
    performedBy = 'System Administrator',
    details = {},
    ipAddress = '127.0.0.1'
  } = entry;

  const sql = `
    INSERT INTO admin_audit_logs (
      action,
      entity_type,
      entity_id,
      performed_by,
      details,
      ip_address
    ) VALUES ($1, $2, $3, $4, $5::jsonb, $6)
    RETURNING *;
  `;

  const params = [
    action,
    entityType,
    entityId,
    performedBy,
    JSON.stringify(details),
    ipAddress
  ];

  if (dbClient) {
    const res = await dbClient.query(sql, params);
    return res.rows[0];
  } else {
    const res = await query(sql, params);
    return res.rows[0];
  }
}

/**
 * Retrieves audit logs with optional filters and pagination.
 *
 * @param {Object} [filters={}]
 * @param {string} [filters.action]
 * @param {string} [filters.entityType]
 * @param {number} [filters.limit=50]
 * @param {number} [filters.offset=0]
 * @returns {Promise<Array<Object>>} Audit log entries
 */
async function getAuditLogs(filters = {}) {
  const limit = Math.min(parseInt(filters.limit, 10) || 50, 200);
  const offset = Math.max(parseInt(filters.offset, 10) || 0, 0);

  let sql = `SELECT * FROM admin_audit_logs WHERE 1=1`;
  const params = [];

  if (filters.action) {
    sql += ` AND action = $${params.length + 1}`;
    params.push(filters.action);
  }

  if (filters.entityType) {
    sql += ` AND entity_type = $${params.length + 1}`;
    params.push(filters.entityType);
  }

  sql += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2};`;
  params.push(limit, offset);

  const res = await query(sql, params);
  return res.rows;
}

/**
 * Retrieves audit log summary statistics.
 * @returns {Promise<Object>}
 */
async function getAuditStatistics() {
  const statsRes = await query(`
    SELECT
      COUNT(*) as total_actions,
      COUNT(CASE WHEN action = 'UPDATE_APPROVED' THEN 1 END) as total_approved,
      COUNT(CASE WHEN action = 'UPDATE_REJECTED' THEN 1 END) as total_rejected,
      COUNT(CASE WHEN action = 'MONITORING_RUN' THEN 1 END) as total_monitoring_runs,
      MAX(created_at) as last_action_time
    FROM admin_audit_logs;
  `);

  return statsRes.rows[0];
}

module.exports = {
  recordAuditLog,
  getAuditLogs,
  getAuditStatistics
};
