// =========================================================
// NIRDESHAK Module 2 - Audit Service
// Records immutable audit trail for all post-tender evaluation actions
// =========================================================

const { query } = require('../database');

/**
 * Records an entry into post_tender_audit_logs.
 *
 * @param {Object} entry
 * @param {number} [entry.tenderId]
 * @param {number} [entry.contractorId]
 * @param {string} entry.action
 * @param {string} entry.entityType
 * @param {number} [entry.entityId]
 * @param {string} [entry.performedBy='Evaluation Officer']
 * @param {string} [entry.role='PROCUREMENT_OFFICER']
 * @param {Object} [entry.details={}]
 * @param {string} [entry.ipAddress='127.0.0.1']
 * @param {Object} [dbClient] Optional pg client in active transaction
 * @returns {Promise<Object>}
 */
async function recordPostTenderAuditLog(entry, dbClient = null) {
  const {
    tenderId = null,
    contractorId = null,
    action,
    entityType,
    entityId = null,
    performedBy = 'Evaluation Officer',
    role = 'PROCUREMENT_OFFICER',
    details = {},
    ipAddress = '127.0.0.1'
  } = entry;

  const sql = `
    INSERT INTO post_tender_audit_logs (
      tender_id,
      contractor_id,
      action,
      entity_type,
      entity_id,
      performed_by,
      role,
      details,
      ip_address
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9)
    RETURNING *;
  `;

  const params = [
    tenderId,
    contractorId,
    action,
    entityType,
    entityId,
    performedBy,
    role,
    typeof details === 'string' ? details : JSON.stringify(details),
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
 * Retrieves audit logs for a specific tender workspace.
 */
async function getTenderAuditLogs(tenderId, limit = 100) {
  const res = await query(`
    SELECT * FROM post_tender_audit_logs
    WHERE tender_id = $1
    ORDER BY created_at DESC
    LIMIT $2;
  `, [tenderId, limit]);
  return res.rows;
}

module.exports = {
  recordPostTenderAuditLog,
  getTenderAuditLogs
};
