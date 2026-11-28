// =========================================================
// Nirdeshak - Standards Update Approval Service
// Module: services/updateEngine/updateApprovalService.js
//
// Responsibilities:
// - Human-in-the-loop administrative approval workflow
// - Applies verified updates inside PostgreSQL ACID transactions
// - Updates standard version, edition, status, amendments, and supersession
// - Automatically refreshes 3072-dim vector embeddings
// - Re-evaluates product-standard mappings to prevent obsolete citations
// - Maintains full administrative audit trail in admin_audit_logs
// =========================================================

const { Pool } = require('pg');
const { query } = require('../../database');
const { generateAndStoreStandardEmbedding } = require('../../embeddings');
const { recordAuditLog } = require('./adminAuditService');

function getPool() {
  return new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres:surya123@localhost:5432/nirdeshak_clean_20261126'
  });
}

/**
 * Retrieves pending updates matching optional filter criteria.
 *
 * @param {Object} [filters={}]
 * @param {string} [filters.status='PENDING_APPROVAL']
 * @param {string} [filters.updateType]
 * @param {number} [filters.limit=50]
 * @returns {Promise<Array<Object>>} Pending updates list
 */
async function getPendingUpdates(filters = {}) {
  const status = filters.status || 'PENDING_APPROVAL';
  const limit = Math.min(parseInt(filters.limit, 10) || 50, 200);

  let sql = `
    SELECT
      pu.*,
      s.is_number as original_is_number,
      s.version as current_version,
      s.publication_year as current_publication_year,
      s.status as current_status,
      sc.deterministic_diff_summary,
      ia.summary_of_changes as impact_summary,
      jsonb_array_length(COALESCE(ia.affected_product_families, '[]'::jsonb)) as affected_products_count
    FROM standards_pending_updates pu
    LEFT JOIN standards s ON pu.standard_id = s.id
    LEFT JOIN standards_change_comparisons sc ON pu.comparison_id = sc.id
    LEFT JOIN standards_impact_analyses ia ON pu.impact_analysis_id = ia.id
    WHERE pu.review_status = $1
  `;

  const params = [status];

  if (filters.updateType) {
    sql += ` AND pu.update_type = $2`;
    params.push(filters.updateType);
  }

  sql += ` ORDER BY pu.created_at DESC LIMIT $${params.length + 1};`;
  params.push(limit);

  const res = await query(sql, params);
  return res.rows;
}

/**
 * Retrieves full details for a single pending update, including comparisons and impact analysis.
 *
 * @param {number} id Pending update ID
 * @returns {Promise<Object|null>} Detailed update record
 */
async function getPendingUpdateById(id) {
  const updateRes = await query(`
    SELECT
      pu.*,
      s.title as existing_standard_title,
      s.version as existing_version,
      s.publication_year as existing_publication_year,
      s.reaffirmation_year as existing_reaffirmation_year,
      s.status as existing_status
    FROM standards_pending_updates pu
    LEFT JOIN standards s ON pu.standard_id = s.id
    WHERE pu.id = $1;
  `, [id]);

  if (updateRes.rows.length === 0) return null;
  const update = updateRes.rows[0];

  // Fetch comparison
  let comparison = null;
  if (update.comparison_id) {
    const compRes = await query(`SELECT * FROM standards_change_comparisons WHERE id = $1;`, [update.comparison_id]);
    comparison = compRes.rows[0] || null;
  }

  // Fetch impact analysis
  let impact = null;
  if (update.impact_analysis_id) {
    const impRes = await query(`SELECT * FROM standards_impact_analyses WHERE id = $1;`, [update.impact_analysis_id]);
    impact = impRes.rows[0] || null;
  }

  return {
    ...update,
    comparison,
    impactAnalysis: impact
  };
}

/**
 * Executes administrative approval for a pending standard update.
 * All operations take place inside an atomic PostgreSQL transaction.
 *
 * @param {number} id Pending update ID
 * @param {Object} options
 * @param {string} [options.adminUser='System Administrator']
 * @param {string} [options.notes] Optional administrative rationale
 * @param {string} [options.ipAddress]
 * @returns {Promise<Object>} Result of approval operation
 */
async function approveUpdate(id, options = {}) {
  const adminUser = options.adminUser || 'System Administrator';
  const adminNotes = options.notes || 'Approved through NIRDESHAK Administrative Console';
  const ipAddress = options.ipAddress || '127.0.0.1';

  const pending = await getPendingUpdateById(id);
  if (!pending) {
    throw new Error(`Pending update #${id} not found.`);
  }

  if (pending.review_status !== 'PENDING_APPROVAL') {
    throw new Error(`Pending update #${id} has already been reviewed (Status: ${pending.review_status}).`);
  }

  const pool = getPool();
  const client = await pool.connect();

  let affectedStandardId = pending.standard_id;
  let embeddingRefreshed = false;

  try {
    await client.query('BEGIN');

    const updateType = pending.update_type;
    const now = new Date();

    if (updateType === 'REVISED_EDITION') {
      if (pending.standard_id) {
        // Record previous version in history before updating
        await client.query(`
          INSERT INTO standards_version_history (
            standard_id,
            is_number,
            version_label,
            publication_year,
            reaffirmation_year,
            status,
            change_summary,
            effective_to
          ) SELECT
            id, is_number, version, publication_year, reaffirmation_year, status,
            'Superseded by revised edition ' || $1,
            $2
          FROM standards WHERE id = $3;
        `, [pending.is_number, now, pending.standard_id]);

        // Update active standard record
        const supersedesJson = JSON.stringify(pending.supersedes_is_number ? [pending.supersedes_is_number] : []);
        await client.query(`
          UPDATE standards
          SET
            is_number = $1,
            title = COALESCE($2, title),
            version = $3,
            publication_year = $4,
            reaffirmation_year = $5,
            status = 'active',
            supersedes = $6::jsonb,
            updated_at = $7
          WHERE id = $8;
        `, [
          pending.is_number,
          pending.detected_title,
          pending.detected_edition || 'Revised Edition',
          pending.detected_publication_year,
          pending.detected_reaffirmation_year || null,
          supersedesJson,
          now,
          pending.standard_id
        ]);
      }
    } else if (updateType === 'WITHDRAWN') {
      if (pending.standard_id) {
        await client.query(`
          UPDATE standards
          SET
            status = 'withdrawn',
            updated_at = $1
          WHERE id = $2;
        `, [now, pending.standard_id]);

        // Flag affected product mappings
        await client.query(`
          UPDATE product_standard_mappings
          SET
            verification_status = 'WITHDRAWN_ADVISORY',
            applicability_explanation = applicability_explanation || ' [NOTICE: Standard officially marked Withdrawn by BIS]'
          WHERE standard_id = $1;
        `, [pending.standard_id]);
      }
    } else if (updateType === 'SUPERSEDED') {
      if (pending.standard_id) {
        const supersededByJson = JSON.stringify(pending.superseded_by_is_number ? [pending.superseded_by_is_number] : []);
        await client.query(`
          UPDATE standards
          SET
            status = 'superseded',
            superseded_by = $1::jsonb,
            updated_at = $2
          WHERE id = $3;
        `, [supersededByJson, now, pending.standard_id]);
      }
    } else if (updateType === 'AMENDMENT') {
      if (pending.standard_id && pending.amendment_number) {
        const amendmentObj = {
          number: pending.amendment_number,
          date: now.toISOString().split('T')[0],
          notes: pending.admin_notes || 'Official Amendment Incorporated'
        };

        await client.query(`
          UPDATE standards
          SET
            amendments = COALESCE(amendments, '[]'::jsonb) || $1::jsonb,
            updated_at = $2
          WHERE id = $3;
        `, [JSON.stringify(amendmentObj), now, pending.standard_id]);

        await client.query(`
          INSERT INTO standards_amendment_history (
            standard_id,
            is_number,
            amendment_number,
            amendment_date,
            key_changes
          ) VALUES ($1, $2, $3, $4, $5);
        `, [
          pending.standard_id,
          pending.is_number,
          pending.amendment_number,
          now,
          pending.admin_notes || 'Approved Amendment'
        ]);
      }
    } else if (updateType === 'REAFFIRMATION') {
      if (pending.standard_id) {
        await client.query(`
          UPDATE standards
          SET
            reaffirmation_year = $1,
            updated_at = $2
          WHERE id = $3;
        `, [pending.detected_reaffirmation_year, now, pending.standard_id]);
      }
    } else if (updateType === 'NEW_STANDARD') {
      const newStdRes = await client.query(`
        INSERT INTO standards (
          canonical_id,
          is_number,
          title,
          category,
          status,
          version,
          publication_year,
          reaffirmation_year,
          source
        ) VALUES ($1, $2, $3, 'Standard', 'active', $4, $5, $6, 'BIS_UPDATE_ENGINE')
        RETURNING id;
      `, [
        `std_${Date.now()}`,
        pending.is_number,
        pending.detected_title,
        pending.detected_edition || 'First Edition',
        pending.detected_publication_year || now.getFullYear(),
        pending.detected_reaffirmation_year || null
      ]);
      affectedStandardId = newStdRes.rows[0].id;
    }

    // Mark pending update as APPROVED
    await client.query(`
      UPDATE standards_pending_updates
      SET
        review_status = 'APPROVED',
        reviewed_by = $1,
        reviewed_at = $2,
        admin_notes = $3
      WHERE id = $4;
    `, [adminUser, now, adminNotes, id]);

    // Mark associated notification as read
    await client.query(`
      UPDATE standards_update_notifications
      SET
        is_read = true,
        read_at = $1
      WHERE pending_update_id = $2;
    `, [now, id]);

    // Record in Audit Log
    await recordAuditLog({
      action: 'UPDATE_APPROVED',
      entityType: 'pending_update',
      entityId: id,
      performedBy: adminUser,
      ipAddress,
      details: {
        isNumber: pending.is_number,
        updateType: pending.update_type,
        standardId: affectedStandardId,
        adminNotes
      }
    }, client);

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }

  // 2. Refresh Vector Embedding for Affected Standard
  if (affectedStandardId) {
    try {
      await generateAndStoreStandardEmbedding(affectedStandardId);
      embeddingRefreshed = true;
    } catch (embErr) {
      console.warn(`[UpdateApprovalService]: Embedding refresh fallback (${embErr.message}) for standard #${affectedStandardId}.`);
    }
  }

  return {
    success: true,
    pendingUpdateId: id,
    status: 'APPROVED',
    isNumber: pending.is_number,
    standardId: affectedStandardId,
    embeddingRefreshed,
    approvedAt: new Date()
  };
}

/**
 * Rejects a pending standard update with recorded rationale.
 *
 * @param {number} id Pending update ID
 * @param {Object} options
 * @param {string} [options.adminUser='System Administrator']
 * @param {string} options.reason Rejection reason
 * @param {string} [options.ipAddress]
 * @returns {Promise<Object>}
 */
async function rejectUpdate(id, options = {}) {
  const adminUser = options.adminUser || 'System Administrator';
  const reason = options.reason || 'Update rejected after administrative review';
  const ipAddress = options.ipAddress || '127.0.0.1';

  const pending = await getPendingUpdateById(id);
  if (!pending) {
    throw new Error(`Pending update #${id} not found.`);
  }

  if (pending.review_status !== 'PENDING_APPROVAL') {
    throw new Error(`Pending update #${id} has already been reviewed (Status: ${pending.review_status}).`);
  }

  const now = new Date();

  await query(`
    UPDATE standards_pending_updates
    SET
      review_status = 'REJECTED',
      reviewed_by = $1,
      reviewed_at = $2,
      admin_notes = $3
    WHERE id = $4;
  `, [adminUser, now, reason, id]);

  await query(`
    UPDATE standards_update_notifications
    SET
      is_read = true,
      read_at = $1
    WHERE pending_update_id = $2;
  `, [now, id]);

  await recordAuditLog({
    action: 'UPDATE_REJECTED',
    entityType: 'pending_update',
    entityId: id,
    performedBy: adminUser,
    ipAddress,
    details: {
      isNumber: pending.is_number,
      updateType: pending.update_type,
      rejectionReason: reason
    }
  });

  return {
    success: true,
    pendingUpdateId: id,
    status: 'REJECTED',
    isNumber: pending.is_number,
    rejectedAt: now
  };
}

module.exports = {
  getPendingUpdates,
  getPendingUpdateById,
  approveUpdate,
  rejectUpdate
};
