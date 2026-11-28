// =========================================================
// Nirdeshak - Standards Document Processor
// Module: services/updateEngine/documentProcessor.js
//
// Responsibilities:
// - Extracts text, clauses and metadata from standards documents
// - Computes SHA-256 document fingerprint
// - Segregates clauses (Scope, Materials, Requirements, Testing, Marking)
// - Records extraction metadata in standards_document_metadata
// - Safe handling of partial or corrupt files with zero fabrication
// =========================================================

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { query } = require('../../database');

/**
 * Computes SHA-256 hash of a file on disk.
 * @param {string} filePath
 * @returns {string} SHA-256 hex string
 */
function computeFileHash(filePath) {
  if (!fs.existsSync(filePath)) return '';
  const buffer = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

/**
 * Parses raw standard text into structured clauses.
 * @param {string} rawText
 * @returns {Array<Object>} List of clauses with number, title, content
 */
function parseClausesFromText(rawText) {
  if (!rawText || typeof rawText !== 'string') return [];

  const lines = rawText.split(/\r?\n/);
  const clauses = [];
  let currentClause = null;

  // Regex for standard BIS clause numbering: e.g. "4.1", "4.1.2", "Clause 4", "1. SCOPE", "SECTION 4"
  const clausePattern = /^(?:(?:Clause|SECTION)\s+)?(\d+(?:\.\d+)*)\.?\s+([A-Za-z0-9\s,\-\(\)\/]{3,60})$/;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const match = trimmed.match(clausePattern);
    if (match) {
      if (currentClause) {
        clauses.push(currentClause);
      }
      currentClause = {
        clauseNumber: match[1],
        clauseTitle: match[2].trim(),
        content: []
      };
    } else if (currentClause) {
      currentClause.content.push(trimmed);
    }
  }

  if (currentClause) {
    clauses.push(currentClause);
  }

  // Format content array into string
  return clauses.map(c => ({
    clauseNumber: c.clauseNumber,
    clauseTitle: c.clauseTitle,
    text: c.content.join(' ').trim()
  }));
}

/**
 * Processes a standards document and stores its metadata.
 *
 * @param {Object} options
 * @param {string} options.filePath
 * @param {string} options.isNumber
 * @param {number} [options.standardId]
 * @param {string} [options.rawText] Optional pre-extracted text
 * @returns {Promise<Object>} Processed document details
 */
async function processStandardsDocument(options) {
  const { filePath, isNumber, standardId, rawText } = options;

  let fileExists = filePath && fs.existsSync(filePath);
  let fileSize = fileExists ? fs.statSync(filePath).size : 0;
  let fileHash = fileExists ? computeFileHash(filePath) : (rawText ? crypto.createHash('sha256').update(rawText).digest('hex') : '');
  let fileName = filePath ? path.basename(filePath) : `${isNumber.replace(/[^a-zA-Z0-9]/g, '_')}_document.txt`;

  let extractedText = rawText || '';
  let extractionStatus = 'EXTRACTED';
  let extractionError = null;

  if (!extractedText && fileExists) {
    try {
      extractedText = fs.readFileSync(filePath, 'utf8');
    } catch (err) {
      extractionStatus = 'FAILED';
      extractionError = err.message;
    }
  }

  const clauses = parseClausesFromText(extractedText);

  // Store or update in standards_document_metadata
  const docRes = await query(`
    INSERT INTO standards_document_metadata (
      standard_id,
      is_number,
      file_name,
      file_path,
      file_size_bytes,
      sha256_hash,
      mime_type,
      extraction_status,
      extraction_error,
      extracted_clauses_count
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    RETURNING *;
  `, [
    standardId || null,
    isNumber,
    fileName,
    filePath || 'IN_MEMORY',
    fileSize,
    fileHash,
    fileName.endsWith('.pdf') ? 'application/pdf' : 'text/plain',
    extractionStatus,
    extractionError,
    clauses.length
  ]);

  return {
    documentId: docRes.rows[0].id,
    isNumber,
    fileName,
    sha256Hash: fileHash,
    extractionStatus,
    clausesCount: clauses.length,
    clauses,
    rawText: extractedText
  };
}

module.exports = {
  computeFileHash,
  parseClausesFromText,
  processStandardsDocument
};
