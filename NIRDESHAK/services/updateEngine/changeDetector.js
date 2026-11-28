// =========================================================
// Nirdeshak - Standards Change Detector
// Module: services/updateEngine/changeDetector.js
//
// Responsibilities:
// - Evaluates incoming standard metadata against active database
// - Accurately categorizes changes (New, Revision, Amendment, Withdrawn, Reaffirmation, QCO)
// - Prevents duplicate pending updates
// - Stores verifiable change candidates for administrator review
// =========================================================

const { query } = require('../../database');

/**
 * Normalizes standard base number (e.g. "IS 1948:2024" -> "IS 1948", "IS/IEC 61439-6:2012" -> "IS/IEC 61439-6").
 * @param {string} isNumber
 * @returns {string} Base number without year suffix
 */
function extractBaseStandardNumber(isNumber) {
  if (!isNumber) return '';
  return String(isNumber).split(':')[0].trim();
}

/**
 * Extracts publication year from IS number or string.
 * @param {string} isNumber
 * @returns {number|null}
 */
function extractYear(isNumber) {
  if (!isNumber) return null;
  const match = String(isNumber).match(/:(\d{4})/);
  return match ? parseInt(match[1], 10) : null;
}

/**
 * Analyzes an incoming standard record against the active standards database.
 *
 * @param {Object} candidate Incoming candidate standard record
 * @param {number} [monitoringRunId] Optional monitoring run foreign key
 * @returns {Promise<Object|null>} Detected change result or null if already current
 */
async function detectStandardChange(candidate, monitoringRunId = null) {
  const isNumber = candidate.is_number ? candidate.is_number.trim() : '';
  if (!isNumber) return null;

  const baseNumber = extractBaseStandardNumber(isNumber);
  const detectedYear = candidate.publication_year || extractYear(isNumber);

  // 1. Look up existing standard in active database
  const existingRes = await query(`
    SELECT * FROM standards
    WHERE is_number = $1
       OR is_number LIKE $2 || ':%'
       OR is_number = $2
    ORDER BY publication_year DESC NULLS LAST
    LIMIT 1;
  `, [isNumber, baseNumber]);

  const existing = existingRes.rows[0] || null;

  let updateType = null;
  let supersedes = null;
  let supersededBy = candidate.superseded_by || null;

  if (!existing) {
    // Brand new standard not currently indexed
    updateType = 'NEW_STANDARD';
  } else {
    const existingYear = existing.publication_year || extractYear(existing.is_number);

    if (candidate.status === 'withdrawn' && existing.status !== 'withdrawn') {
      updateType = 'WITHDRAWN';
    } else if (candidate.superseded_by && existing.status !== 'superseded') {
      updateType = 'SUPERSEDED';
      supersededBy = candidate.superseded_by;
    } else if (detectedYear && existingYear && detectedYear > existingYear) {
      updateType = 'REVISED_EDITION';
      supersedes = existing.is_number;
    } else if (candidate.amendment_number && (!existing.amendments || !hasAmendment(existing.amendments, candidate.amendment_number))) {
      updateType = 'AMENDMENT';
    } else if (candidate.reaffirmation_year && (!existing.reaffirmation_year || candidate.reaffirmation_year > existing.reaffirmation_year)) {
      updateType = 'REAFFIRMATION';
    } else if (candidate.is_mandatory_qco && !existing.is_mandatory) {
      updateType = 'QCO_MANDATE';
    }
  }

  if (!updateType) {
    // No actionable change detected; existing database is already up to date
    return null;
  }

  // 2. Duplicate Check: Ensure pending update does not already exist
  const dupCheck = await query(`
    SELECT id, review_status FROM standards_pending_updates
    WHERE is_number = $1
      AND update_type = $2
      AND (detected_publication_year = $3 OR detected_publication_year IS NULL)
      AND review_status = 'PENDING_APPROVAL';
  `, [isNumber, updateType, detectedYear]);

  if (dupCheck.rows.length > 0) {
    return {
      isDuplicate: true,
      pendingUpdateId: dupCheck.rows[0].id,
      updateType,
      isNumber
    };
  }

  // 3. Register pending update
  const insertRes = await query(`
    INSERT INTO standards_pending_updates (
      update_type,
      is_number,
      standard_id,
      detected_title,
      detected_edition,
      detected_publication_year,
      detected_reaffirmation_year,
      detected_status,
      superseded_by_is_number,
      supersedes_is_number,
      amendment_number,
      source_url,
      document_hash,
      document_path,
      monitoring_run_id,
      review_status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, 'PENDING_APPROVAL')
    RETURNING *;
  `, [
    updateType,
    isNumber,
    existing ? existing.id : null,
    candidate.title || (existing ? existing.title : 'Indian Standard Specification'),
    candidate.edition || (updateType === 'REVISED_EDITION' ? 'Revised Edition' : (existing ? existing.version : 'Original Edition')),
    detectedYear,
    candidate.reaffirmation_year || null,
    candidate.status || 'active',
    supersededBy,
    supersedes,
    candidate.amendment_number || null,
    candidate.source_url || null,
    candidate.document_hash || null,
    candidate.document_path || null,
    monitoringRunId
  ]);

  const pendingUpdate = insertRes.rows[0];

  // 4. Create admin notification
  await query(`
    INSERT INTO standards_update_notifications (
      pending_update_id,
      notification_type,
      title,
      message,
      severity
    ) VALUES ($1, $2, $3, $4, $5);
  `, [
    pendingUpdate.id,
    'APPROVAL_REQUIRED',
    `New Standards Update Detected: ${isNumber} (${formatUpdateType(updateType)})`,
    `A ${formatUpdateType(updateType)} has been detected for ${isNumber}: "${pendingUpdate.detected_title}". Administrative verification and impact review required.`,
    updateType === 'WITHDRAWN' || updateType === 'SUPERSEDED' ? 'WARNING' : 'INFO'
  ]);

  return {
    isDuplicate: false,
    pendingUpdateId: pendingUpdate.id,
    updateType,
    isNumber,
    standardId: existing ? existing.id : null,
    supersedes,
    supersededBy,
    pendingUpdate
  };
}

function hasAmendment(amendments, amendmentNum) {
  if (!Array.isArray(amendments)) return false;
  return amendments.some(a => {
    if (typeof a === 'number') return a === amendmentNum;
    if (typeof a === 'string') return a.includes(String(amendmentNum));
    if (a && a.number) return a.number === amendmentNum;
    return false;
  });
}

function formatUpdateType(t) {
  switch (t) {
    case 'REVISED_EDITION': return 'Revised Edition';
    case 'AMENDMENT': return 'Official Amendment';
    case 'WITHDRAWN': return 'Standard Withdrawn';
    case 'SUPERSEDED': return 'Standard Superseded';
    case 'REAFFIRMATION': return 'Standard Reaffirmed';
    case 'QCO_MANDATE': return 'Mandatory QCO Order';
    case 'NEW_STANDARD': return 'Newly Published Standard';
    default: return String(t);
  }
}

module.exports = {
  detectStandardChange,
  extractBaseStandardNumber,
  extractYear,
  formatUpdateType
};
