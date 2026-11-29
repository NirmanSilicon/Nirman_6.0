// =========================================================
// Nirdeshak - Standards Version Comparator
// Module: services/updateEngine/versionComparator.js
//
// Responsibilities:
// - Deterministic clause-by-clause comparison between previous and new standard
// - Categorizes added, removed, and modified clauses
// - Identifies changes in technical, testing, material, safety & normative requirements
// - Gemini API layer: generates factual grounded summary of differences
// - Resilient fallback: operates 100% deterministically when AI is offline
// - Records results in standards_change_comparisons
// =========================================================

const { GoogleGenerativeAI } = require('@google/generative-ai');
const { query } = require('../../database');

/**
 * Performs deterministic clause-level comparison between two versions.
 *
 * @param {Array<Object>} oldClauses Array of { clauseNumber, clauseTitle, text }
 * @param {Array<Object>} newClauses Array of { clauseNumber, clauseTitle, text }
 * @returns {Object} Structured comparison metrics
 */
function performDeterministicComparison(oldClauses = [], newClauses = []) {
  const oldMap = new Map();
  oldClauses.forEach(c => oldMap.set(c.clauseNumber || c.clauseTitle, c));

  const newMap = new Map();
  newClauses.forEach(c => newMap.set(c.clauseNumber || c.clauseTitle, c));

  const added = [];
  const removed = [];
  const modified = [];

  const techChanges = [];
  const testChanges = [];
  const matChanges = [];
  const safetyChanges = [];
  const normChanges = [];

  // Check new clauses for additions and modifications
  for (const [key, nClause] of newMap.entries()) {
    if (!oldMap.has(key)) {
      added.push({
        clause: nClause.clauseNumber,
        title: nClause.clauseTitle,
        textPreview: (nClause.text || '').slice(0, 200)
      });
      classifyClauseImpact(nClause, 'ADDED', techChanges, testChanges, matChanges, safetyChanges, normChanges);
    } else {
      const oClause = oldMap.get(key);
      if (normalizeText(oClause.text) !== normalizeText(nClause.text)) {
        modified.push({
          clause: nClause.clauseNumber,
          title: nClause.clauseTitle,
          previousText: (oClause.text || '').slice(0, 200),
          newText: (nClause.text || '').slice(0, 200)
        });
        classifyClauseImpact(nClause, 'MODIFIED', techChanges, testChanges, matChanges, safetyChanges, normChanges);
      }
    }
  }

  // Check old clauses for removals
  for (const [key, oClause] of oldMap.entries()) {
    if (!newMap.has(key)) {
      removed.push({
        clause: oClause.clauseNumber,
        title: oClause.clauseTitle,
        textPreview: (oClause.text || '').slice(0, 200)
      });
      classifyClauseImpact(oClause, 'REMOVED', techChanges, testChanges, matChanges, safetyChanges, normChanges);
    }
  }

  const diffSummary = `Deterministic comparison: ${added.length} added clauses, ${removed.length} removed clauses, ${modified.length} modified clauses.`;

  return {
    added,
    removed,
    modified,
    techChanges,
    testChanges,
    matChanges,
    safetyChanges,
    normChanges,
    diffSummary
  };
}

function normalizeText(txt) {
  if (!txt) return '';
  return String(txt).replace(/\s+/g, ' ').trim();
}

function classifyClauseImpact(clause, changeType, tech, test, mat, safety, norm) {
  const title = (clause.clauseTitle || '').toLowerCase();
  const text = (clause.text || '').toLowerCase();
  const item = `${changeType}: Clause ${clause.clauseNumber || ''} (${clause.clauseTitle || ''})`;

  if (title.includes('test') || title.includes('sampling') || text.includes('shall be tested')) {
    test.push(item);
  }
  if (title.includes('material') || title.includes('raw material') || text.includes('chemical composition')) {
    mat.push(item);
  }
  if (title.includes('safety') || title.includes('hazard') || text.includes('protective')) {
    safety.push(item);
  }
  if (title.includes('reference') || title.includes('normative') || text.includes('is ')) {
    norm.push(item);
  }
  if (title.includes('requirement') || title.includes('specification') || title.includes('performance')) {
    tech.push(item);
  }
}

/**
 * Uses Gemini API to generate a professional grounded summary of technical differences.
 *
 * @param {Object} diff Structured deterministic diff
 * @param {string} isNumber
 * @returns {Promise<string>} Grounded narrative comparison
 */
async function generateAiDiffExplanation(diff, isNumber) {
  const rawKey = process.env.GEMINI_API_KEY || '';
  const apiKey = rawKey.trim().replace(/^["']|["']$/g, '');

  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return buildFallbackExplanation(diff, isNumber);
  }

  const prompt = `You are a technical standards engineer analyzing revisions to an Indian Standard (Bureau of Indian Standards).
Compare the previous edition and the newly published revision for standard: ${isNumber}.

GROUNDED DETERMINISTIC DIFF DATA:
Added Clauses: ${JSON.stringify(diff.added.slice(0, 8))}
Removed Clauses: ${JSON.stringify(diff.removed.slice(0, 8))}
Modified Clauses: ${JSON.stringify(diff.modified.slice(0, 8))}
Testing Changes: ${JSON.stringify(diff.testChanges.slice(0, 6))}
Material Changes: ${JSON.stringify(diff.matChanges.slice(0, 6))}
Safety Changes: ${JSON.stringify(diff.safetyChanges.slice(0, 6))}

INSTRUCTIONS:
1. Explain concisely what major technical parameters changed in the revision.
2. Note whether testing protocols, sampling plans, or materials were upgraded.
3. Keep the tone factual, objective, and neutral.
4. Do NOT hallucinate legal mandates or claims not present in the data.
5. Limit to 3 clear paragraphs.`;

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const primaryModel = process.env.GEMINI_MODEL || 'gemini-flash-latest';
    const model = genAI.getGenerativeModel({ model: primaryModel });
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    return text ? text.trim() : buildFallbackExplanation(diff, isNumber);
  } catch (err) {
    console.warn(`[VersionComparator]: Gemini API unavailable (${err.message}). Using deterministic fallback.`);
    return buildFallbackExplanation(diff, isNumber);
  }
}

function buildFallbackExplanation(diff, isNumber) {
  return `Technical Comparison for ${isNumber}:
The revision introduces ${diff.added.length} newly added clauses and modifies ${diff.modified.length} existing specifications.
Key technical areas affected include: ${diff.techChanges.length} general specification changes, ${diff.testChanges.length} testing and evaluation updates, and ${diff.matChanges.length} material requirement modifications.
Administrative review is advised to verify that tender specifications reference the updated clause numbers and revised sampling criteria.`;
}

/**
 * Master Comparison Entrypoint: Compares previous and new versions, generates explanations,
 * and saves to standards_change_comparisons.
 */
async function compareStandardVersions(options) {
  const {
    pendingUpdateId,
    standardId,
    isNumber,
    previousText,
    newText,
    previousClauses = [],
    newClauses = []
  } = options;

  const diff = performDeterministicComparison(previousClauses, newClauses);
  const aiExplanation = await generateAiDiffExplanation(diff, isNumber);

  const insertRes = await query(`
    INSERT INTO standards_change_comparisons (
      pending_update_id,
      standard_id,
      is_number,
      previous_version_text,
      new_version_text,
      added_clauses,
      removed_clauses,
      modified_clauses,
      technical_requirement_changes,
      testing_method_changes,
      material_specification_changes,
      safety_requirement_changes,
      normative_reference_changes,
      deterministic_diff_summary,
      ai_diff_explanation
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
    RETURNING *;
  `, [
    pendingUpdateId || null,
    standardId || null,
    isNumber,
    previousText || '',
    newText || '',
    JSON.stringify(diff.added),
    JSON.stringify(diff.removed),
    JSON.stringify(diff.modified),
    JSON.stringify(diff.techChanges),
    JSON.stringify(diff.testChanges),
    JSON.stringify(diff.matChanges),
    JSON.stringify(diff.safetyChanges),
    JSON.stringify(diff.normChanges),
    diff.diffSummary,
    aiExplanation
  ]);

  const comparison = insertRes.rows[0];

  if (pendingUpdateId) {
    await query(`
      UPDATE standards_pending_updates
      SET comparison_id = $1
      WHERE id = $2;
    `, [comparison.id, pendingUpdateId]);
  }

  return comparison;
}

module.exports = {
  performDeterministicComparison,
  generateAiDiffExplanation,
  compareStandardVersions
};
