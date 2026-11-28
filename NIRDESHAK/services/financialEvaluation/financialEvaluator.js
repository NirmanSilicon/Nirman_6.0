// =========================================================
// NIRDESHAK Module 2 - Financial Evaluator
// Deterministic financial capacity analysis (turnover, net worth, solvency)
// =========================================================

/**
 * Evaluates financial capacity records against a financial eligibility criterion.
 *
 * @param {Array<Object>} financialRecords Array of contractor financials from DB
 * @param {Object} criterion The financial eligibility criterion record
 * @returns {Object} Evaluation finding with compliance status, calculated value, and explanation
 */
function evaluateFinancialCapacity(financialRecords = [], criterion) {
  if (!financialRecords || financialRecords.length === 0) {
    return {
      compliance_status: 'DOCUMENT_NOT_PROVIDED',
      deterministic_score: 0,
      contractor_value_extracted: 'No financial records or balance sheets submitted',
      tender_requirement_value: formatCriterionThreshold(criterion),
      evidence_text: 'No audited financial statements, turnover certificates, or solvency certificates found.',
      compliance_explanation: `Non-Compliant: Tender requires ${criterion.title} (${formatCriterionThreshold(criterion)}), but no financial documentation was submitted by the contractor.`,
      discrepancy_flag: true,
      risk_level: 'HIGH_RISK'
    };
  }

  const threshold = criterion.minimum_threshold ? Number(criterion.minimum_threshold) : null;
  const unit = criterion.threshold_unit || 'INR_LAKHS';

  // 1. Turnover Evaluation
  if (criterion.criterion_code.includes('FIN-01') || /turnover/i.test(criterion.title)) {
    // Collect non-null turnover values
    const validTurnovers = financialRecords
      .filter(f => f.annual_turnover !== null && f.annual_turnover !== undefined)
      .map(f => Number(f.annual_turnover));

    if (validTurnovers.length === 0) {
      return {
        compliance_status: 'MISSING_INFORMATION',
        deterministic_score: 0,
        contractor_value_extracted: 'Financial documents submitted but turnover figures not extracted',
        tender_requirement_value: formatCriterionThreshold(criterion),
        evidence_text: 'Financial records present without documented turnover values.',
        compliance_explanation: 'Pending Manual Review: Submitted financial documents could not be parsed automatically for annual turnover. Manual verification of balance sheets required.',
        discrepancy_flag: true,
        risk_level: 'MEDIUM_RISK'
      };
    }

    // Calculate Average Annual Turnover
    const sum = validTurnovers.reduce((a, b) => a + b, 0);
    const avgTurnoverInRupees = sum / validTurnovers.length;
    const avgTurnoverInLakhs = avgTurnoverInRupees / 100000;
    const avgTurnoverInCrores = avgTurnoverInRupees / 10000000;

    let targetInRupees = 0;
    if (threshold !== null) {
      if (unit === 'INR_CRORES') targetInRupees = threshold * 10000000;
      else if (unit === 'INR_LAKHS') targetInRupees = threshold * 100000;
      else targetInRupees = threshold;
    }

    const isCompliant = threshold === null || avgTurnoverInRupees >= targetInRupees;
    const yearsStr = financialRecords.map(f => `${f.financial_year}: Rs. ${(Number(f.annual_turnover || 0) / 100000).toFixed(2)} Lakhs`).join(', ');

    return {
      compliance_status: isCompliant ? 'COMPLIANT' : 'NON_COMPLIANT',
      deterministic_score: isCompliant ? 100 : 0,
      contractor_value_extracted: `Average Annual Turnover: Rs. ${avgTurnoverInLakhs.toFixed(2)} Lakhs (Rs. ${avgTurnoverInCrores.toFixed(2)} Cr)`,
      tender_requirement_value: formatCriterionThreshold(criterion),
      evidence_text: `Audited Turnover across ${validTurnovers.length} FYs: ${yearsStr}. Audited by CA.`,
      compliance_explanation: isCompliant
        ? `Compliant: Contractor's calculated 3-year average annual turnover of Rs. ${avgTurnoverInLakhs.toFixed(2)} Lakhs meets the tender minimum requirement of ${formatCriterionThreshold(criterion)}.`
        : `Non-Compliant: Contractor's average annual turnover of Rs. ${avgTurnoverInLakhs.toFixed(2)} Lakhs falls below the mandatory tender threshold of ${formatCriterionThreshold(criterion)}.`,
      discrepancy_flag: !isCompliant,
      risk_level: isCompliant ? 'LOW_RISK' : 'CRITICAL_REVIEW_REQUIRED'
    };
  }

  // 2. Net Worth / Solvency Evaluation
  if (criterion.criterion_code.includes('FIN-02') || /solvency|net worth/i.test(criterion.title)) {
    const netWorthRecords = financialRecords.filter(f => f.net_worth !== null);
    const solvencyRecords = financialRecords.filter(f => f.solvency_amount !== null);

    const latestNetWorth = netWorthRecords.length > 0 ? Number(netWorthRecords[0].net_worth) : null;
    const latestSolvency = solvencyRecords.length > 0 ? Number(solvencyRecords[0].solvency_amount) : null;

    let targetInRupees = 0;
    if (threshold !== null) {
      if (unit === 'INR_CRORES') targetInRupees = threshold * 10000000;
      else if (unit === 'INR_LAKHS') targetInRupees = threshold * 100000;
      else targetInRupees = threshold;
    }

    const effectiveValue = latestSolvency || latestNetWorth;

    if (effectiveValue === null) {
      return {
        compliance_status: 'DOCUMENT_NOT_PROVIDED',
        deterministic_score: 0,
        contractor_value_extracted: 'Solvency / Net Worth certificate not provided',
        tender_requirement_value: formatCriterionThreshold(criterion),
        evidence_text: 'No Banker Solvency Certificate or CA Net Worth certificate found.',
        compliance_explanation: `Document Not Provided: Tender mandates submission of Bank Solvency / Net Worth Certificate (${formatCriterionThreshold(criterion)}).`,
        discrepancy_flag: true,
        risk_level: 'HIGH_RISK'
      };
    }

    const valueInLakhs = effectiveValue / 100000;
    const isCompliant = threshold === null || effectiveValue >= targetInRupees;

    return {
      compliance_status: isCompliant ? 'COMPLIANT' : 'NON_COMPLIANT',
      deterministic_score: isCompliant ? 100 : 0,
      contractor_value_extracted: `Certified Amount: Rs. ${valueInLakhs.toFixed(2)} Lakhs`,
      tender_requirement_value: formatCriterionThreshold(criterion),
      evidence_text: `Certificate submitted showing certified capacity of Rs. ${valueInLakhs.toFixed(2)} Lakhs.`,
      compliance_explanation: isCompliant
        ? `Compliant: Contractor possesses certified solvency/net worth of Rs. ${valueInLakhs.toFixed(2)} Lakhs, meeting the required threshold (${formatCriterionThreshold(criterion)}).`
        : `Non-Compliant: Submitted solvency/net worth of Rs. ${valueInLakhs.toFixed(2)} Lakhs is less than the required threshold (${formatCriterionThreshold(criterion)}).`,
      discrepancy_flag: !isCompliant,
      risk_level: isCompliant ? 'LOW_RISK' : 'HIGH_RISK'
    };
  }

  // Generic fallback
  return {
    compliance_status: 'REQUIRES_MANUAL_VERIFICATION',
    deterministic_score: 50,
    contractor_value_extracted: 'Financial documents on record',
    tender_requirement_value: formatCriterionThreshold(criterion),
    evidence_text: 'Financial records submitted.',
    compliance_explanation: 'Requires Manual Verification: Please verify financial capacity against tender conditions.',
    discrepancy_flag: false,
    risk_level: 'LOW_RISK'
  };
}

function formatCriterionThreshold(c) {
  if (c.minimum_threshold === null || c.minimum_threshold === undefined) {
    return 'As per tender conditions';
  }
  const u = c.threshold_unit || 'INR_LAKHS';
  if (u === 'INR_LAKHS') return `Rs. ${c.minimum_threshold} Lakhs`;
  if (u === 'INR_CRORES') return `Rs. ${c.minimum_threshold} Crores`;
  return `${c.minimum_threshold} ${u}`;
}

module.exports = {
  evaluateFinancialCapacity
};
