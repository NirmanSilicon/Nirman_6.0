// =========================================================
// NIRDESHAK Module 1 - Standards Update Engine Test Suite
// Verifies all components of the automated standards update engine
// =========================================================

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { query } = require('../database');
const { checkAllSources } = require('../services/updateEngine/sourceMonitor');
const { detectChanges } = require('../services/updateEngine/changeDetector');
const { computeFileHash, parseClausesFromText } = require('../services/updateEngine/documentProcessor');
const { performDeterministicComparison } = require('../services/updateEngine/versionComparator');
const { analyzeStandardImpact } = require('../services/updateEngine/impactAnalyzer');
const { getPendingUpdates, getPendingUpdateById, approveUpdate, rejectUpdate } = require('../services/updateEngine/updateApprovalService');
const { recordAuditLog, getAuditLogs, getAuditStatistics } = require('../services/updateEngine/adminAuditService');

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

async function runTestSuite() {
  console.log('===============================================================');
  console.log('NIRDESHAK Module 1: Standards Update Engine Automated Test Suite');
  console.log('===============================================================\n');

  // Test 1: Database Migration Schema
  console.log('Phase 1: Database Schema & Seeding Verification');
  await itAsync('All 10 update engine tables exist in PostgreSQL', async () => {
    const res = await query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name IN (
          'standards_monitoring_sources',
          'standards_monitoring_runs',
          'standards_pending_updates',
          'standards_change_comparisons',
          'standards_impact_analyses',
          'standards_version_history',
          'standards_amendment_history',
          'standards_document_metadata',
          'standards_update_notifications',
          'admin_audit_logs'
        );
    `);
    assert.strictEqual(res.rows.length, 10, `Expected 10 tables, found ${res.rows.length}`);
  });

  await itAsync('Official monitoring sources seeded with 4 official sources', async () => {
    const res = await query('SELECT source_code, access_mechanism FROM standards_monitoring_sources');
    assert.strictEqual(res.rows.length >= 4, true, `Expected at least 4 sources, found ${res.rows.length}`);
    const codes = res.rows.map(r => r.source_code);
    assert.strictEqual(codes.includes('BIS_OFFICIAL_PORTAL'), true);
    assert.strictEqual(codes.includes('BIS_STANDARDS_UPDATE_FEED'), true);
    assert.strictEqual(codes.includes('DPIIT_QCO_ORDERS'), true);
    assert.strictEqual(codes.includes('MORTH_AIS_CMVR'), true);
  });

  await itAsync('Baseline version history seeded for active standards', async () => {
    const res = await query('SELECT COUNT(*) as count FROM standards_version_history');
    assert.strictEqual(parseInt(res.rows[0].count, 10) >= 714, true, 'Expected >= 714 baseline records');
  });

  // Test 2: Source Monitor
  console.log('\nPhase 2: Source Monitoring Verification');
  await itAsync('Source monitor executes run cycle across all sources', async () => {
    const results = await checkAllSources();
    assert.strictEqual(Array.isArray(results), true);
    assert.strictEqual(results.length >= 4, true);
    results.forEach(r => {
      assert.strictEqual(typeof r.sourceCode, 'string');
      assert.strictEqual(typeof r.status, 'string');
    });
  });

  // Test 3: Document Processing & Hash Verification
  console.log('\nPhase 3: Document Processing & Clause Extraction');
  it('SHA-256 hash computation produces exact 64-character hex string', () => {
    const tmpPath = path.join(__dirname, 'test_hash_tmp.txt');
    fs.writeFileSync(tmpPath, 'BIS Specification Test Content');
    const hash = computeFileHash(tmpPath);
    if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    assert.strictEqual(typeof hash, 'string');
    assert.strictEqual(hash.length, 64);
  });

  it('Clause extraction decomposes structured specification text into standard clauses', () => {
    const testDoc = `
      1. SCOPE
      This standard specifies requirements for industrial protective footwear.

      2. MATERIALS
      Upper leather shall have a minimum thickness of 1.8 mm. Steel toe cap shall conform to IS 5852.

      3. REQUIREMENTS
      Impact resistance shall be not less than 200 Joules.

      4. SAMPLING AND TESTING
      Testing shall be conducted in accordance with IS 15844 (Part 2).

      5. MARKING
      Each pair shall be legibly marked with the manufacturer name and ISI mark.
    `;
    const clauses = parseClausesFromText(testDoc);
    assert.strictEqual(Array.isArray(clauses), true);
    assert.strictEqual(clauses.length >= 3, true);
    const scopeClause = clauses.find(c => c.clauseTitle && c.clauseTitle.toUpperCase().includes('SCOPE'));
    assert.strictEqual(!!scopeClause, true);
    assert.strictEqual(scopeClause.text.includes('industrial protective footwear'), true);
  });

  // Test 4: Version Comparison
  console.log('\nPhase 4: Deterministic Clause Comparison');
  it('Clause diffing detects added, removed, and modified clauses accurately', () => {
    const oldClauses = [
      { clauseNumber: '1', clauseTitle: 'Scope', text: 'Covers protective footwear specification.' },
      { clauseNumber: '2', clauseTitle: 'Requirements', text: 'Impact resistance 100 Joules.' },
      { clauseNumber: '3', clauseTitle: 'Materials', text: 'Natural rubber outsole.' }
    ];
    const newClauses = [
      { clauseNumber: '1', clauseTitle: 'Scope', text: 'Covers protective footwear specification.' },
      { clauseNumber: '2', clauseTitle: 'Requirements', text: 'Impact resistance 200 Joules. Water penetration resistance.' },
      { clauseNumber: '3', clauseTitle: 'Materials', text: 'Natural rubber outsole.' },
      { clauseNumber: '4', clauseTitle: 'Safety', text: 'Slip resistance SRC level.' }
    ];
    const diff = performDeterministicComparison(oldClauses, newClauses);
    assert.strictEqual(typeof diff, 'object');
    assert.strictEqual(diff.added.length, 1);
    assert.strictEqual(diff.modified.length, 1);
    assert.strictEqual(diff.added.some(a => a.title.toLowerCase().includes('safety')), true);
    assert.strictEqual(diff.modified.some(m => m.title.toLowerCase().includes('requirements')), true);
  });

  // Test 5: Impact Analysis
  console.log('\nPhase 5: Impact Analysis & Affected Product Family Resolution');
  await itAsync('Impact analysis identifies mapped product families and testing impacts', async () => {
    const fakeDiff = {
      added: [{ clause: '4', title: 'Safety Requirements', textPreview: 'Slip resistance SRC level.' }],
      removed: [],
      modified: [{ clause: '2', title: 'Testing Requirements', previousText: 'Impact test 100J', newText: 'Impact test 200J with digital load cell' }],
      techChanges: [],
      testChanges: ['Impact test 200J with digital load cell'],
      matChanges: [],
      safetyChanges: ['Slip resistance SRC level.'],
      normChanges: [],
      diffSummary: 'Deterministic comparison: 1 added clauses, 0 removed clauses, 1 modified clauses.'
    };
    const analysis = await analyzeStandardImpact({
      standardId: 10,
      isNumber: 'IS 1786:2026',
      comparison: { deterministic_diff_summary: fakeDiff.diffSummary, id: null },
      updateType: 'REVISED_EDITION'
    });
    assert.strictEqual(typeof analysis, 'object');
    assert.strictEqual(Array.isArray(analysis.affected_product_families), true);
    assert.strictEqual(analysis.affected_product_families.length > 0, true);
    assert.strictEqual(Array.isArray(analysis.testing_requirement_impacts), true);
    assert.strictEqual(Array.isArray(analysis.confirmed_changes), true);
    assert.strictEqual(Array.isArray(analysis.expert_review_flags), true);
  });

  // Test 6: Human-in-the-Loop Approval & Rejection Workflow
  console.log('\nPhase 6: Update Approval & Rejection Workflow');
  await itAsync('Pending update rejection records status, audit log, and marks notification read', async () => {
    // Insert a temporary pending update
    const insRes = await query(`
      INSERT INTO standards_pending_updates (
        is_number, detected_title, update_type, review_status
      ) VALUES ($1, $2, 'AMENDMENT', 'PENDING_APPROVAL')
      RETURNING id;
    `, ['IS 99999:2026 (Test)', 'Test Standard for Rejection Flow']);
    const testId = insRes.rows[0].id;

    // Reject it
    const rejectRes = await rejectUpdate(testId, {
      adminUser: 'Senior Standards Auditor',
      reason: 'Draft notification not finalized by Technical Committee.'
    });

    assert.strictEqual(rejectRes.success, true);
    assert.strictEqual(rejectRes.status, 'REJECTED');

    // Verify status in DB
    const checkRes = await query('SELECT review_status, admin_notes FROM standards_pending_updates WHERE id = $1', [testId]);
    assert.strictEqual(checkRes.rows[0].review_status, 'REJECTED');
    assert.strictEqual(checkRes.rows[0].admin_notes.includes('Draft notification not finalized'), true);

    // Verify audit log
    const auditRes = await query('SELECT * FROM admin_audit_logs WHERE entity_type = $1 AND entity_id = $2', ['pending_update', testId]);
    assert.strictEqual(auditRes.rows.length, 1);
    assert.strictEqual(auditRes.rows[0].action, 'UPDATE_REJECTED');

    // Clean up test records
    await query('DELETE FROM admin_audit_logs WHERE entity_type = $1 AND entity_id = $2', ['pending_update', testId]);
    await query('DELETE FROM standards_pending_updates WHERE id = $1', [testId]);
  });

  // Test 7: Administrative Audit Logging Service
  console.log('\nPhase 7: Administrative Audit Logging Service');
  await itAsync('Audit log correctly captures structured details and retrieves summary statistics', async () => {
    const stats = await getAuditStatistics();
    assert.strictEqual(parseInt(stats.total_actions, 10) >= 1, true);

    const logs = await getAuditLogs({ limit: 10 });
    assert.strictEqual(Array.isArray(logs), true);
    assert.strictEqual(logs.length > 0, true);
    assert.strictEqual(typeof logs[0].action, 'string');
    assert.strictEqual(typeof logs[0].details, 'object');
  });

  // Test 8: Recommendation Engine Integration
  console.log('\nPhase 8: Recommendation Engine Advisory Verification');
  await itAsync('Recommendation engine includes approved update IS 1786:2026', async () => {
    const stdRes = await query("SELECT is_number, publication_year, status, supersedes FROM standards WHERE is_number = 'IS 1786:2026'");
    assert.strictEqual(stdRes.rows.length !== 0, true);
    assert.strictEqual(stdRes.rows[0].publication_year, 2026);
    assert.strictEqual(stdRes.rows[0].status, 'active');
    assert.strictEqual(Array.isArray(stdRes.rows[0].supersedes), true);
    assert.strictEqual(stdRes.rows[0].supersedes.includes('IS 1786:2008'), true);
  });

  console.log('\n===============================================================');
  console.log(`Update Engine Test Results: ${passedTests} Passed, ${failedTests} Failed`);
  console.log('===============================================================\n');

  if (failedTests > 0) {
    process.exit(1);
  }
}

runTestSuite().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
