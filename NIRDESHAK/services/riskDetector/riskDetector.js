// =========================================================
// NIRDESHAK Module 2 - Discrepancy & Risk Detector
// Function 4: Risk and discrepancy identification
// =========================================================

const { query } = require('../../database');

/**
 * Scans contractor submission and evaluation findings to detect discrepancies, non-compliance, and risks.
 *
 * @param {number} tenderId
 * @param {number} contractorId
 * @param {Object} contractorFullProfile Output of getContractorById
 * @param {Array<Object>} evaluationResults
 * @returns {Promise<Array<Object>>} Identified risks and discrepancies
 */
async function detectContractorRisks(tenderId, contractorId, contractorFullProfile, evaluationResults = []) {
  const risks = [];
  const {
    company_name,
    pan_number,
    gstin,
    company_registration_no,
    documents = [],
    experience = [],
    financials = []
  } = contractorFullProfile;

  // 1. Missing Mandatory Documents Check
  const nonCompliantEvals = evaluationResults.filter(e =>
    e.is_mandatory && (e.compliance_status === 'DOCUMENT_NOT_PROVIDED' || e.compliance_status === 'MISSING_INFORMATION')
  );

  for (const nce of nonCompliantEvals) {
    risks.push({
      criterion_id: nce.criterion_id,
      risk_type: 'MISSING_DOCUMENT',
      severity: 'CRITICAL_REVIEW_REQUIRED',
      title: `Missing Mandatory Evidence: ${nce.criterion_title || 'Tender Requirement'}`,
      description: `Contractor failed to provide documentary proof for mandatory tender criterion: ${nce.criterion_title}.`,
      impact_on_eligibility: 'Ineligible unless mandatory document is produced and verified by the Evaluation Committee.',
      recommended_action: 'Issue formal clarification notice or mark bid technically non-responsive.'
    });
  }

  // 2. Financial Shortfall Check
  const finEval = evaluationResults.find(e => e.criterion_code && e.criterion_code.includes('FIN-01'));
  if (finEval && finEval.compliance_status === 'NON_COMPLIANT') {
    risks.push({
      criterion_id: finEval.criterion_id,
      risk_type: 'FINANCIAL_SHORTFALL',
      severity: 'CRITICAL_REVIEW_REQUIRED',
      title: 'Financial Turnover Below Prescribed Threshold',
      description: `Contractor's average annual turnover (${finEval.contractor_value_extracted}) does not satisfy tender minimum threshold (${finEval.tender_requirement_value}).`,
      impact_on_eligibility: 'Causes direct financial disqualification under standard procurement rules.',
      recommended_action: 'Verify CA audit certificates or confirm financial disqualification.'
    });
  }

  // 3. Experience Deficit Check
  const expEval = evaluationResults.find(e => e.criterion_code && e.criterion_code.includes('EXP-01'));
  if (expEval && (expEval.compliance_status === 'NON_COMPLIANT' || expEval.compliance_status === 'DOCUMENT_NOT_PROVIDED')) {
    risks.push({
      criterion_id: expEval.criterion_id,
      risk_type: 'EXPERIENCE_DEFICIT',
      severity: 'CRITICAL_REVIEW_REQUIRED',
      title: 'Insufficient Prior Similar Work Experience',
      description: 'Contractor has not submitted qualifying client completion certificates for similar works meeting the minimum value threshold.',
      impact_on_eligibility: 'Contractor does not demonstrate required technical capability to execute the contract.',
      recommended_action: 'Verify whether contractor submitted credentials under an unindexed attachment.'
    });
  }

  // 4. PAN vs. GSTIN Consistency Check
  if (pan_number && gstin) {
    const panInGst = gstin.slice(2, 12);
    if (pan_number.toUpperCase() !== panInGst.toUpperCase()) {
      risks.push({
        criterion_id: null,
        risk_type: 'CONFLICTING_DATA',
        severity: 'HIGH_RISK',
        title: 'Mismatched PAN and GSTIN Credentials',
        description: `Contractor PAN (${pan_number}) does not match the PAN embedded within the submitted GSTIN (${gstin}, embedded PAN: ${panInGst}).`,
        impact_on_eligibility: 'High risk of entity misrepresentation or submission under wrong legal entity.',
        recommended_action: 'Request immediate clarification and verify GST registration certificate on official GST portal.'
      });
    }
  }

  // 5. Expired Certificates Check
  const today = new Date();
  for (const doc of documents) {
    if (doc.expiry_date) {
      const expDate = new Date(doc.expiry_date);
      if (expDate < today) {
        risks.push({
          criterion_id: null,
          risk_type: 'EXPIRED_CERTIFICATE',
          severity: 'MEDIUM_RISK',
          title: `Expired Document Certificate: ${doc.file_name}`,
          description: `Document ${doc.file_name} has an recorded expiry date of ${doc.expiry_date}, which has elapsed.`,
          impact_on_eligibility: 'May invalidate technical qualification unless renewal certificate is presented.',
          recommended_action: 'Demand renewed certificate or confirmation of renewal application.'
        });
      }
    }
  }

  // 6. Persist identified risks in post_tender_discrepancies_risks
  // Clear previous open risks for this contractor to ensure freshness
  await query('DELETE FROM post_tender_discrepancies_risks WHERE tender_id = $1 AND contractor_id = $2', [tenderId, contractorId]);

  const insertedRisks = [];
  for (const r of risks) {
    const res = await query(`
      INSERT INTO post_tender_discrepancies_risks (
        tender_id,
        contractor_id,
        criterion_id,
        risk_type,
        severity,
        title,
        description,
        impact_on_eligibility,
        recommended_action,
        status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'OPEN')
      RETURNING *;
    `, [
      tenderId,
      contractorId,
      r.criterion_id,
      r.risk_type,
      r.severity,
      r.title,
      r.description,
      r.impact_on_eligibility,
      r.recommended_action
    ]);
    insertedRisks.push(res.rows[0]);
  }

  // Determine overall contractor risk level
  let overallRisk = 'LOW_RISK';
  if (risks.some(r => r.severity === 'CRITICAL_REVIEW_REQUIRED')) {
    overallRisk = 'CRITICAL_REVIEW_REQUIRED';
  } else if (risks.some(r => r.severity === 'HIGH_RISK')) {
    overallRisk = 'HIGH_RISK';
  } else if (risks.some(r => r.severity === 'MEDIUM_RISK')) {
    overallRisk = 'MEDIUM_RISK';
  }

  await query(`
    UPDATE post_tender_contractors
    SET overall_risk_level = $1
    WHERE id = $2;
  `, [overallRisk, contractorId]);

  return insertedRisks;
}

module.exports = {
  detectContractorRisks
};
