// =========================================================
// NIRDESHAK Module 2 - REST API Router
// Mounts all endpoints for Post-Tender Contractor Evaluation & Advisory
// =========================================================

const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { query } = require('../../database');
const {
  createTenderWorkspace,
  processTenderDocument,
  getTenderById,
  listTenders,
  updateTenderCriteria,
  approveTenderCriteria
} = require('../../services/tenderAnalysis/tenderService');
const {
  createContractor,
  processContractorDocument,
  getContractorById,
  listContractors,
  updateContractorProfile
} = require('../../services/contractorManagement/contractorService');
const { evaluateContractorEligibility } = require('../../services/eligibilityEngine/eligibilityEngine');
const { getComparativeAssessment } = require('../../services/contractorComparison/comparisonService');
const { generateEvaluationPdfBuffer } = require('../../services/evaluationReports/pdfReportService');
const { getTenderAuditLogs, recordPostTenderAuditLog } = require('../../services/auditService');

const router = express.Router();

// Multer Storage Configuration
const uploadDir = path.join(__dirname, '../../uploads/module2');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const safeName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    cb(null, `${Date.now()}_${safeName}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15 MB limit
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.txt', '.doc', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext) || file.mimetype === 'application/pdf' || file.mimetype.startsWith('text/')) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid file type. Allowed: ${allowed.join(', ')}`));
    }
  }
});

/**
 * Extracts readable text from an uploaded document (PDF or Text).
 * Uses Gemini Multimodal PDF extraction with deterministic stream fallback.
 */
async function extractDocumentText(filePath, mimeType, fileName) {
  if (mimeType !== 'application/pdf' && !fileName.toLowerCase().endsWith('.pdf')) {
    return fs.readFileSync(filePath, 'utf-8');
  }

  const fileBuffer = fs.readFileSync(filePath);

  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here') {
    try {
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY.trim());
      const model = genAI.getGenerativeModel({ model: process.env.GEMINI_MODEL || 'gemini-flash-latest' });
      const prompt = 'Extract all readable text, clauses, requirements, numbers, and tables from this document verbatim. Return raw text without commentary.';
      const res = await model.generateContent([
        {
          inlineData: {
            data: fileBuffer.toString('base64'),
            mimeType: 'application/pdf'
          }
        },
        prompt
      ]);
      const extracted = res.response.text();
      if (extracted && extracted.trim()) return extracted.trim();
    } catch (gErr) {
      console.warn('[DocExtractor]: Gemini PDF extraction notice:', gErr.message);
    }
  }

  try {
    const rawStr = fileBuffer.toString('latin1');
    const streamRegex = /stream[\r\n]+([\s\S]*?)[\r\n]+endstream/g;
    let extractedChunks = [];
    let match;
    while ((match = streamRegex.exec(rawStr)) !== null) {
      const cleanChars = match[1].replace(/[^\x20-\x7E\r\n]/g, ' ');
      if (cleanChars.trim().length > 20) {
        extractedChunks.push(cleanChars);
      }
    }
    if (extractedChunks.length > 0) {
      return extractedChunks.join('\n');
    }
  } catch (sErr) {
    // Ignore fallback failure
  }

  return process.env.MOCK_GEMINI_TEXT || `Document Content: ${fileName}`;
}

/**
 * 1. Global Dashboard Metrics
 * GET /api/module2/dashboard/stats
 */
router.get('/dashboard/stats', async (req, res) => {
  try {
    const statsRes = await query(`
      SELECT
        (SELECT COUNT(*) FROM post_tender_tenders) as total_tenders,
        (SELECT COUNT(*) FROM post_tender_contractors) as total_contractors,
        (SELECT COUNT(*) FROM post_tender_contractors WHERE overall_eligibility_status = 'ELIGIBLE') as eligible_contractors,
        (SELECT COUNT(*) FROM post_tender_contractors WHERE overall_eligibility_status = 'NOT_ELIGIBLE') as not_eligible_contractors,
        (SELECT COUNT(*) FROM post_tender_contractors WHERE overall_eligibility_status = 'PENDING_VERIFICATION') as pending_contractors,
        (SELECT COUNT(*) FROM post_tender_discrepancies_risks WHERE status = 'OPEN') as open_risks,
        (SELECT COUNT(*) FROM post_tender_discrepancies_risks WHERE severity = 'CRITICAL_REVIEW_REQUIRED' AND status = 'OPEN') as critical_risks;
    `);

    res.json({
      success: true,
      data: statsRes.rows[0]
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 2. Tenders Management
 * GET /api/module2/tenders
 * POST /api/module2/tenders
 */
router.get('/tenders', async (req, res) => {
  try {
    const tenders = await listTenders(req.query);
    res.json({ success: true, count: tenders.length, data: tenders });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/tenders', async (req, res) => {
  try {
    const { tenderRefNo, tenderTitle, issuingAuthority, issuingDepartment, projectDescription, estimatedValue } = req.body;
    if (!tenderRefNo || !tenderTitle) {
      return res.status(400).json({ success: false, error: 'tenderRefNo and tenderTitle are required.' });
    }

    const tender = await createTenderWorkspace(req.body);
    res.status(201).json({ success: true, data: tender });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 3. Tender Upload & Processing
 * POST /api/module2/tenders/upload
 */
router.post('/tenders/upload', upload.single('tenderDocument'), async (req, res) => {
  try {
    if (!req.file && !req.body.tenderText) {
      return res.status(400).json({ success: false, error: 'Tender file or tenderText is required.' });
    }

    let rawText = req.body.tenderText || '';
    let fileName = req.body.fileName || 'Uploaded_Tender_Document.txt';
    let filePath = 'IN_MEMORY';
    let fileSize = 0;
    let mimeType = 'text/plain';

    if (req.file) {
      fileName = req.file.originalname;
      filePath = req.file.path;
      fileSize = req.file.size;
      mimeType = req.file.mimetype;

      rawText = await extractDocumentText(filePath, mimeType, fileName);
    }

    let tenderId = req.body.tenderId ? parseInt(req.body.tenderId, 10) : null;
    if (!tenderId) {
      // Auto-create tender workspace if not specified
      const refGuess = `NIT-${Date.now().toString().slice(-6)}`;
      const titleGuess = fileName.replace(/\.[^/.]+$/, '').replace(/_/g, ' ');
      const newTender = await createTenderWorkspace({
        tenderRefNo: req.body.tenderRefNo || refGuess,
        tenderTitle: req.body.tenderTitle || titleGuess,
        issuingAuthority: req.body.issuingAuthority || 'Procurement Authority',
        estimatedValue: req.body.estimatedValue ? Number(req.body.estimatedValue) : null
      });
      tenderId = newTender.id;
    }

    const processed = await processTenderDocument(tenderId, {
      fileName,
      filePath,
      fileSize,
      mimeType,
      performedBy: req.body.performedBy || 'Evaluation Officer'
    }, rawText);

    res.status(201).json({
      success: true,
      tenderId,
      data: processed
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 4. Tender Details
 * GET /api/module2/tenders/:id
 */
router.get('/tenders/:id', async (req, res) => {
  try {
    const tender = await getTenderById(parseInt(req.params.id, 10));
    if (!tender) return res.status(404).json({ success: false, error: 'Tender not found.' });
    res.json({ success: true, data: tender });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 5. Criteria Management
 * PUT /api/module2/tenders/:id/criteria
 * POST /api/module2/tenders/:id/criteria/approve
 */
router.put('/tenders/:id/criteria', async (req, res) => {
  try {
    const tenderId = parseInt(req.params.id, 10);
    const criteria = req.body.criteria;
    if (!Array.isArray(criteria)) {
      return res.status(400).json({ success: false, error: 'criteria array is required.' });
    }

    const updated = await updateTenderCriteria(tenderId, criteria, req.body.performedBy);
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/tenders/:id/criteria/approve', async (req, res) => {
  try {
    const tenderId = parseInt(req.params.id, 10);
    const approvedBy = req.body.approvedBy || 'Evaluation Committee Chairperson';
    const result = await approveTenderCriteria(tenderId, approvedBy);
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 6. Contractor Profiles
 * GET /api/module2/tenders/:id/contractors
 * POST /api/module2/tenders/:id/contractors
 */
router.get('/tenders/:id/contractors', async (req, res) => {
  try {
    const tenderId = parseInt(req.params.id, 10);
    const contractors = await listContractors(tenderId);
    res.json({ success: true, count: contractors.length, data: contractors });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/tenders/:id/contractors', async (req, res) => {
  try {
    const tenderId = parseInt(req.params.id, 10);
    const { companyName } = req.body;
    if (!companyName) {
      return res.status(400).json({ success: false, error: 'companyName is required.' });
    }

    const contractor = await createContractor(tenderId, req.body);
    res.status(201).json({ success: true, data: contractor });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 7. Contractor Details & Document Ingestion
 * GET /api/module2/contractors/:id
 * POST /api/module2/contractors/:id/documents
 */
router.get('/contractors/:id', async (req, res) => {
  try {
    const contractorId = parseInt(req.params.id, 10);
    const contractor = await getContractorById(contractorId);
    if (!contractor) return res.status(404).json({ success: false, error: 'Contractor not found.' });
    res.json({ success: true, data: contractor });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/contractors/:id/documents', upload.single('contractorDocument'), async (req, res) => {
  try {
    const contractorId = parseInt(req.params.id, 10);
    const category = req.body.category || 'OTHER_SUPPORTING';

    let rawText = req.body.documentText || '';
    let fileName = req.body.fileName || 'Contractor_Doc.txt';
    let filePath = 'IN_MEMORY';
    let fileSize = 0;
    let mimeType = 'text/plain';

    if (req.file) {
      fileName = req.file.originalname;
      filePath = req.file.path;
      fileSize = req.file.size;
      mimeType = req.file.mimetype;

      rawText = await extractDocumentText(filePath, mimeType, fileName);
    }

    const result = await processContractorDocument(contractorId, {
      category,
      fileName,
      filePath,
      fileSize,
      mimeType,
      performedBy: req.body.performedBy || 'Evaluation Officer'
    }, rawText);

    res.status(201).json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 8. Eligibility Evaluation Execution
 * POST /api/module2/tenders/:id/contractors/:contractorId/evaluate
 * POST /api/module2/tenders/:id/evaluate-all
 */
router.post('/tenders/:id/contractors/:contractorId/evaluate', async (req, res) => {
  try {
    const tenderId = parseInt(req.params.id, 10);
    const contractorId = parseInt(req.params.contractorId, 10);

    const evaluation = await evaluateContractorEligibility(tenderId, contractorId, {
      performedBy: req.body.performedBy || 'Evaluation Committee'
    });

    res.json({ success: true, data: evaluation });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/tenders/:id/evaluate-all', async (req, res) => {
  try {
    const tenderId = parseInt(req.params.id, 10);
    const contractors = await listContractors(tenderId);

    const results = [];
    for (const c of contractors) {
      const ev = await evaluateContractorEligibility(tenderId, c.id, {
        performedBy: req.body.performedBy || 'Evaluation Committee'
      });
      results.push(ev);
    }

    res.json({ success: true, evaluatedCount: results.length, data: results });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 9. Multi-Contractor Comparative Assessment
 * GET /api/module2/tenders/:id/comparison
 */
router.get('/tenders/:id/comparison', async (req, res) => {
  try {
    const tenderId = parseInt(req.params.id, 10);
    const assessment = await getComparativeAssessment(tenderId);
    res.json({ success: true, data: assessment });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 10. Audit Logs
 * GET /api/module2/tenders/:id/audit-logs
 */
router.get('/tenders/:id/audit-logs', async (req, res) => {
  try {
    const tenderId = parseInt(req.params.id, 10);
    const logs = await getTenderAuditLogs(tenderId);
    res.json({ success: true, count: logs.length, data: logs });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * 11. PDF Report Generation & Download (All 6 Reports)
 * GET /api/module2/tenders/:id/reports/:reportType
 */
router.get('/tenders/:id/reports/:reportType', async (req, res) => {
  try {
    const tenderId = parseInt(req.params.id, 10);
    const reportType = req.params.reportType.toUpperCase();
    const contractorId = req.query.contractorId ? parseInt(req.query.contractorId, 10) : null;

    const tender = await getTenderById(tenderId);
    if (!tender) return res.status(404).json({ success: false, error: 'Tender not found.' });

    let reportData = { tender };

    if (reportType === 'TENDER_REQUIREMENT_REPORT') {
      reportData.criteria = tender.criteria;
    } else if (reportType === 'CONTRACTOR_WISE_EVALUATION_REPORT') {
      if (!contractorId) return res.status(400).json({ success: false, error: 'contractorId query parameter is required for contractor-wise report.' });
      const contractor = await getContractorById(contractorId);
      if (!contractor) return res.status(404).json({ success: false, error: 'Contractor not found.' });
      reportData.contractor = contractor;
      reportData.evaluations = contractor.evaluations;
      reportData.risks = contractor.discrepanciesAndRisks;
    } else if (reportType === 'ELIGIBLE_CONTRACTOR_REGISTER') {
      reportData.contractors = await listContractors(tenderId);
    } else if (reportType === 'NON_COMPLIANCE_REPORT') {
      const contractors = await listContractors(tenderId);
      reportData.nonCompliantContractors = contractors.filter(c => c.overall_eligibility_status === 'NOT_ELIGIBLE');
    } else if (reportType === 'COMPARATIVE_EVALUATION_REPORT' || reportType === 'FINAL_ADVISORY_SUMMARY') {
      reportData.comparativeAssessment = await getComparativeAssessment(tenderId);
    }

    const pdfBuffer = await generateEvaluationPdfBuffer(reportType, reportData);

    const safeRef = (tender.tender_ref_no || 'Tender').replace(/[^a-zA-Z0-9]/g, '_');
    const filename = `NIRDESHAK_${reportType}_${safeRef}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(pdfBuffer);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
