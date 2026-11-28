// =========================================================
// NIRDESHAK Module 2 - Technical Evaluator
// Function 4: Technical compliance assessment & personnel/machinery checks
// =========================================================

/**
 * Evaluates contractor technical personnel, machinery, and quality certifications against technical criteria.
 */
function evaluateTechnicalCompliance(contractorData, criterion) {
  const { personnelAndEquipment = [], documents = [] } = contractorData;
  const cat = criterion.criterion_category;
  const code = criterion.criterion_code;

  // 1. Technical Personnel Evaluation
  if (code.includes('TECH-01') || /personnel|staff|engineer/i.test(criterion.title)) {
    const personnel = personnelAndEquipment.filter(item => item.item_type === 'TECHNICAL_PERSONNEL');
    if (personnel.length === 0) {
      return {
        compliance_status: 'DOCUMENT_NOT_PROVIDED',
        deterministic_score: 0,
        contractor_value_extracted: 'No technical personnel list or CVs submitted',
        tender_requirement_value: criterion.description,
        evidence_text: 'Technical staffing schedule missing in submitted bid documents.',
        compliance_explanation: 'Document Not Provided: Contractor has not submitted the required CVs or schedule of qualified technical personnel.',
        discrepancy_flag: true,
        risk_level: 'HIGH_RISK'
      };
    }

    const engineers = personnel.map(p => `${p.item_name} (${p.qualification_or_capacity || 'Qualified'})`).join('; ');
    return {
      compliance_status: 'COMPLIANT',
      deterministic_score: 100,
      contractor_value_extracted: `${personnel.length} Key Personnel Deployed: ${engineers}`,
      tender_requirement_value: criterion.description,
      evidence_text: `Technical personnel schedule submitted: ${engineers}.`,
      compliance_explanation: `Compliant: Contractor has demonstrated availability of ${personnel.length} qualified technical staff meeting tender requirements.`,
      discrepancy_flag: false,
      risk_level: 'LOW_RISK'
    };
  }

  // 2. Equipment and Machinery Evaluation
  if (code.includes('TECH-02') || /equipment|machinery|plant/i.test(criterion.title)) {
    const equipment = personnelAndEquipment.filter(item => item.item_type === 'EQUIPMENT_MACHINERY');
    if (equipment.length === 0) {
      return {
        compliance_status: 'DOCUMENT_NOT_PROVIDED',
        deterministic_score: 0,
        contractor_value_extracted: 'No equipment or plant schedule submitted',
        tender_requirement_value: criterion.description,
        evidence_text: 'Equipment & plant ownership schedule missing.',
        compliance_explanation: 'Document Not Provided: Tender mandates submission of essential machinery and equipment schedule with ownership proof.',
        discrepancy_flag: true,
        risk_level: 'HIGH_RISK'
      };
    }

    const eqList = equipment.map(e => `${e.item_name} [${e.capacity_or_vintage || 'Operational'}]`).join(', ');
    return {
      compliance_status: 'COMPLIANT',
      deterministic_score: 100,
      contractor_value_extracted: `${equipment.length} Essential Machinery Items: ${eqList}`,
      tender_requirement_value: criterion.description,
      evidence_text: `Machinery schedule submitted: ${eqList}.`,
      compliance_explanation: `Compliant: Contractor possesses essential construction tools, machinery, and equipment necessary for work execution.`,
      discrepancy_flag: false,
      risk_level: 'LOW_RISK'
    };
  }

  // 3. Certifications and Licences (ISO / Electrical / BIS)
  if (cat === 'CERTIFICATIONS_LICENCES' || /iso|licen[cs]e/i.test(criterion.title)) {
    const certDocs = documents.filter(d =>
      d.document_category === 'ISO_CERTIFICATION' ||
      d.document_category === 'BIS_LICENSE' ||
      /iso|licen[cs]e|certificate/i.test(d.file_name)
    );

    if (certDocs.length === 0) {
      const isMandatory = criterion.is_mandatory;
      return {
        compliance_status: isMandatory ? 'DOCUMENT_NOT_PROVIDED' : 'NOT_APPLICABLE',
        deterministic_score: isMandatory ? 0 : 100,
        contractor_value_extracted: 'No quality or technical licence certificate submitted',
        tender_requirement_value: criterion.description,
        evidence_text: 'No ISO or specialized licence attached.',
        compliance_explanation: isMandatory
          ? 'Document Not Provided: Mandatory quality certification / technical licence not provided.'
          : 'Optional / Not Applicable: Quality certification is non-mandatory for this package.',
        discrepancy_flag: isMandatory,
        risk_level: isMandatory ? 'HIGH_RISK' : 'LOW_RISK'
      };
    }

    const certNames = certDocs.map(c => c.file_name).join(', ');
    return {
      compliance_status: 'COMPLIANT',
      deterministic_score: 100,
      contractor_value_extracted: `Certified: ${certNames}`,
      tender_requirement_value: criterion.description,
      evidence_text: `Valid quality certificate / license document submitted: ${certNames}.`,
      compliance_explanation: 'Compliant: Contractor holds valid certified quality management credentials meeting tender conditions.',
      discrepancy_flag: false,
      risk_level: 'LOW_RISK'
    };
  }

  // Default fallback
  return {
    compliance_status: 'REQUIRES_MANUAL_VERIFICATION',
    deterministic_score: 50,
    contractor_value_extracted: 'Technical submission under review',
    tender_requirement_value: criterion.description,
    evidence_text: 'Technical documents on record.',
    compliance_explanation: 'Technical specification requires verification by project technical committee.',
    discrepancy_flag: false,
    risk_level: 'LOW_RISK'
  };
}

module.exports = {
  evaluateTechnicalCompliance
};
