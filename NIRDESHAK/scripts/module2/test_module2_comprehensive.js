// =========================================================
// NIRDESHAK Module 2 - Comprehensive Automated Test Suite
// Verifies all 6 functions: Tender Analysis, Contractor Ingestion,
// Rule-based Eligibility, Risk Detection, Comparison, PDF Reports, and Auditing
// =========================================================

const assert = require('assert');
const http = require('http');
const { query } = require('../../database');

let passedTests = 0;
let failedTests = 0;

function it(desc, fn) {
  try {
    fn();
    console.log(`  ✓ ${desc}`);
    passedTests++;
  } catch (err) {
    console.error(`  ✗ ${desc}:`, err.message);
    failedTests++;
  }
}

async function itAsync(desc, fn) {
  try {
    await fn();
    console.log(`  ✓ ${desc}`);
    passedTests++;
  } catch (err) {
    console.error(`  ✗ ${desc}:`, err.message);
    failedTests++;
  }
}

function request(path, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : null;
    const options = {
      hostname: 'localhost',
      port: 3000,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(postData ? { 'Content-Length': Buffer.byteLength(postData) } : {})
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      const isPdf = res.headers['content-type'] === 'application/pdf';

      if (isPdf) {
        const chunks = [];
        res.on('data', chunk => chunks.push(chunk));
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, buffer: Buffer.concat(chunks) }));
      } else {
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, headers: res.headers, body: JSON.parse(data) });
          } catch (e) {
            resolve({ status: res.statusCode, headers: res.headers, raw: data });
          }
        });
      }
    });

    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

async function runModule2Tests() {
  console.log('========================================================================');
  console.log('NIRDESHAK: MODULE 2 POST-TENDER ADVISORY AUTOMATED TEST SUITE');
  console.log('Testing Functions 1 through 6, Database Integrity & PDF Reporting');
  console.log('========================================================================\n');

  let testTenderId = null;
  let contractorAId = null; // Eligible
  let contractorBId = null; // Ineligible (Financial shortfall)
  let contractorCId = null; // Ineligible (Experience deficit)

  // -------------------------------------------------------------
  // FUNCTION 1: TENDER REQUIREMENT ANALYSIS
  // -------------------------------------------------------------
  console.log('--- FUNCTION 1: TENDER REQUIREMENT ANALYSIS ---');

  await itAsync('Create Published Tender Workspace via API', async () => {
    const res = await request('/api/module2/tenders', 'POST', {
      tenderRefNo: `NIT-HIGHWAY-2026-${Date.now().toString().slice(-4)}`,
      tenderTitle: 'Construction of Four-Lane Elevated Highway Corridor with Reinforced Concrete Viaducts',
      issuingAuthority: 'National Highway Development Authority',
      issuingDepartment: 'Bridges & Highways Wing',
      estimatedValue: 120000000 // 12 Crores
    });
    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(typeof res.body.data.id, 'number');
    testTenderId = res.body.data.id;
  });

  await itAsync('Upload Published Tender Document & Extract Criteria', async () => {
    const tenderNoticeText = `
      GOVERNMENT OF INDIA
      NATIONAL HIGHWAY DEVELOPMENT AUTHORITY
      NOTICE INVITING TENDER (NIT No. NIT-HIGHWAY-2026-001)

      1. Name of Work: Construction of Four-Lane Elevated Highway Corridor.
      2. Estimated Cost: Rs. 12.00 Crores.
      3. Earnest Money Deposit: Rs. 24.00 Lakhs.
      4. Standards Applicable: IS 456:2000, IS 1786:2008, IS 2062:2011.

      SECTION II: ELIGIBILITY & QUALIFICATION CRITERIA
      Clause 2.1: Legal Status: The bidder must be a registered company under the Companies Act.
      Clause 2.2: Statutory Registrations: Valid GSTIN registration and valid PAN card are mandatory.
      Clause 2.3: Non-Blacklisting: The contractor must submit a notarized affidavit stating they are not debarred.

      SECTION III: FINANCIAL CRITERIA
      Clause 3.1: Minimum Average Annual Turnover: The contractor must have achieved an average annual financial turnover of not less than Rs. 400.00 Lakhs in the last 3 financial years.
      Clause 3.2: Solvency: The contractor must submit a Banker Solvency Certificate of minimum Rs. 150.00 Lakhs.

      SECTION IV: EXPERIENCE CRITERIA
      Clause 4.1: Similar Work Experience: The contractor must have successfully completed at least one similar highway/bridge project of value not less than Rs. 600.00 Lakhs in the preceding 7 years. Client completion certificates must be enclosed.

      SECTION V: TECHNICAL & PLANT SCHEDULE
      Clause 5.1: Key Personnel: Must deploy at least one Degree Civil Engineer with minimum 5 years experience.
      Clause 5.2: Plant & Machinery: Must own or lease Concrete Batching Plant and Transit Mixers.
    `;

    const res = await request('/api/module2/tenders/upload', 'POST', {
      tenderId: testTenderId,
      fileName: 'NIT_Highway_Elevated_Corridor.txt',
      tenderText: tenderNoticeText,
      performedBy: 'Senior Tendering Officer'
    });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(Array.isArray(res.body.data.extractedRequirements.criteria), true);
    assert.strictEqual(res.body.data.extractedRequirements.criteria.length >= 5, true);
  });

  await itAsync('Retrieve Tender Workspace with Structured Criteria Checklist', async () => {
    const res = await request(`/api/module2/tenders/${testTenderId}`, 'GET');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.criteria.length >= 5, true);

    const categories = res.body.data.criteria.map(c => c.criterion_category);
    assert.strictEqual(categories.includes('FINANCIAL_CAPACITY'), true);
    assert.strictEqual(categories.includes('PREVIOUS_EXPERIENCE'), true);
    assert.strictEqual(categories.includes('MANDATORY_REGISTRATION'), true);
  });

  await itAsync('Formally Approve Tender Requirement Checklist', async () => {
    const res = await request(`/api/module2/tenders/${testTenderId}/criteria/approve`, 'POST', {
      approvedBy: 'Chief Engineer (Evaluation Committee Chairperson)'
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.approvedBy.includes('Chief Engineer'), true);
  });

  // -------------------------------------------------------------
  // FUNCTION 2: CONTRACTOR INFORMATION PROCESSING
  // -------------------------------------------------------------
  console.log('\n--- FUNCTION 2: CONTRACTOR INFORMATION PROCESSING ---');

  await itAsync('Register Contractor A (Fully Compliant Bidder)', async () => {
    const res = await request(`/api/module2/tenders/${testTenderId}/contractors`, 'POST', {
      companyName: 'Larsen Infrastructure & Engineering Private Limited',
      companyRegistrationNo: 'U45201DL2012PTC198273',
      panNumber: 'AABCL1234F',
      gstin: '07AABCL1234F1Z8',
      contactPerson: 'Rajesh Sharma, Director',
      contactPhone: '9811002233'
    });
    assert.strictEqual(res.status, 201);
    contractorAId = res.body.data.id;
  });

  await itAsync('Ingest Contractor A Documents (Financials, Experience, Personnel)', async () => {
    // 1. Audited Financials (Turnover Rs. 650 Lakhs > 400 Lakhs required)
    const finDoc = `
      CHARTERED ACCOUNTANTS AUDIT REPORT
      M/s Larsen Infrastructure & Engineering Private Limited
      PAN: AABCL1234F | GSTIN: 07AABCL1234F1Z8
      Turnover for FY 2021-22: Rs. 600.00 Lakhs
      Turnover for FY 2022-23: Rs. 700.00 Lakhs
      Turnover for FY 2023-24: Rs. 650.00 Lakhs
      Average Annual Turnover: Rs. 650.00 Lakhs
      Net Worth as on 31.03.2024: Rs. 280.00 Lakhs
      UDIN: 24058912ABCDF12345
      Statutory Audit completed and certified.
    `;
    await request(`/api/module2/contractors/${contractorAId}/documents`, 'POST', {
      category: 'AUDITED_FINANCIALS',
      fileName: 'Audited_Balance_Sheets_Larsen.txt',
      documentText: finDoc
    });

    // 2. Solvency Certificate (Rs. 200 Lakhs > 150 Lakhs)
    const solDoc = `
      STATE BANK OF INDIA - SOLVENCY CERTIFICATE
      This is to certify that M/s Larsen Infrastructure & Engineering Private Limited
      is solvent to the extent of Rs. 200.00 Lakhs (Rupees Two Crores only).
    `;
    await request(`/api/module2/contractors/${contractorAId}/documents`, 'POST', {
      category: 'SOLVENCY_CERTIFICATE',
      fileName: 'SBI_Solvency_Certificate.txt',
      documentText: solDoc
    });

    // 3. Work Completion Certificate (Rs. 850 Lakhs > 600 Lakhs required)
    const expDoc = `
      PUBLIC WORKS DEPARTMENT - COMPLETION CERTIFICATE
      Name of Work: Construction of Flyover and Elevated Road at Ring Road Section
      Client: Public Works Department, New Delhi
      Contract Value: Rs. 850.00 Lakhs
      Date of Completion: 15/03/2023
      The work was completed satisfactorily in all respects.
    `;
    await request(`/api/module2/contractors/${contractorAId}/documents`, 'POST', {
      category: 'COMPLETION_CERTIFICATE',
      fileName: 'PWD_Flyover_Completion_Certificate.txt',
      documentText: expDoc
    });

    // 4. Non-Blacklisting Affidavit & Registrations
    const affDoc = `
      NOTARIZED AFFIDAVIT
      I, Rajesh Sharma, Director of M/s Larsen Infrastructure & Engineering Private Limited,
      do hereby solemnly affirm that our firm has never been blacklisted or debarred by any Government entity.
    `;
    await request(`/api/module2/contractors/${contractorAId}/documents`, 'POST', {
      category: 'OTHER_SUPPORTING',
      fileName: 'Non_Blacklisting_Affidavit.txt',
      documentText: affDoc
    });

    // 5. Technical Personnel & Equipment
    const techDoc = `
      TECHNICAL STAFF SCHEDULE
      Project Engineer: Vikram Verma, B.Tech Civil, 8 Years Experience
      Site Engineer: Amit Roy, Diploma Civil, 5 Years Experience
      Machinery: Concrete Batching Plant (30 cu.m/hr), 3 Transit Mixers
    `;
    await request(`/api/module2/contractors/${contractorAId}/documents`, 'POST', {
      category: 'TECHNICAL_STAFF',
      fileName: 'Key_Personnel_and_Machinery.txt',
      documentText: techDoc
    });
  });

  await itAsync('Register Contractor B (Ineligible Bidder - Financial Shortfall)', async () => {
    const res = await request(`/api/module2/tenders/${testTenderId}/contractors`, 'POST', {
      companyName: 'Metro Urban Builders LLP',
      companyRegistrationNo: 'AAA-8921',
      panNumber: 'AABCM9999F',
      gstin: '07AABCM9999F1Z2'
    });
    assert.strictEqual(res.status, 201);
    contractorBId = res.body.data.id;

    // Ingest Financials showing Turnover of only Rs. 150 Lakhs (< 400 Lakhs required)
    const lowFinDoc = `
      FINANCIAL STATEMENT
      M/s Metro Urban Builders LLP
      Turnover for FY 2023-24: Rs. 150.00 Lakhs
      Net Worth: Rs. 40.00 Lakhs
    `;
    await request(`/api/module2/contractors/${contractorBId}/documents`, 'POST', {
      category: 'AUDITED_FINANCIALS',
      fileName: 'Metro_Financials_Deficit.txt',
      documentText: lowFinDoc
    });
  });

  await itAsync('Register Contractor C (Ineligible Bidder - Missing Experience & Documents)', async () => {
    const res = await request(`/api/module2/tenders/${testTenderId}/contractors`, 'POST', {
      companyName: 'Novice Civil Contractors',
      companyRegistrationNo: null,
      panNumber: null,
      gstin: null
    });
    assert.strictEqual(res.status, 201);
    contractorCId = res.body.data.id;
    // Uploads zero credentials
  });

  // -------------------------------------------------------------
  // FUNCTION 3 & 4: ELIGIBILITY & RISK EVALUATION
  // -------------------------------------------------------------
  console.log('\n--- FUNCTION 3 & 4: ELIGIBILITY VERIFICATION & RISK DETECTION ---');

  await itAsync('Evaluate Contractor A -> Outcome must be ELIGIBLE', async () => {
    const res = await request(`/api/module2/tenders/${testTenderId}/contractors/${contractorAId}/evaluate`, 'POST');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.overallEligibility, 'ELIGIBLE');
    assert.strictEqual(res.body.data.financialStatus, 'COMPLIANT');
    assert.strictEqual(res.body.data.technicalStatus, 'COMPLIANT');
  });

  await itAsync('Evaluate Contractor B -> Outcome must be NOT_ELIGIBLE (Financial Shortfall)', async () => {
    const res = await request(`/api/module2/tenders/${testTenderId}/contractors/${contractorBId}/evaluate`, 'POST');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.overallEligibility, 'NOT_ELIGIBLE');
    assert.strictEqual(res.body.data.financialStatus, 'NON_COMPLIANT');
    assert.strictEqual(res.body.data.risks.some(r => r.risk_type === 'FINANCIAL_SHORTFALL'), true);
  });

  await itAsync('Evaluate Contractor C -> Outcome must be NOT_ELIGIBLE (Missing Documents)', async () => {
    const res = await request(`/api/module2/tenders/${testTenderId}/contractors/${contractorCId}/evaluate`, 'POST');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.overallEligibility, 'NOT_ELIGIBLE');
    assert.strictEqual(res.body.data.risks.some(r => r.risk_type === 'MISSING_DOCUMENT'), true);
  });

  await itAsync('Multi-Contractor Comparative Assessment Matrix', async () => {
    const res = await request(`/api/module2/tenders/${testTenderId}/comparison`, 'GET');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.metrics.total_contractors, 3);
    assert.strictEqual(res.body.data.metrics.eligible_count, 1);
    assert.strictEqual(res.body.data.metrics.not_eligible_count, 2);
    assert.strictEqual(Array.isArray(res.body.data.requirementMatrix), true);
  });

  // -------------------------------------------------------------
  // FUNCTION 5: DASHBOARD METRICS & AUDIT TRAIL
  // -------------------------------------------------------------
  console.log('\n--- FUNCTION 5: DASHBOARD METRICS & AUDIT LOGGING ---');

  await itAsync('Global Dashboard Stats Reflect Real Numbers', async () => {
    const res = await request('/api/module2/dashboard/stats', 'GET');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(parseInt(res.body.data.total_tenders, 10) >= 1, true);
    assert.strictEqual(parseInt(res.body.data.total_contractors, 10) >= 3, true);
    assert.strictEqual(parseInt(res.body.data.eligible_contractors, 10) >= 1, true);
  });

  await itAsync('Audit Trail Records Administrative History', async () => {
    const res = await request(`/api/module2/tenders/${testTenderId}/audit-logs`, 'GET');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.count >= 4, true);
    const actions = res.body.data.map(l => l.action);
    assert.strictEqual(actions.includes('TENDER_WORKSPACE_CREATED'), true);
    assert.strictEqual(actions.includes('TENDER_DOCUMENT_EXTRACTED'), true);
    assert.strictEqual(actions.includes('TENDER_CRITERIA_APPROVED'), true);
    assert.strictEqual(actions.includes('CONTRACTOR_EVALUATION_COMPLETED'), true);
  });

  // -------------------------------------------------------------
  // FUNCTION 6: PDF REPORT GENERATION (6 REPORTS)
  // -------------------------------------------------------------
  console.log('\n--- FUNCTION 6: PDF EVALUATION REPORT GENERATION ---');

  const reportTypes = [
    'TENDER_REQUIREMENT_REPORT',
    'ELIGIBLE_CONTRACTOR_REGISTER',
    'NON_COMPLIANCE_REPORT',
    'COMPARATIVE_EVALUATION_REPORT',
    'FINAL_ADVISORY_SUMMARY'
  ];

  for (const rt of reportTypes) {
    await itAsync(`Generate & Download PDF: ${rt}`, async () => {
      const res = await request(`/api/module2/tenders/${testTenderId}/reports/${rt}`, 'GET');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.headers['content-type'], 'application/pdf');
      assert.strictEqual(res.buffer instanceof Buffer, true);
      assert.strictEqual(res.buffer.length > 2000, true);
      const magic = res.buffer.slice(0, 4).toString('ascii');
      assert.strictEqual(magic, '%PDF');
    });
  }

  await itAsync('Generate Individual Contractor-Wise Evaluation PDF', async () => {
    const res = await request(`/api/module2/tenders/${testTenderId}/reports/CONTRACTOR_WISE_EVALUATION_REPORT?contractorId=${contractorAId}`, 'GET');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.headers['content-type'], 'application/pdf');
    assert.strictEqual(res.buffer.length > 2000, true);
    assert.strictEqual(res.buffer.slice(0, 4).toString('ascii'), '%PDF');
  });

  console.log('\n========================================================================');
  console.log(`MODULE 2 TEST RESULTS: ${passedTests} Passed, ${failedTests} Failed`);
  console.log('========================================================================\n');

  if (failedTests > 0) {
    process.exit(1);
  }
}

runModule2Tests().catch(err => {
  console.error('Fatal Module 2 test runner error:', err);
  process.exit(1);
});
