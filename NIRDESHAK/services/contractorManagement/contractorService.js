// =========================================================
// NIRDESHAK Module 2 - Contractor Management Service
// Handles contractor profiles, document uploads, and credential ingestion
// =========================================================

const crypto = require('crypto');
const { query } = require('../../database');
const { extractContractorDocumentData } = require('./contractorDocExtractor');
const { recordPostTenderAuditLog } = require('../auditService');

function computeHash(content) {
  if (!content) return '';
  return crypto.createHash('sha256').update(content).digest('hex');
}

/**
 * Creates a contractor profile associated with a tender workspace.
 */
async function createContractor(tenderId, data, options = {}) {
  const {
    companyName,
    companyRegistrationNo = null,
    registrationDate = null,
    registeredAddress = null,
    panNumber = null,
    gstin = null,
    contactPerson = null,
    contactEmail = null,
    contactPhone = null,
    notes = null,
    performedBy = 'Evaluation Officer'
  } = data;

  const res = await query(`
    INSERT INTO post_tender_contractors (
      tender_id,
      company_name,
      company_registration_no,
      registration_date,
      registered_address,
      pan_number,
      gstin,
      contact_person,
      contact_email,
      contact_phone,
      notes
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
    RETURNING *;
  `, [
    tenderId,
    companyName,
    companyRegistrationNo,
    registrationDate,
    registeredAddress,
    panNumber,
    gstin,
    contactPerson,
    contactEmail,
    contactPhone,
    notes
  ]);

  const contractor = res.rows[0];

  await recordPostTenderAuditLog({
    tenderId,
    contractorId: contractor.id,
    action: 'CONTRACTOR_PROFILE_CREATED',
    entityType: 'contractor',
    entityId: contractor.id,
    performedBy,
    details: { companyName, panNumber, gstin }
  });

  return contractor;
}

/**
 * Uploads a qualification document, processes it, and updates extracted records.
 */
async function processContractorDocument(contractorId, docInfo, rawText, options = {}) {
  const {
    category = 'OTHER_SUPPORTING',
    fileName,
    filePath,
    fileSize,
    mimeType = 'application/pdf',
    performedBy = 'Evaluation Officer'
  } = docInfo;

  const sha256 = docInfo.sha256 || computeHash(rawText || fileName);

  // 1. Record document
  const docRes = await query(`
    INSERT INTO post_tender_contractor_documents (
      contractor_id,
      document_category,
      file_name,
      file_path,
      file_size_bytes,
      sha256_hash,
      mime_type
    ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *;
  `, [contractorId, category, fileName, filePath || 'UPLOADS', fileSize || 0, sha256, mimeType]);

  const doc = docRes.rows[0];

  // 2. Extract credential data
  const extracted = await extractContractorDocumentData(rawText, category, { fileName });

  // 3. Update contractor master record if company details found
  if (extracted.company_name || extracted.pan || extracted.gstin || extracted.registration_no) {
    await query(`
      UPDATE post_tender_contractors
      SET
        company_name = COALESCE(NULLIF(company_name, ''), $1),
        pan_number = COALESCE(pan_number, $2),
        gstin = COALESCE(gstin, $3),
        company_registration_no = COALESCE(company_registration_no, $4),
        registered_address = COALESCE(registered_address, $5),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $6;
    `, [
      extracted.company_name,
      extracted.pan,
      extracted.gstin,
      extracted.registration_no,
      extracted.registered_address,
      contractorId
    ]);
  }

  // 4. Ingest Experience Records
  if (Array.isArray(extracted.experience)) {
    for (const exp of extracted.experience) {
      if (exp.project_name) {
        await query(`
          INSERT INTO post_tender_contractor_experience (
            contractor_id,
            document_id,
            project_name,
            client_name,
            client_type,
            project_value,
            completion_date,
            scope_description,
            completion_certificate_attached,
            certificate_ref
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10);
        `, [
          contractorId,
          doc.id,
          exp.project_name,
          exp.client_name || null,
          exp.client_type || 'CENTRAL_GOVT',
          exp.project_value || null,
          exp.completion_date || null,
          exp.scope_description || null,
          true,
          exp.certificate_ref || fileName
        ]);
      }
    }
  }

  // 5. Ingest Financial Records
  if (Array.isArray(extracted.financials)) {
    for (const fin of extracted.financials) {
      if (fin.financial_year) {
        await query(`
          INSERT INTO post_tender_contractor_financials (
            contractor_id,
            document_id,
            financial_year,
            annual_turnover,
            net_worth,
            solvency_amount,
            is_audited,
            auditor_udstr
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          ON CONFLICT (contractor_id, financial_year) DO UPDATE
          SET
            annual_turnover = COALESCE(EXCLUDED.annual_turnover, post_tender_contractor_financials.annual_turnover),
            net_worth = COALESCE(EXCLUDED.net_worth, post_tender_contractor_financials.net_worth),
            solvency_amount = COALESCE(EXCLUDED.solvency_amount, post_tender_contractor_financials.solvency_amount),
            auditor_udstr = COALESCE(EXCLUDED.auditor_udstr, post_tender_contractor_financials.auditor_udstr);
        `, [
          contractorId,
          doc.id,
          fin.financial_year,
          fin.annual_turnover || null,
          fin.net_worth || null,
          fin.solvency_amount || null,
          fin.is_audited !== false,
          fin.auditor_udstr || null
        ]);
      }
    }
  }

  // 6. Ingest Personnel and Equipment
  if (Array.isArray(extracted.personnel)) {
    for (const p of extracted.personnel) {
      await query(`
        INSERT INTO post_tender_contractor_personnel_equipment (
          contractor_id, item_type, item_name, qualification_or_capacity, years_experience_or_vintage, document_ref
        ) VALUES ($1, 'TECHNICAL_PERSONNEL', $2, $3, $4, $5);
      `, [contractorId, p.item_name, p.qualification || null, p.experience || null, fileName]);
    }
  }

  if (Array.isArray(extracted.equipment)) {
    for (const eq of extracted.equipment) {
      await query(`
        INSERT INTO post_tender_contractor_personnel_equipment (
          contractor_id, item_type, item_name, qualification_or_capacity, years_experience_or_vintage, document_ref
        ) VALUES ($1, 'EQUIPMENT_MACHINERY', $2, $3, $4, $5);
      `, [contractorId, eq.item_name, eq.capacity || null, eq.vintage || null, fileName]);
    }
  }

  // 7. Store extracted metadata on document row
  await query(`
    UPDATE post_tender_contractor_documents
    SET
      extracted_metadata = $1::jsonb,
      extraction_status = 'EXTRACTED'
    WHERE id = $2;
  `, [JSON.stringify(extracted), doc.id]);

  const contractorRow = await query('SELECT tender_id FROM post_tender_contractors WHERE id = $1', [contractorId]);
  const tenderId = contractorRow.rows[0]?.tender_id;

  await recordPostTenderAuditLog({
    tenderId,
    contractorId,
    action: 'CONTRACTOR_DOCUMENT_INGESTED',
    entityType: 'contractor_document',
    entityId: doc.id,
    performedBy,
    details: {
      fileName,
      category,
      experienceCount: (extracted.experience || []).length,
      financialsCount: (extracted.financials || []).length
    }
  });

  return {
    document: doc,
    extractedData: extracted
  };
}

/**
 * Retrieves full contractor profile including documents, experience, financials, personnel, and evaluation findings.
 */
async function getContractorById(contractorId) {
  const cRes = await query('SELECT * FROM post_tender_contractors WHERE id = $1', [contractorId]);
  if (cRes.rows.length === 0) return null;
  const contractor = cRes.rows[0];

  const docsRes = await query('SELECT * FROM post_tender_contractor_documents WHERE contractor_id = $1 ORDER BY id ASC', [contractorId]);
  const expRes = await query('SELECT * FROM post_tender_contractor_experience WHERE contractor_id = $1 ORDER BY project_value DESC NULLS LAST', [contractorId]);
  const finRes = await query('SELECT * FROM post_tender_contractor_financials WHERE contractor_id = $1 ORDER BY financial_year DESC', [contractorId]);
  const peRes = await query('SELECT * FROM post_tender_contractor_personnel_equipment WHERE contractor_id = $1 ORDER BY id ASC', [contractorId]);
  const evalRes = await query(`
    SELECT er.*, c.criterion_code, c.criterion_category, c.title as criterion_title, c.is_mandatory, c.minimum_threshold, c.threshold_unit, c.required_evidence, c.clause_reference
    FROM post_tender_evaluation_results er
    JOIN post_tender_criteria c ON er.criterion_id = c.id
    WHERE er.contractor_id = $1
    ORDER BY c.is_mandatory DESC, c.id ASC;
  `, [contractorId]);
  const risksRes = await query('SELECT * FROM post_tender_discrepancies_risks WHERE contractor_id = $1 ORDER BY severity DESC, id ASC', [contractorId]);

  return {
    ...contractor,
    documents: docsRes.rows,
    experience: expRes.rows,
    financials: finRes.rows,
    personnelAndEquipment: peRes.rows,
    evaluations: evalRes.rows,
    discrepanciesAndRisks: risksRes.rows
  };
}

/**
 * Lists all contractors registered for a tender with summary stats.
 */
async function listContractors(tenderId) {
  const res = await query(`
    SELECT
      c.*,
      COUNT(DISTINCT d.id) as document_count,
      COUNT(DISTINCT e.id) as experience_count,
      COUNT(DISTINCT f.id) as financials_count,
      COUNT(DISTINCT r.id) as risk_count,
      COUNT(DISTINCT CASE WHEN er.compliance_status = 'COMPLIANT' THEN er.id END) as compliant_criteria_count,
      COUNT(DISTINCT CASE WHEN er.compliance_status = 'NON_COMPLIANT' THEN er.id END) as non_compliant_criteria_count,
      COUNT(DISTINCT CASE WHEN er.compliance_status IN ('MISSING_INFORMATION', 'DOCUMENT_NOT_PROVIDED', 'REQUIRES_MANUAL_VERIFICATION') THEN er.id END) as pending_criteria_count
    FROM post_tender_contractors c
    LEFT JOIN post_tender_contractor_documents d ON c.id = d.contractor_id
    LEFT JOIN post_tender_contractor_experience e ON c.id = e.contractor_id
    LEFT JOIN post_tender_contractor_financials f ON c.id = f.contractor_id
    LEFT JOIN post_tender_discrepancies_risks r ON c.id = r.contractor_id
    LEFT JOIN post_tender_evaluation_results er ON c.id = er.contractor_id
    WHERE c.tender_id = $1
    GROUP BY c.id
    ORDER BY c.company_name ASC;
  `, [tenderId]);

  return res.rows;
}

/**
 * Updates contractor profile fields.
 */
async function updateContractorProfile(contractorId, updateData, performedBy = 'Evaluation Officer') {
  const {
    companyName,
    companyRegistrationNo,
    registrationDate,
    registeredAddress,
    panNumber,
    gstin,
    contactPerson,
    contactEmail,
    contactPhone,
    notes
  } = updateData;

  const res = await query(`
    UPDATE post_tender_contractors
    SET
      company_name = COALESCE($1, company_name),
      company_registration_no = COALESCE($2, company_registration_no),
      registration_date = COALESCE($3, registration_date),
      registered_address = COALESCE($4, registered_address),
      pan_number = COALESCE($5, pan_number),
      gstin = COALESCE($6, gstin),
      contact_person = COALESCE($7, contact_person),
      contact_email = COALESCE($8, contact_email),
      contact_phone = COALESCE($9, contact_phone),
      notes = COALESCE($10, notes),
      updated_at = CURRENT_TIMESTAMP
    WHERE id = $11
    RETURNING *;
  `, [
    companyName,
    companyRegistrationNo,
    registrationDate,
    registeredAddress,
    panNumber,
    gstin,
    contactPerson,
    contactEmail,
    contactPhone,
    notes,
    contractorId
  ]);

  const contractor = res.rows[0];

  await recordPostTenderAuditLog({
    tenderId: contractor.tender_id,
    contractorId,
    action: 'CONTRACTOR_PROFILE_UPDATED',
    entityType: 'contractor',
    entityId: contractorId,
    performedBy,
    details: { updatedFields: Object.keys(updateData) }
  });

  return contractor;
}

module.exports = {
  createContractor,
  processContractorDocument,
  getContractorById,
  listContractors,
  updateContractorProfile
};
