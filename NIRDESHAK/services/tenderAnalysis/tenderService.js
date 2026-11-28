// =========================================================
// NIRDESHAK Module 2 - Tender Workspace Service
// Manages published tenders, tender documents, and criteria checklists
// =========================================================

const { query } = require('../../database');
const { extractTenderRequirements, computeHash } = require('./tenderExtractor');
const { recordPostTenderAuditLog } = require('../auditService');

/**
 * Creates a new published tender workspace.
 */
async function createTenderWorkspace(tenderData, options = {}) {
  const {
    tenderRefNo,
    tenderTitle,
    issuingAuthority = 'Public Procurement Authority',
    issuingDepartment = 'Works & Projects Wing',
    projectDescription = '',
    scopeOfWork = '',
    estimatedValue = null,
    location = '',
    submissionDeadline = null,
    performedBy = 'Evaluation Officer'
  } = tenderData;

  const res = await query(`
    INSERT INTO post_tender_tenders (
      tender_ref_no,
      tender_title,
      issuing_authority,
      issuing_department,
      project_description,
      scope_of_work,
      estimated_value,
      location,
      submission_deadline
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *;
  `, [
    tenderRefNo,
    tenderTitle,
    issuingAuthority,
    issuingDepartment,
    projectDescription,
    scopeOfWork,
    estimatedValue,
    location,
    submissionDeadline
  ]);

  const tender = res.rows[0];

  await recordPostTenderAuditLog({
    tenderId: tender.id,
    action: 'TENDER_WORKSPACE_CREATED',
    entityType: 'tender',
    entityId: tender.id,
    performedBy,
    details: { tenderRefNo, tenderTitle, estimatedValue }
  });

  return tender;
}

/**
 * Uploads, hashes, extracts, and populates tender requirements from document text.
 */
async function processTenderDocument(tenderId, docInfo, rawText, options = {}) {
  const { fileName, filePath, fileSize, mimeType = 'application/pdf', performedBy = 'Evaluation Officer' } = docInfo;
  const sha256 = docInfo.sha256 || computeHash(rawText || fileName);

  // 1. Record document
  const docRes = await query(`
    INSERT INTO post_tender_documents (
      tender_id,
      file_name,
      file_path,
      file_size_bytes,
      sha256_hash,
      mime_type,
      extracted_text
    ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *;
  `, [tenderId, fileName, filePath || 'UPLOADS', fileSize || 0, sha256, mimeType, rawText]);

  const doc = docRes.rows[0];

  // 2. Extract structured requirements and criteria
  const extracted = await extractTenderRequirements(rawText, { fileName });

  // 3. Update tender master record with extracted metadata
  await query(`
    UPDATE post_tender_tenders
    SET
      tender_title = COALESCE(NULLIF(tender_title, ''), $1),
      issuing_authority = COALESCE(NULLIF(issuing_authority, ''), $2),
      issuing_department = COALESCE(NULLIF(issuing_department, ''), $3),
      project_description = COALESCE(NULLIF(project_description, ''), $4),
      scope_of_work = COALESCE(NULLIF(scope_of_work, ''), $5),
      estimated_value = COALESCE(estimated_value, $6),
      raw_extracted_data = $7::jsonb,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = $8;
  `, [
    extracted.tender_title,
    extracted.issuing_authority,
    extracted.issuing_department,
    extracted.project_description,
    extracted.scope_of_work,
    extracted.estimated_value,
    JSON.stringify(extracted),
    tenderId
  ]);

  // 4. Save extracted criteria into post_tender_criteria
  for (const crit of extracted.criteria) {
    await query(`
      INSERT INTO post_tender_criteria (
        tender_id,
        criterion_code,
        criterion_category,
        title,
        description,
        is_mandatory,
        minimum_threshold,
        threshold_unit,
        required_evidence,
        clause_reference,
        page_reference,
        extracted_text,
        verification_status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'APPROVED');
    `, [
      tenderId,
      crit.criterion_code,
      crit.criterion_category,
      crit.title,
      crit.description,
      crit.is_mandatory,
      crit.minimum_threshold,
      crit.threshold_unit,
      crit.required_evidence,
      crit.clause_reference,
      crit.page_reference,
      crit.extracted_text
    ]);
  }

  await recordPostTenderAuditLog({
    tenderId,
    action: 'TENDER_DOCUMENT_EXTRACTED',
    entityType: 'tender_document',
    entityId: doc.id,
    performedBy,
    details: {
      fileName,
      criteriaCount: extracted.criteria.length,
      estimatedValue: extracted.estimated_value
    }
  });

  return {
    document: doc,
    extractedRequirements: extracted
  };
}

/**
 * Retrieves a tender workspace with documents, criteria, and contractor counts.
 */
async function getTenderById(tenderId) {
  const tenderRes = await query('SELECT * FROM post_tender_tenders WHERE id = $1', [tenderId]);
  if (tenderRes.rows.length === 0) return null;
  const tender = tenderRes.rows[0];

  const docsRes = await query('SELECT * FROM post_tender_documents WHERE tender_id = $1 ORDER BY id ASC', [tenderId]);
  const criteriaRes = await query('SELECT * FROM post_tender_criteria WHERE tender_id = $1 ORDER BY id ASC', [tenderId]);
  const contractorsRes = await query(`
    SELECT id, company_name, company_registration_no, pan_number, gstin, overall_eligibility_status, overall_risk_level, created_at
    FROM post_tender_contractors
    WHERE tender_id = $1
    ORDER BY id ASC;
  `, [tenderId]);

  return {
    ...tender,
    documents: docsRes.rows,
    criteria: criteriaRes.rows,
    contractors: contractorsRes.rows
  };
}

/**
 * Lists tenders with optional pagination.
 */
async function listTenders(filters = {}) {
  const limit = Math.min(parseInt(filters.limit, 10) || 50, 100);
  const offset = Math.max(parseInt(filters.offset, 10) || 0, 0);

  let sql = `
    SELECT
      t.*,
      COUNT(DISTINCT c.id) as contractor_count,
      COUNT(DISTINCT cr.id) as criteria_count,
      COUNT(DISTINCT d.id) as document_count
    FROM post_tender_tenders t
    LEFT JOIN post_tender_contractors c ON t.id = c.tender_id
    LEFT JOIN post_tender_criteria cr ON t.id = cr.tender_id
    LEFT JOIN post_tender_documents d ON t.id = d.tender_id
    GROUP BY t.id
    ORDER BY t.created_at DESC
    LIMIT $1 OFFSET $2;
  `;

  const res = await query(sql, [limit, offset]);
  return res.rows;
}

/**
 * Updates criteria checklist (allows admin modification/addition of criteria).
 */
async function updateTenderCriteria(tenderId, criteriaList, performedBy = 'Evaluation Officer') {
  for (const crit of criteriaList) {
    if (crit.id) {
      // Update existing criterion
      await query(`
        UPDATE post_tender_criteria
        SET
          title = COALESCE($1, title),
          description = COALESCE($2, description),
          is_mandatory = COALESCE($3, is_mandatory),
          minimum_threshold = $4,
          threshold_unit = $5,
          required_evidence = COALESCE($6, required_evidence),
          clause_reference = COALESCE($7, clause_reference),
          verification_status = COALESCE($8, verification_status),
          admin_notes = COALESCE($9, admin_notes)
        WHERE id = $10 AND tender_id = $11;
      `, [
        crit.title,
        crit.description,
        crit.is_mandatory,
        crit.minimum_threshold,
        crit.threshold_unit,
        crit.required_evidence,
        crit.clause_reference,
        crit.verification_status,
        crit.admin_notes,
        crit.id,
        tenderId
      ]);
    } else {
      // Insert new criterion
      await query(`
        INSERT INTO post_tender_criteria (
          tender_id,
          criterion_code,
          criterion_category,
          title,
          description,
          is_mandatory,
          minimum_threshold,
          threshold_unit,
          required_evidence,
          clause_reference,
          page_reference,
          extracted_text,
          verification_status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'APPROVED');
      `, [
        tenderId,
        crit.criterion_code || `CRIT-USER-${Date.now().toString().slice(-4)}`,
        crit.criterion_category || 'TENDER_SPECIFIC_CONDITIONS',
        crit.title,
        crit.description || crit.title,
        crit.is_mandatory !== false,
        crit.minimum_threshold || null,
        crit.threshold_unit || null,
        crit.required_evidence || 'Documentary Evidence',
        crit.clause_reference || 'Added by Evaluation Committee',
        crit.page_reference || null,
        crit.extracted_text || crit.description || crit.title
      ]);
    }
  }

  await recordPostTenderAuditLog({
    tenderId,
    action: 'TENDER_CRITERIA_MODIFIED',
    entityType: 'tender_criteria',
    performedBy,
    details: { count: criteriaList.length }
  });

  const updatedCriteria = await query('SELECT * FROM post_tender_criteria WHERE tender_id = $1 ORDER BY id ASC', [tenderId]);
  return updatedCriteria.rows;
}

/**
 * Approves the tender requirement checklist prior to contractor evaluation.
 */
async function approveTenderCriteria(tenderId, approvedBy = 'Evaluation Committee Chairperson') {
  const now = new Date();
  await query(`
    UPDATE post_tender_tenders
    SET
      criteria_approved = true,
      criteria_approved_by = $1,
      criteria_approved_at = $2,
      updated_at = $2
    WHERE id = $3;
  `, [approvedBy, now, tenderId]);

  await recordPostTenderAuditLog({
    tenderId,
    action: 'TENDER_CRITERIA_APPROVED',
    entityType: 'tender',
    entityId: tenderId,
    performedBy: approvedBy,
    details: { approvedAt: now }
  });

  return { success: true, approvedBy, approvedAt: now };
}

module.exports = {
  createTenderWorkspace,
  processTenderDocument,
  getTenderById,
  listTenders,
  updateTenderCriteria,
  approveTenderCriteria
};
