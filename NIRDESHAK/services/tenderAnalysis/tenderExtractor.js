// =========================================================
// NIRDESHAK Module 2 - Tender Extractor
// Function 1: Tender Requirement Analysis & Criteria Extraction
// =========================================================

const { GoogleGenerativeAI } = require('@google/generative-ai');
const crypto = require('crypto');
const { query } = require('../../database');

const CRITERIA_CATEGORIES = {
  LEGAL_ELIGIBILITY: 'LEGAL_ELIGIBILITY',
  TECHNICAL_QUALIFICATION: 'TECHNICAL_QUALIFICATION',
  PREVIOUS_EXPERIENCE: 'PREVIOUS_EXPERIENCE',
  FINANCIAL_CAPACITY: 'FINANCIAL_CAPACITY',
  MANDATORY_REGISTRATION: 'MANDATORY_REGISTRATION',
  CERTIFICATIONS_LICENCES: 'CERTIFICATIONS_LICENCES',
  TENDER_SPECIFIC_CONDITIONS: 'TENDER_SPECIFIC_CONDITIONS'
};

/**
 * Computes SHA-256 hash of document buffer or string.
 */
function computeHash(content) {
  if (!content) return '';
  return crypto.createHash('sha256').update(content).digest('hex');
}

/**
 * Extracts structured tender metadata and eligibility criteria from raw tender text.
 * Uses deterministic pattern analysis with generative AI refinement and deterministic fallback.
 *
 * @param {string} tenderText Extracted text from tender PDF or document
 * @param {Object} [options={}]
 * @param {string} [options.fileName]
 * @returns {Promise<Object>} Extracted metadata & criteria array
 */
async function extractTenderRequirements(tenderText, options = {}) {
  if (!tenderText || typeof tenderText !== 'string' || !tenderText.trim()) {
    throw new Error('Tender text is required for requirement extraction.');
  }

  // 1. Deterministic Extraction Layer
  const deterministicData = parseTenderDeterministically(tenderText, options);

  // 2. Generative AI Layer (Optional refinement with fallback)
  let aiEnrichedData = null;
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()) {
    try {
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY.trim());
      const primaryModel = process.env.GEMINI_MODEL || 'gemini-flash-latest';
      const model = genAI.getGenerativeModel({ model: primaryModel });

      const prompt = `
You are an expert Government Procurement Evaluation Specialist.
Analyze the following published tender document text and extract structured tender information and contractor eligibility requirements.

Return a STRICT JSON object with these keys:
{
  "tender_ref_no": "Tender Notice/Ref Number or null",
  "tender_title": "Full formal title of the tender",
  "issuing_authority": "Issuing entity or department",
  "issuing_department": "Specific division/wing",
  "project_description": "Brief description of the work",
  "scope_of_work": "Key deliverables and work scope",
  "estimated_value": number or null (in INR),
  "submission_deadline": "ISO date string or null",
  "relevant_standards": ["IS 456:2000", "IS 1786:2008", ...],
  "criteria": [
    {
      "criterion_code": "CRIT-01",
      "criterion_category": "LEGAL_ELIGIBILITY | TECHNICAL_QUALIFICATION | PREVIOUS_EXPERIENCE | FINANCIAL_CAPACITY | MANDATORY_REGISTRATION | CERTIFICATIONS_LICENCES | TENDER_SPECIFIC_CONDITIONS",
      "title": "Short title",
      "description": "Exact clause requirement",
      "is_mandatory": true/false,
      "minimum_threshold": number or null,
      "threshold_unit": "INR_CRORES | YEARS | COMPLETED_PROJECTS | PERCENTAGE | null",
      "required_evidence": "Certificate/Document required",
      "clause_reference": "Section/Clause reference",
      "page_reference": number or null
    }
  ]
}

Only return valid JSON. Do not fabricate criteria not supported by the text.

TENDER DOCUMENT TEXT:
${tenderText.slice(0, 15000)}
`;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        aiEnrichedData = JSON.parse(jsonMatch[0]);
      }
    } catch (err) {
      console.warn(`[TenderExtractor]: Generative AI fallback (${err.message}). Using deterministic parser.`);
    }
  }

  // Merge: Prefer AI fields where valid, always fall back to deterministic data
  const finalRefNo = (aiEnrichedData && aiEnrichedData.tender_ref_no) || deterministicData.tender_ref_no;
  const finalTitle = (aiEnrichedData && aiEnrichedData.tender_title) || deterministicData.tender_title;
  const finalAuthority = (aiEnrichedData && aiEnrichedData.issuing_authority) || deterministicData.issuing_authority;
  const finalDept = (aiEnrichedData && aiEnrichedData.issuing_department) || deterministicData.issuing_department;
  const finalDesc = (aiEnrichedData && aiEnrichedData.project_description) || deterministicData.project_description;
  const finalScope = (aiEnrichedData && aiEnrichedData.scope_of_work) || deterministicData.scope_of_work;
  const finalValue = (aiEnrichedData && aiEnrichedData.estimated_value) || deterministicData.estimated_value;
  const finalDeadline = (aiEnrichedData && aiEnrichedData.submission_deadline) || deterministicData.submission_deadline;
  const finalStandards = (aiEnrichedData && aiEnrichedData.relevant_standards) || deterministicData.relevant_standards;

  let criteria = (aiEnrichedData && Array.isArray(aiEnrichedData.criteria) && aiEnrichedData.criteria.length >= 3)
    ? aiEnrichedData.criteria
    : deterministicData.criteria;

  // Ensure every criterion has a valid category and code
  criteria = criteria.map((c, idx) => ({
    criterion_code: c.criterion_code || `CRIT-${String(idx + 1).padStart(2, '0')}`,
    criterion_category: CRITERIA_CATEGORIES[c.criterion_category] || CRITERIA_CATEGORIES.TENDER_SPECIFIC_CONDITIONS,
    title: c.title || `Requirement ${idx + 1}`,
    description: c.description || c.title,
    is_mandatory: c.is_mandatory !== false,
    minimum_threshold: c.minimum_threshold ? Number(c.minimum_threshold) : null,
    threshold_unit: c.threshold_unit || null,
    required_evidence: c.required_evidence || 'Supporting Certificate/Document',
    clause_reference: c.clause_reference || 'Tender Document Clause',
    page_reference: c.page_reference || 1,
    extracted_text: c.extracted_text || c.description || c.title
  }));

  return {
    tender_ref_no: finalRefNo,
    tender_title: finalTitle,
    issuing_authority: finalAuthority,
    issuing_department: finalDept,
    project_description: finalDesc,
    scope_of_work: finalScope,
    estimated_value: finalValue,
    submission_deadline: finalDeadline,
    relevant_standards: finalStandards,
    criteria
  };
}

/**
 * Deterministic parser for tender text using standard public procurement patterns.
 */
function parseTenderDeterministically(text, options = {}) {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

  // 1. Tender Reference Number Pattern
  let tenderRefNo = null;
  const refPatterns = [
    /(?:NIT\s*(?:No\.?|Number)|Tender\s*(?:Notice\s*)?(?:No\.?|Number|Ref|Reference)|Bid\s*(?:Ref|No\.?)|RFP\s*(?:No\.?|Number))\s*[:\-]?\s*([A-Za-z0-9\/\-_.]+)/i,
    /(?:No\.?|Ref\.?)\s*[:\-]?\s*([A-Z0-9]{3,}\/[A-Za-z0-9\/\-_.]+)/i
  ];
  for (const pat of refPatterns) {
    const match = text.match(pat);
    if (match && match[1] && match[1].length >= 5) {
      tenderRefNo = match[1].trim();
      break;
    }
  }
  if (!tenderRefNo) {
    tenderRefNo = `TENDER-${Date.now().toString().slice(-6)}`;
  }

  // 2. Tender Title
  let tenderTitle = null;
  for (let i = 0; i < Math.min(lines.length, 15); i++) {
    const line = lines[i];
    if (/(?:Name of (?:Work|Project)|Subject|Work Description)\s*[:\-]?\s*(.+)/i.test(line)) {
      const m = line.match(/(?:Name of (?:Work|Project)|Subject|Work Description)\s*[:\-]?\s*(.+)/i);
      tenderTitle = m[1].trim();
      break;
    }
  }
  if (!tenderTitle) {
    // Pick the longest line in top 8 lines that isn't a header
    const candidates = lines.slice(0, 8).filter(l => l.length > 20 && !/^(government|bureau|department|tender|nit)/i.test(l));
    tenderTitle = candidates[0] || (options.fileName ? options.fileName.replace(/\.pdf$/i, '') : 'Published Infrastructure Tender');
  }

  // 3. Authority & Department
  let issuingAuthority = 'National Procurement Authority';
  let issuingDepartment = 'Engineering & Works Division';
  const authMatch = text.match(/(?:Government of [A-Za-z\s]+|Public Works Department|[A-Z]{3,}\s+Limited|Municipal Corporation|National Highways Authority|Central Public Works Department)/i);
  if (authMatch) issuingAuthority = authMatch[0].trim();

  // 4. Estimated Value
  let estimatedValue = null;
  const valMatch = text.match(/(?:Estimated (?:Cost|Value|Amount)|Tender Value)\s*[:\-]?\s*(?:Rs\.?|INR|₹)?\s*([\d,]+(?:\.\d+)?)\s*(Crores?|Lakhs?|Cr\.?|Lacs?)?/i);
  if (valMatch) {
    let num = parseFloat(valMatch[1].replace(/,/g, ''));
    const unit = (valMatch[2] || '').toLowerCase();
    if (unit.startsWith('cr')) num = num * 10000000;
    else if (unit.startsWith('la')) num = num * 100000;
    estimatedValue = num;
  }

  // 5. Standards referenced
  const standardsMatches = text.match(/\b(?:IS(?:\/IEC)?\s*\d+(?:\s*\([Part\s\d\/]+\))?(?::\d{4})?)\b/gi) || [];
  const relevantStandards = Array.from(new Set(standardsMatches.map(s => s.trim().toUpperCase())));

  // 6. Criteria Discovery
  const criteria = [];

  // A. Company Registration (Legal)
  if (/registration|incorporation|company\s+registered|firms|companies\s+act/i.test(text)) {
    criteria.push({
      criterion_code: 'CRIT-LEGAL-01',
      criterion_category: CRITERIA_CATEGORIES.LEGAL_ELIGIBILITY,
      title: 'Valid Legal Entity Registration',
      description: 'The bidder must be a registered legal entity (Company, LLP, Partnership, or Sole Proprietorship) under relevant Indian statutes.',
      is_mandatory: true,
      minimum_threshold: null,
      threshold_unit: null,
      required_evidence: 'Certificate of Incorporation / Registration Certificate',
      clause_reference: 'Section II: Legal Eligibility',
      page_reference: 1,
      extracted_text: 'Bidder must possess valid registration under the Companies Act or relevant Indian registration laws.'
    });
  }

  // B. Mandatory Tax Registrations (GST & PAN)
  if (/gst|gstin|goods and services tax/i.test(text)) {
    criteria.push({
      criterion_code: 'CRIT-REG-01',
      criterion_category: CRITERIA_CATEGORIES.MANDATORY_REGISTRATION,
      title: 'Valid GSTIN Registration',
      description: 'The contractor must possess an active GST registration certificate in the state of work or valid nationwide GSTIN.',
      is_mandatory: true,
      minimum_threshold: null,
      threshold_unit: null,
      required_evidence: 'Valid GSTIN Registration Certificate with active filing status',
      clause_reference: 'General Conditions: Statutory Registrations',
      page_reference: 1,
      extracted_text: 'Bidder shall submit proof of valid GST registration.'
    });
  }
  if (/pan|permanent account number/i.test(text)) {
    criteria.push({
      criterion_code: 'CRIT-REG-02',
      criterion_category: CRITERIA_CATEGORIES.MANDATORY_REGISTRATION,
      title: 'Permanent Account Number (PAN)',
      description: 'The contractor must hold a valid PAN card issued by the Income Tax Department of India.',
      is_mandatory: true,
      minimum_threshold: null,
      threshold_unit: null,
      required_evidence: 'Copy of PAN Card',
      clause_reference: 'General Conditions: Statutory Registrations',
      page_reference: 1,
      extracted_text: 'Copy of PAN card in the name of the bidding firm.'
    });
  }

  // C. Financial Capacity (Turnover & Net Worth)
  const turnoverMatch = text.match(/(?:Annual (?:Financial )?Turnover|Average Annual Turnover)[^.\n\d]*?(?:Rs\.?|INR|₹)?\s*([\d,]+(?:\.\d+)?)\s*(Crores?|Lakhs?|Cr\.?|Lacs?)/i);
  if (turnoverMatch) {
    let tVal = parseFloat(turnoverMatch[1].replace(/,/g, ''));
    const tUnit = turnoverMatch[2].toLowerCase();
    let thresholdInLakhs = tVal;
    if (tUnit.startsWith('cr')) thresholdInLakhs = tVal * 100;

    criteria.push({
      criterion_code: 'CRIT-FIN-01',
      criterion_category: CRITERIA_CATEGORIES.FINANCIAL_CAPACITY,
      title: 'Minimum Average Annual Financial Turnover',
      description: `Contractor must have achieved a minimum average annual turnover of Rs. ${turnoverMatch[1]} ${turnoverMatch[2]} in the last 3 financial years.`,
      is_mandatory: true,
      minimum_threshold: thresholdInLakhs,
      threshold_unit: 'INR_LAKHS',
      required_evidence: 'Audited Profit & Loss Statements / CA Turnover Certificate with UDIN',
      clause_reference: 'Section III: Financial Criteria Clause 3.1',
      page_reference: 2,
      extracted_text: turnoverMatch[0]
    });
  } else {
    // Default standard government turnover criterion
    criteria.push({
      criterion_code: 'CRIT-FIN-01',
      criterion_category: CRITERIA_CATEGORIES.FINANCIAL_CAPACITY,
      title: 'Minimum Annual Financial Turnover',
      description: 'Contractor must demonstrate financial capacity with certified annual turnover of not less than 50% of the estimated project value.',
      is_mandatory: true,
      minimum_threshold: 100,
      threshold_unit: 'INR_LAKHS',
      required_evidence: 'Audited Financial Statements for last 3 preceding financial years',
      clause_reference: 'Section III: Financial Qualifications',
      page_reference: 2,
      extracted_text: 'Minimum annual turnover required as per government procurement norms.'
    });
  }

  // Solvency / Net Worth
  if (/solvency|net worth|banker's certificate/i.test(text)) {
    let solThreshold = 40;
    const solMatch = text.match(/(?:Solvency|Banker'?s Solvency Certificate)[^.\n\d]*?(?:Rs\.?|INR|₹)?\s*([\d,]+(?:\.\d+)?)\s*(Crores?|Lakhs?|Cr\.?|Lacs?)/i);
    if (solMatch) {
      let sVal = parseFloat(solMatch[1].replace(/,/g, ''));
      if (solMatch[2].toLowerCase().startsWith('cr')) sVal = sVal * 100;
      solThreshold = sVal;
    }

    criteria.push({
      criterion_code: 'CRIT-FIN-02',
      criterion_category: CRITERIA_CATEGORIES.FINANCIAL_CAPACITY,
      title: 'Positive Net Worth & Bank Solvency',
      description: `Contractor must possess a positive net worth and submit a Banker Solvency Certificate of minimum Rs. ${solThreshold} Lakhs.`,
      is_mandatory: true,
      minimum_threshold: solThreshold,
      threshold_unit: 'INR_LAKHS',
      required_evidence: 'Bank Solvency Certificate from a Scheduled Commercial Bank',
      clause_reference: 'Section III: Financial Criteria Clause 3.2',
      page_reference: 2,
      extracted_text: 'Bank solvency certificate of minimum prescribed amount.'
    });
  }

  // D. Previous Work Experience
  const expMatch = text.match(/(?:successfully completed|completed similar works?|experience of having completed)\s*([^\.\n]+)/i);
  criteria.push({
    criterion_code: 'CRIT-EXP-01',
    criterion_category: CRITERIA_CATEGORIES.PREVIOUS_EXPERIENCE,
    title: 'Prior Experience in Similar Works',
    description: expMatch
      ? `Contractor must have ${expMatch[0].trim()}.`
      : 'Contractor must have successfully completed at least one similar work of not less than 80% or two similar works of not less than 50% of estimated value in the past 7 years.',
    is_mandatory: true,
    minimum_threshold: 1,
    threshold_unit: 'COMPLETED_PROJECTS',
    required_evidence: 'Client Work Completion Certificates containing project value, start date, and completion date',
    clause_reference: 'Section IV: Technical & Experience Criteria Clause 4.1',
    page_reference: 3,
    extracted_text: expMatch ? expMatch[0] : 'Experience in similar works required.'
  });

  // E. Technical Qualification (Equipment / Personnel)
  if (/personnel|engineers?|technical staff|key staff/i.test(text)) {
    criteria.push({
      criterion_code: 'CRIT-TECH-01',
      criterion_category: CRITERIA_CATEGORIES.TECHNICAL_QUALIFICATION,
      title: 'Qualified Technical Personnel',
      description: 'Contractor must deploy qualified technical personnel including Project Engineer (Degree/Diploma in Civil/Electrical) with at least 5 years experience.',
      is_mandatory: true,
      minimum_threshold: 1,
      threshold_unit: 'KEY_PERSONNEL',
      required_evidence: 'Curriculum Vitae and educational degree certificates of key personnel',
      clause_reference: 'Section IV: Technical Staffing Schedule',
      page_reference: 3,
      extracted_text: 'Adequate qualified technical personnel must be deployed.'
    });
  }

  if (/equipment|machinery|plants? and equipment|tools/i.test(text)) {
    criteria.push({
      criterion_code: 'CRIT-TECH-02',
      criterion_category: CRITERIA_CATEGORIES.TECHNICAL_QUALIFICATION,
      title: 'Essential Construction Equipment and Machinery',
      description: 'Contractor must own or possess confirmed lease agreements for essential tools, testing equipment, and construction machinery required for the work.',
      is_mandatory: true,
      minimum_threshold: null,
      threshold_unit: null,
      required_evidence: 'List of owned or leased equipment with ownership invoices or lease deeds',
      clause_reference: 'Section IV: Machinery & Plant Schedule',
      page_reference: 4,
      extracted_text: 'Bidder must demonstrate possession of required machinery.'
    });
  }

  // F. Certifications & Licences
  if (/iso|licen[cs]e|quality management|bis\s+mark|isi\s+mark/i.test(text)) {
    criteria.push({
      criterion_code: 'CRIT-CERT-01',
      criterion_category: CRITERIA_CATEGORIES.CERTIFICATIONS_LICENCES,
      title: 'Quality Certification (ISO 9001 / Relevant Technical Licences)',
      description: 'Contractor must hold an active Quality Management System certification (ISO 9001) or mandatory departmental electrical/civil contracting licence.',
      is_mandatory: false,
      minimum_threshold: null,
      threshold_unit: null,
      required_evidence: 'Valid ISO Certificate / Government Contracting Licence',
      clause_reference: 'Section V: Quality and Safety Certifications',
      page_reference: 4,
      extracted_text: 'Possession of relevant quality certifications and valid licenses.'
    });
  }

  // G. Non-Blacklisting / Debarment Affidavit
  criteria.push({
    criterion_code: 'CRIT-LEGAL-02',
    criterion_category: CRITERIA_CATEGORIES.LEGAL_ELIGIBILITY,
    title: 'Affidavit of Non-Blacklisting and Non-Debarment',
    description: 'Contractor must submit a notarized affidavit confirming that the firm has not been blacklisted or debarred by any Central/State Government department or PSU.',
    is_mandatory: true,
    minimum_threshold: null,
    threshold_unit: null,
    required_evidence: 'Notarized Affidavit on non-judicial stamp paper of prescribed value',
    clause_reference: 'Section II: Ineligibility & Debarment Conditions',
    page_reference: 1,
    extracted_text: 'Bidder shall submit an affidavit stating they are not blacklisted.'
  });

  return {
    tender_ref_no: tenderRefNo,
    tender_title: tenderTitle,
    issuing_authority: issuingAuthority,
    issuing_department: issuingDepartment,
    project_description: text.slice(0, 300).replace(/\s+/g, ' ').trim(),
    scope_of_work: 'Execution of complete works as detailed in tender drawings, bill of quantities, and technical specifications.',
    estimated_value: estimatedValue,
    submission_deadline: null,
    relevant_standards: relevantStandards,
    criteria
  };
}

module.exports = {
  CRITERIA_CATEGORIES,
  computeHash,
  extractTenderRequirements,
  parseTenderDeterministically
};
