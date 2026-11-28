// =========================================================
// NIRDESHAK Module 2 - Contractor Comparison Service
// Function 4 & 5: Multi-contractor side-by-side comparative assessment
// =========================================================

const { query } = require('../../database');

/**
 * Builds a comparative evaluation matrix across all contractors for a tender.
 * Strictly non-price: evaluates eligibility, qualification, capacity, and risk flags.
 *
 * @param {number} tenderId
 * @returns {Promise<Object>} Comparative assessment data
 */
async function getComparativeAssessment(tenderId) {
  // 1. Fetch Tender Details
  const tenderRes = await query('SELECT * FROM post_tender_tenders WHERE id = $1', [tenderId]);
  if (tenderRes.rows.length === 0) throw new Error(`Tender #${tenderId} not found.`);
  const tender = tenderRes.rows[0];

  // 2. Fetch Approved Criteria
  const criteriaRes = await query(`
    SELECT * FROM post_tender_criteria
    WHERE tender_id = $1
    ORDER BY is_mandatory DESC, criterion_category ASC, id ASC;
  `, [tenderId]);
  const criteria = criteriaRes.rows;

  // 3. Fetch All Contractors
  const contractorsRes = await query(`
    SELECT * FROM post_tender_contractors
    WHERE tender_id = $1
    ORDER BY company_name ASC;
  `, [tenderId]);
  const contractors = contractorsRes.rows;

  // 4. Fetch All Evaluation Results for this tender
  const evalRes = await query(`
    SELECT er.*, c.criterion_code, c.criterion_category, c.title as criterion_title, c.is_mandatory
    FROM post_tender_evaluation_results er
    JOIN post_tender_criteria c ON er.criterion_id = c.id
    WHERE er.tender_id = $1;
  `, [tenderId]);
  const allEvals = evalRes.rows;

  // 5. Fetch All Open Risks
  const risksRes = await query(`
    SELECT * FROM post_tender_discrepancies_risks
    WHERE tender_id = $1
    ORDER BY severity DESC, id ASC;
  `, [tenderId]);
  const allRisks = risksRes.rows;

  // Map evaluations by contractor_id -> criterion_id
  const evalMap = new Map();
  for (const ev of allEvals) {
    const key = `${ev.contractor_id}_${ev.criterion_id}`;
    evalMap.set(key, ev);
  }

  // Build contractor summaries
  const contractorSummaries = contractors.map(c => {
    const cEvals = allEvals.filter(e => e.contractor_id === c.id);
    const cRisks = allRisks.filter(r => r.contractor_id === c.id);

    const compliantCount = cEvals.filter(e => e.compliance_status === 'COMPLIANT').length;
    const nonCompliantCount = cEvals.filter(e => e.compliance_status === 'NON_COMPLIANT').length;
    const missingDocsCount = cEvals.filter(e => e.compliance_status === 'DOCUMENT_NOT_PROVIDED').length;
    const pendingCount = cEvals.filter(e => e.compliance_status === 'MISSING_INFORMATION' || e.compliance_status === 'REQUIRES_MANUAL_VERIFICATION').length;

    return {
      id: c.id,
      company_name: c.company_name,
      registration_no: c.company_registration_no,
      pan: c.pan_number,
      gstin: c.gstin,
      overall_eligibility_status: c.overall_eligibility_status,
      technical_compliance_status: c.technical_compliance_status,
      financial_eligibility_status: c.financial_eligibility_status,
      experience_eligibility_status: c.experience_eligibility_status,
      overall_risk_level: c.overall_risk_level,
      total_criteria: criteria.length,
      compliant_count: compliantCount,
      non_compliant_count: nonCompliantCount,
      missing_docs_count: missingDocsCount,
      pending_count: pendingCount,
      risk_count: cRisks.length,
      risks: cRisks
    };
  });

  // Build criterion-wise comparative matrix
  const requirementMatrix = criteria.map(crit => {
    const contractorFindings = contractors.map(c => {
      const ev = evalMap.get(`${c.id}_${crit.id}`);
      return {
        contractor_id: c.id,
        company_name: c.company_name,
        compliance_status: ev ? ev.compliance_status : 'NOT_EVALUATED',
        value_extracted: ev ? ev.contractor_value_extracted : 'No evaluation record',
        explanation: ev ? ev.compliance_explanation : 'Evaluation not performed',
        evidence_text: ev ? ev.evidence_text : null,
        risk_level: ev ? ev.risk_level : 'LOW_RISK'
      };
    });

    return {
      criterion_id: crit.id,
      criterion_code: crit.criterion_code,
      criterion_category: crit.criterion_category,
      title: crit.title,
      description: crit.description,
      is_mandatory: crit.is_mandatory,
      minimum_threshold: crit.minimum_threshold,
      threshold_unit: crit.threshold_unit,
      clause_reference: crit.clause_reference,
      findings: contractorFindings
    };
  });

  // Consolidated counts
  const eligibleCount = contractorSummaries.filter(c => c.overall_eligibility_status === 'ELIGIBLE').length;
  const notEligibleCount = contractorSummaries.filter(c => c.overall_eligibility_status === 'NOT_ELIGIBLE').length;
  const pendingCount = contractorSummaries.filter(c => c.overall_eligibility_status === 'PENDING_VERIFICATION').length;

  return {
    tender: {
      id: tender.id,
      tender_ref_no: tender.tender_ref_no,
      tender_title: tender.tender_title,
      issuing_authority: tender.issuing_authority,
      estimated_value: tender.estimated_value,
      criteria_approved: tender.criteria_approved
    },
    metrics: {
      total_contractors: contractors.length,
      eligible_count: eligibleCount,
      not_eligible_count: notEligibleCount,
      pending_verification_count: pendingCount,
      total_criteria: criteria.length
    },
    contractors: contractorSummaries,
    requirementMatrix
  };
}

module.exports = {
  getComparativeAssessment
};
