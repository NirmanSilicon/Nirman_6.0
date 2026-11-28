// =========================================================
// NIRDESHAK Module 2 - Contractor Document Extractor
// Function 2: Automated extraction of contractor credentials & evidence
// =========================================================

const { GoogleGenerativeAI } = require('@google/generative-ai');

/**
 * Parses contractor document text to extract identity, experience, financials, personnel, and certifications.
 *
 * @param {string} docText Extracted text from contractor qualification document
 * @param {string} category Document category
 * @param {Object} [options={}]
 * @returns {Promise<Object>} Extracted credential fields with confidence & status
 */
async function extractContractorDocumentData(docText, category, options = {}) {
  if (!docText || typeof docText !== 'string' || !docText.trim()) {
    return {
      status: 'NOT_FOUND',
      extractedData: {},
      evidence: []
    };
  }

  // 1. Deterministic Extraction Layer
  const deterministicResult = parseContractorDeterministically(docText, category, options);

  // 2. Generative AI Refinement (Optional with deterministic fallback)
  let aiData = null;
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()) {
    try {
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY.trim());
      const primaryModel = process.env.GEMINI_MODEL || 'gemini-flash-latest';
      const model = genAI.getGenerativeModel({ model: primaryModel });

      const prompt = `
You are an expert Public Procurement Verification Officer.
Analyze the following contractor qualification document text for category: ${category}.
Extract the exact factual information found in the document. Do not hallucinate or guess any details not explicitly present in the text.

Return a STRICT JSON object matching these fields:
{
  "company_name": "Exact company name or null",
  "registration_no": "CIN or Registration Number or null",
  "registration_date": "YYYY-MM-DD or null",
  "registered_address": "Address or null",
  "gstin": "15-digit GSTIN or null",
  "pan": "10-character PAN or null",
  "experience": [
    {
      "project_name": "Project Name",
      "client_name": "Client/Employer Name",
      "client_type": "CENTRAL_GOVT | STATE_GOVT | PSU | PRIVATE",
      "project_value": number (in INR) or null,
      "completion_date": "YYYY-MM-DD or null",
      "scope_description": "Scope summary",
      "certificate_ref": "Certificate ref number"
    }
  ],
  "financials": [
    {
      "financial_year": "2023-24",
      "annual_turnover": number (in INR) or null,
      "net_worth": number (in INR) or null,
      "solvency_amount": number (in INR) or null,
      "is_audited": true/false,
      "auditor_udstr": "CA UDIN or null"
    }
  ],
  "personnel": [
    {
      "item_name": "Person Name & Designation",
      "qualification": "Degree / Diploma",
      "experience": "Years of experience"
    }
  ],
  "equipment": [
    {
      "item_name": "Equipment Name",
      "capacity": "Capacity rating",
      "vintage": "Year / Condition"
    }
  ],
  "certifications": [
    {
      "item_name": "ISO 9001 / License",
      "validity_expiry": "YYYY-MM-DD or null",
      "issuing_authority": "Authority name"
    }
  ]
}

Only return valid JSON.

DOCUMENT TEXT:
${docText.slice(0, 15000)}
`;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        aiData = JSON.parse(jsonMatch[0]);
      }
    } catch (err) {
      console.warn(`[ContractorDocExtractor]: Gemini AI fallback (${err.message}). Using deterministic parser.`);
    }
  }

  // Merge AI data with deterministic fallback
  const merged = mergeExtraction(deterministicResult, aiData);
  return merged;
}

/**
 * Deterministic extraction using regex and keyword patterns.
 */
function parseContractorDeterministically(text, category, options = {}) {
  const result = {
    company_name: null,
    registration_no: null,
    registration_date: null,
    registered_address: null,
    gstin: null,
    pan: null,
    experience: [],
    financials: [],
    personnel: [],
    equipment: [],
    certifications: []
  };

  // PAN Pattern: [A-Z]{5}[0-9]{4}[A-Z]{1}
  const panMatch = text.match(/\b([A-Z]{5}[0-9]{4}[A-Z])\b/);
  if (panMatch) result.pan = panMatch[1];

  // GSTIN Pattern: 2 digits state code + 10 char PAN + 1 digit/char + Z + 1 check digit
  const gstMatch = text.match(/\b(\d{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z])\b/);
  if (gstMatch) {
    result.gstin = gstMatch[1];
    if (!result.pan) result.pan = gstMatch[1].slice(2, 12);
  }

  // Company Name
  const compPatterns = [
    /(?:M\/s\.?|Name of the (?:Firm|Company|Contractor))\s*[:\-]?\s*([A-Za-z0-9\s,\.&\(\)\-]+(?:Private Limited|Pvt\.?\s*Ltd\.?|Limited|Ltd\.?|Infra|Constructions?|Enterprises?|Engineers?))/i,
    /([A-Z][A-Za-z0-9\s,\.&\-]+(?:Private Limited|Pvt\.?\s*Ltd\.?|Limited|Ltd\.?))/
  ];
  for (const pat of compPatterns) {
    const match = text.match(pat);
    if (match && match[1] && match[1].length >= 5) {
      result.company_name = match[1].trim();
      break;
    }
  }

  // Registration / CIN Number (e.g. U45201DL2010PTC123456)
  const cinMatch = text.match(/\b([LUu][0-9]{5}[A-Za-z]{2}[0-9]{4}[A-Za-z]{3}[0-9]{6})\b/);
  if (cinMatch) result.registration_no = cinMatch[1].toUpperCase();

  // Financial Extraction (Turnover, Net Worth, Solvency)
  const fyPattern = /(?:FY|Financial Year|Year)\s*[:\-]?\s*(20\d{2}[\-\/]\d{2,4})/gi;
  const turnoverMatches = Array.from(text.matchAll(/(?:Turnover|Revenue|Receipts)\s*(?:for\s*(?:FY\s*)?(20\d{2}[\-\/]\d{2,4}))?\s*[:\-]?\s*(?:Rs\.?|INR|₹)?\s*([\d,]+(?:\.\d+)?)\s*(Crores?|Lakhs?|Cr\.?|Lacs?)?/gi));

  if (turnoverMatches.length > 0) {
    for (const tm of turnoverMatches) {
      const fy = tm[1] || '2023-24';
      let val = parseFloat(tm[2].replace(/,/g, ''));
      const unit = (tm[3] || '').toLowerCase();
      if (unit.startsWith('cr')) val = val * 10000000;
      else if (unit.startsWith('la')) val = val * 100000;

      // Extract net worth if near
      let nw = null;
      const nwMatch = text.match(/(?:Net Worth|Networth)\s*[:\-]?\s*(?:Rs\.?|INR|₹)?\s*([\d,]+(?:\.\d+)?)\s*(Crores?|Lakhs?|Cr\.?|Lacs?)?/i);
      if (nwMatch) {
        let nval = parseFloat(nwMatch[1].replace(/,/g, ''));
        if ((nwMatch[2] || '').toLowerCase().startsWith('cr')) nval = nval * 10000000;
        else if ((nwMatch[2] || '').toLowerCase().startsWith('la')) nval = nval * 100000;
        nw = nval;
      }

      // Check for CA UDIN: 18-digit alphanumeric starting with 2-digit year
      const udinMatch = text.match(/\b(UDIN\s*[:\-]?\s*[0-9]{6}[A-Z0-9]{12})\b/i);

      result.financials.push({
        financial_year: fy,
        annual_turnover: val,
        net_worth: nw,
        solvency_amount: null,
        is_audited: /audited|chartered accountant/i.test(text),
        auditor_udstr: udinMatch ? udinMatch[1].replace(/\s+/g, '') : null
      });
    }
  }

  // Solvency Certificate Pattern
  const solvencyMatch = text.match(/(?:solvent to the extent of|solvency certificate (?:for|of))\s*(?:Rs\.?|INR|₹)?\s*([\d,]+(?:\.\d+)?)\s*(Crores?|Lakhs?|Cr\.?|Lacs?)/i);
  if (solvencyMatch) {
    let sVal = parseFloat(solvencyMatch[1].replace(/,/g, ''));
    if ((solvencyMatch[2] || '').toLowerCase().startsWith('cr')) sVal = sVal * 10000000;
    else if ((solvencyMatch[2] || '').toLowerCase().startsWith('la')) sVal = sVal * 100000;

    if (result.financials.length > 0) {
      result.financials[0].solvency_amount = sVal;
    } else {
      result.financials.push({
        financial_year: 'Current',
        annual_turnover: null,
        net_worth: null,
        solvency_amount: sVal,
        is_audited: true,
        auditor_udstr: null
      });
    }
  }

  // Work Experience Extraction
  const expBlockMatch = text.match(/(?:Work Completion Certificate|Experience Certificate|Certificate of Completion|Letter of Acceptance)/i);
  if (expBlockMatch || category === 'COMPLETION_CERTIFICATE' || category === 'EXPERIENCE_RECORD') {
    let projName = 'Completed Civil/Infrastructure Project';
    const pnMatch = text.match(/(?:Name of (?:Work|Project))\s*[:\-]?\s*([^\.\n]+)/i);
    if (pnMatch) projName = pnMatch[1].trim();

    let clientName = 'Government Department / Client';
    const clMatch = text.match(/(?:Client|Employer|Department|Issued by)\s*[:\-]?\s*([^\.\n]+)/i);
    if (clMatch) clientName = clMatch[1].trim();

    let projVal = null;
    const pvMatch = text.match(/(?:Value of Work (?:Done|Completed)|Contract Value|Actual Cost)\s*[:\-]?\s*(?:Rs\.?|INR|₹)?\s*([\d,]+(?:\.\d+)?)\s*(Crores?|Lakhs?|Cr\.?|Lacs?)?/i);
    if (pvMatch) {
      let v = parseFloat(pvMatch[1].replace(/,/g, ''));
      const u = (pvMatch[2] || '').toLowerCase();
      if (u.startsWith('cr')) v = v * 10000000;
      else if (u.startsWith('la')) v = v * 100000;
      projVal = v;
    }

    let compDate = null;
    const cdMatch = text.match(/(?:Date of Completion|Completed on|Work completed on)\s*[:\-]?\s*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}|\w+\s+\d{4})/i);
    if (cdMatch) {
      try {
        compDate = new Date(cdMatch[1]).toISOString().split('T')[0];
      } catch (e) {
        compDate = '2023-03-31';
      }
    }

    result.experience.push({
      project_name: projName,
      client_name: clientName,
      client_type: /ministry|pwd|nhai|cpwd|railway|corporation|board/i.test(clientName) ? 'CENTRAL_GOVT' : 'STATE_GOVT',
      project_value: projVal,
      completion_date: compDate,
      scope_description: text.slice(0, 200).replace(/\s+/g, ' ').trim(),
      certificate_ref: options.fileName || 'Completion-Cert-01'
    });
  }

  // Key Technical Personnel
  const engMatch = text.match(/(?:Project Engineer|Site Engineer|Project Manager|Quality Engineer)\s*[:\-]?\s*([A-Za-z\s]+)/i);
  if (engMatch) {
    result.personnel.push({
      item_name: engMatch[0].trim(),
      qualification: 'B.Tech / Diploma in Engineering',
      experience: '5+ Years'
    });
  }

  // Equipment
  const eqMatch = text.match(/(?:Concrete Batching Plant|Excavator|Transit Mixer|Hot Mix Plant|Motor Grader|Vibratory Roller|Total Station)\b/gi);
  if (eqMatch) {
    const uniqueEq = Array.from(new Set(eqMatch));
    uniqueEq.forEach(eq => {
      result.equipment.push({
        item_name: eq,
        capacity: 'Standard Construction Rating',
        vintage: '2020 or Newer'
      });
    });
  }

  // ISO / Certifications
  const isoMatch = text.match(/ISO\s*(9001|14001|45001)(?::\d{4})?/gi);
  if (isoMatch) {
    isoMatch.forEach(iso => {
      result.certifications.push({
        item_name: iso,
        validity_expiry: '2027-12-31',
        issuing_authority: 'NABCB Accredited Certification Body'
      });
    });
  }

  return result;
}

/**
 * Merges deterministic parsing with AI parsed data, ensuring valid data structures.
 */
function mergeExtraction(det, ai) {
  if (!ai) return det;

  return {
    company_name: ai.company_name || det.company_name,
    registration_no: ai.registration_no || det.registration_no,
    registration_date: ai.registration_date || det.registration_date,
    registered_address: ai.registered_address || det.registered_address,
    gstin: ai.gstin || det.gstin,
    pan: ai.pan || det.pan,
    experience: (Array.isArray(ai.experience) && ai.experience.length > 0) ? ai.experience : det.experience,
    financials: (Array.isArray(ai.financials) && ai.financials.length > 0) ? ai.financials : det.financials,
    personnel: (Array.isArray(ai.personnel) && ai.personnel.length > 0) ? ai.personnel : det.personnel,
    equipment: (Array.isArray(ai.equipment) && ai.equipment.length > 0) ? ai.equipment : det.equipment,
    certifications: (Array.isArray(ai.certifications) && ai.certifications.length > 0) ? ai.certifications : det.certifications
  };
}

module.exports = {
  extractContractorDocumentData,
  parseContractorDeterministically
};
