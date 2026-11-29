// =========================================================
// Nirdeshak - Standards Impact Analyzer
// Module: services/updateEngine/impactAnalyzer.js
//
// Responsibilities:
// - Cross-references standard revisions with the NIRDESHAK product catalogue
// - Identifies mapped products that require recommendation updates
// - Evaluates impacts on testing requirements, normative codes, and QCO mandates
// - Grounded Gemini layer: explains procurement implications
// - Tri-part categorization: Confirmed Changes vs AI Interpretations vs Expert Review Flags
// - Records structured findings in standards_impact_analyses
// =========================================================

const { GoogleGenerativeAI } = require('@google/generative-ai');
const { query } = require('../../database');

/**
 * Evaluates the procurement and catalogue impact of a standards update.
 *
 * @param {Object} options
 * @param {number} options.pendingUpdateId
 * @param {number} [options.standardId]
 * @param {string} options.isNumber
 * @param {Object} [options.comparison] Output of versionComparator
 * @param {string} [options.updateType]
 * @returns {Promise<Object>} Impact analysis record
 */
async function analyzeStandardImpact(options) {
  const { pendingUpdateId, standardId, isNumber, comparison, updateType = 'REVISED_EDITION' } = options;

  // 1. Identify all product families mapped to this standard
  let affectedProducts = [];
  if (standardId) {
    const prodRes = await query(`
      SELECT
        pf.id as product_id,
        pf.family_code,
        pf.canonical_name,
        pf.division_council,
        psm.relationship_type,
        psm.confidence_score
      FROM product_standard_mappings psm
      JOIN product_families pf ON psm.product_family_id = pf.id
      WHERE psm.standard_id = $1
      ORDER BY psm.relationship_type = 'primary_specification' DESC, pf.id ASC;
    `, [standardId]);
    affectedProducts = prodRes.rows;
  } else {
    // If standard not yet in database, look up by IS number base
    const baseNumber = String(isNumber).split(':')[0].trim();
    const prodRes = await query(`
      SELECT
        pf.id as product_id,
        pf.family_code,
        pf.canonical_name,
        pf.division_council,
        psm.relationship_type,
        psm.confidence_score
      FROM product_standard_mappings psm
      JOIN product_families pf ON psm.product_family_id = pf.id
      JOIN standards s ON psm.standard_id = s.id
      WHERE s.is_number LIKE $1 || '%'
      ORDER BY pf.id ASC;
    `, [baseNumber]);
    affectedProducts = prodRes.rows;
  }

  // 2. Identify existing QCO regulatory status
  let qcoDetails = null;
  if (standardId) {
    const qcoRes = await query(`
      SELECT
        ro.qco_name,
        ro.gazette_no,
        srl.is_mandatory,
        srl.scheme
      FROM standard_regulatory_links srl
      JOIN regulatory_orders ro ON srl.regulatory_order_id = ro.id
      WHERE srl.standard_id = $1
      LIMIT 1;
    `, [standardId]);
    qcoDetails = qcoRes.rows[0] || null;
  }

  // 3. Compile deterministic impacts
  const confirmedChanges = [];
  const expertReviewFlags = [];
  const testingImpacts = [];
  const normativeImpacts = [];
  const qcoImpacts = [];
  const outdatedRecs = [];

  if (updateType === 'WITHDRAWN') {
    confirmedChanges.push(`Standard ${isNumber} officially marked withdrawn.`);
    expertReviewFlags.push(`CRITICAL: All ${affectedProducts.length} mapped products require immediate re-mapping or withdrawal advisory in pre-tender specifications.`);
    outdatedRecs.push(`All current recommendations citing ${isNumber} must display Withdrawn status warnings.`);
  } else if (updateType === 'SUPERSEDED') {
    confirmedChanges.push(`Standard ${isNumber} superseded by a newer edition or replacement specification.`);
    expertReviewFlags.push(`Tender specifications must transition from ${isNumber} to the superseding standard citation.`);
  } else if (updateType === 'REVISED_EDITION') {
    confirmedChanges.push(`Revised edition published superseding previous edition of ${isNumber}.`);
    outdatedRecs.push(`Pre-tender advisory reports citing older edition will require edition year update upon approval.`);
    if (affectedProducts.some(p => p.relationship_type === 'primary_specification')) {
      expertReviewFlags.push(`Primary specification updated for ${affectedProducts.filter(p => p.relationship_type === 'primary_specification').length} product families.`);
    }
  }

  if (comparison) {
    if (comparison.testing_method_changes && comparison.testing_method_changes.length > 0) {
      testingImpacts.push(...comparison.testing_method_changes);
      expertReviewFlags.push('Testing protocols updated: Verify vendor testing lab accreditation aligns with revised test clauses.');
    }
    if (comparison.normative_reference_changes && comparison.normative_reference_changes.length > 0) {
      normativeImpacts.push(...comparison.normative_reference_changes);
    }
  }

  if (qcoDetails && qcoDetails.is_mandatory) {
    qcoImpacts.push(`Mandatory under ${qcoDetails.qco_name} (${qcoDetails.gazette_no}). Note: Statutory QCO transition period applies as per Ministry gazette.`);
    expertReviewFlags.push(`Statutory Quality Control Order applies: Ensure tender document enforces Scheme-I certification under the revised standard.`);
  }

  // 4. Grounded AI Interpretation via Gemini
  const aiInterpretations = await generateAiImpactSummary({
    isNumber,
    updateType,
    affectedCount: affectedProducts.length,
    affectedSample: affectedProducts.slice(0, 5),
    confirmedChanges,
    testingImpacts,
    qcoImpacts
  });

  const summary = `Impact Analysis for ${isNumber}: Affects ${affectedProducts.length} product family catalogues. ${confirmedChanges.join(' ')}`;

  // 5. Store in standards_impact_analyses
  const insertRes = await query(`
    INSERT INTO standards_impact_analyses (
      pending_update_id,
      standard_id,
      is_number,
      summary_of_changes,
      affected_product_families,
      outdated_recommendations,
      testing_requirement_impacts,
      normative_reference_impacts,
      qco_certification_impacts,
      confirmed_changes,
      ai_interpretations,
      expert_review_flags
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
    RETURNING *;
  `, [
    pendingUpdateId || null,
    standardId || null,
    isNumber,
    summary,
    JSON.stringify(affectedProducts),
    JSON.stringify(outdatedRecs),
    JSON.stringify(testingImpacts),
    JSON.stringify(normativeImpacts),
    JSON.stringify(qcoImpacts),
    JSON.stringify(confirmedChanges),
    JSON.stringify(aiInterpretations),
    JSON.stringify(expertReviewFlags)
  ]);

  const impactAnalysis = insertRes.rows[0];

  if (pendingUpdateId) {
    await query(`
      UPDATE standards_pending_updates
      SET impact_analysis_id = $1
      WHERE id = $2;
    `, [impactAnalysis.id, pendingUpdateId]);
  }

  return impactAnalysis;
}

/**
 * Generates AI interpretations of procurement impact.
 */
async function generateAiImpactSummary(data) {
  const rawKey = process.env.GEMINI_API_KEY || '';
  const apiKey = rawKey.trim().replace(/^["']|["']$/g, '');

  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return [
      `Automated assessment: ${data.affectedCount} product families reference ${data.isNumber}.`,
      'Recommendation: Update tender specification citations upon formal administrative verification.',
      'Quality assurance: Confirm suppliers have validated compliance against revised criteria.'
    ];
  }

  const prompt = `You are a procurement advisory AI assessing the impact of a Bureau of Indian Standards revision.
Standard: ${data.isNumber}
Update Type: ${data.updateType}
Mapped Products Count: ${data.affectedCount}
Sample Products: ${JSON.stringify(data.affectedSample)}
Confirmed Changes: ${JSON.stringify(data.confirmedChanges)}
Testing Impacts: ${JSON.stringify(data.testingImpacts)}
QCO Status: ${JSON.stringify(data.qcoImpacts)}

Provide 3 concise, factual bullet points analyzing the practical procurement impact on government tenders:
1. Impact on existing tender specifications and evaluation criteria.
2. Impact on vendor testing, sampling, and proof of compliance.
3. Statutory/certification implications.
Output strictly as a valid JSON array of 3 strings.`;

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const primaryModel = process.env.GEMINI_MODEL || 'gemini-flash-latest';
    const model = genAI.getGenerativeModel({ model: primaryModel });
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const cleaned = text.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed)) return parsed;
  } catch (err) {
    console.warn(`[ImpactAnalyzer]: Gemini API interpretation fallback (${err.message}).`);
  }

  return [
    `Procurement impact: ${data.affectedCount} catalogued product families cite ${data.isNumber}.`,
    'Tender specification update: Tenders referencing earlier editions should transition to the revised edition once approved.',
    'Vendor compliance: Verify that bidders provide test certificates matching the revised testing criteria.'
  ];
}

module.exports = {
  analyzeStandardImpact
};
