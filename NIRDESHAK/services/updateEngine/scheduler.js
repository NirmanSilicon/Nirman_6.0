// =========================================================
// Nirdeshak - Standards Update Scheduler
// Module: services/updateEngine/scheduler.js
//
// Responsibilities:
// - Automatic background scheduling using node-cron
// - Concurrency protection: guarantees no overlapping execution
// - Orchestrates end-to-end pipeline:
//   Source Monitor -> Change Detector -> Document Processor ->
//   Version Comparator -> Impact Analyzer -> Pending Updates Queue
// - Manual execution trigger via Administrator Console
// - Health status reporting and safe restart handling
// =========================================================

const cron = require('node-cron');
const { query } = require('../../database');
const { checkAllSources } = require('./sourceMonitor');
const { detectStandardChange } = require('./changeDetector');
const { processStandardsDocument } = require('./documentProcessor');
const { compareStandardVersions } = require('./versionComparator');
const { analyzeStandardImpact } = require('./impactAnalyzer');
const { recordAuditLog } = require('./adminAuditService');

let scheduledTask = null;
let isJobRunning = false;
let currentCronExpression = process.env.STANDARDS_MONITOR_CRON || '0 */6 * * *'; // Default: every 6 hours
let lastRunTimestamp = null;
let nextRunTimestamp = null;

/**
 * Orchestrates an end-to-end monitoring and change detection run.
 *
 * @param {Object} [options={}]
 * @param {string} [options.runType='SCHEDULED'] 'SCHEDULED' | 'MANUAL'
 * @param {string} [options.triggeredBy='System Scheduler']
 * @param {Array<Object>} [options.candidateOverrides] Optional candidates for testing/manual ingestion
 * @returns {Promise<Object>} Execution summary
 */
async function executeMonitoringRun(options = {}) {
  if (isJobRunning) {
    return {
      status: 'SKIPPED',
      message: 'A standards monitoring cycle is currently in progress. Overlapping run avoided.',
      startedAt: lastRunTimestamp
    };
  }

  isJobRunning = true;
  const runType = options.runType || 'SCHEDULED';
  const triggeredBy = options.triggeredBy || 'System Scheduler';
  const startTime = new Date();
  lastRunTimestamp = startTime;

  let runId = null;
  const runLogs = [];
  let itemsDetected = 0;
  let updatesPending = 0;

  try {
    // 1. Initialize run record
    const runRes = await query(`
      INSERT INTO standards_monitoring_runs (
        run_type,
        status,
        started_at,
        logs
      ) VALUES ($1, 'RUNNING', $2, '[]'::jsonb)
      RETURNING id;
    `, [runType, startTime]);
    runId = runRes.rows[0].id;

    runLogs.push({ time: startTime, message: `Standards monitoring cycle #${runId} started (${runType} trigger).` });

    // 2. Poll official sources
    const sourceResults = await checkAllSources();
    runLogs.push({ time: new Date(), message: `Polled ${sourceResults.length} official monitoring sources.` });

    // Collect candidates from official sources or explicit overrides (for testing/advisories)
    let candidatesToEvaluate = [];
    if (Array.isArray(options.candidateOverrides) && options.candidateOverrides.length > 0) {
      candidatesToEvaluate = options.candidateOverrides;
    } else {
      sourceResults.forEach(s => {
        if (Array.isArray(s.items)) {
          candidatesToEvaluate.push(...s.items);
        }
      });
    }

    itemsDetected = candidatesToEvaluate.length;
    runLogs.push({ time: new Date(), message: `Discovered ${itemsDetected} standard candidates for evaluation.` });

    // 3. Evaluate each candidate through change detection pipeline
    for (const candidate of candidatesToEvaluate) {
      const changeResult = await detectStandardChange(candidate, runId);
      if (!changeResult || changeResult.isDuplicate) {
        continue;
      }

      updatesPending++;
      runLogs.push({
        time: new Date(),
        message: `Detected ${changeResult.updateType} for ${changeResult.isNumber}. Queued pending update #${changeResult.pendingUpdateId}.`
      });

      // 4. Process document content if available
      let docResult = null;
      if (candidate.rawText || candidate.filePath) {
        docResult = await processStandardsDocument({
          filePath: candidate.filePath,
          isNumber: changeResult.isNumber,
          standardId: changeResult.standardId,
          rawText: candidate.rawText
        });
      }

      // 5. Version Comparison
      let comparisonResult = null;
      if (docResult || candidate.previousClauses || candidate.newClauses) {
        comparisonResult = await compareStandardVersions({
          pendingUpdateId: changeResult.pendingUpdateId,
          standardId: changeResult.standardId,
          isNumber: changeResult.isNumber,
          previousText: candidate.previousText,
          newText: candidate.newText || (docResult ? docResult.rawText : null),
          previousClauses: candidate.previousClauses || [],
          newClauses: candidate.newClauses || (docResult ? docResult.clauses : [])
        });
      }

      // 6. Impact Analysis
      await analyzeStandardImpact({
        pendingUpdateId: changeResult.pendingUpdateId,
        standardId: changeResult.standardId,
        isNumber: changeResult.isNumber,
        comparison: comparisonResult,
        updateType: changeResult.updateType
      });
    }

    const completedTime = new Date();
    runLogs.push({ time: completedTime, message: `Completed monitoring run. ${updatesPending} updates queued for administrative review.` });

    // 7. Update run record
    await query(`
      UPDATE standards_monitoring_runs
      SET
        status = 'COMPLETED',
        completed_at = $1,
        items_detected = $2,
        updates_pending = $3,
        logs = $4::jsonb
      WHERE id = $5;
    `, [completedTime, itemsDetected, updatesPending, JSON.stringify(runLogs), runId]);

    // Record in audit log
    await recordAuditLog({
      action: 'MONITORING_RUN',
      entityType: 'monitoring_run',
      entityId: runId,
      performedBy: triggeredBy,
      details: {
        runType,
        itemsDetected,
        updatesPending,
        durationMs: completedTime - startTime
      }
    });

    return {
      status: 'COMPLETED',
      runId,
      itemsDetected,
      updatesPending,
      startedAt: startTime,
      completedAt: completedTime
    };

  } catch (err) {
    const errorTime = new Date();
    runLogs.push({ time: errorTime, error: err.message });

    if (runId) {
      await query(`
        UPDATE standards_monitoring_runs
        SET
          status = 'FAILED',
          completed_at = $1,
          error_message = $2,
          logs = $3::jsonb
        WHERE id = $4;
      `, [errorTime, err.message, JSON.stringify(runLogs), runId]);
    }

    throw err;
  } finally {
    isJobRunning = false;
  }
}

/**
 * Initializes and starts the background node-cron scheduler.
 *
 * @param {string} [cronExpr] Optional cron expression override
 */
function startScheduler(cronExpr) {
  if (cronExpr) {
    currentCronExpression = cronExpr;
  }

  if (scheduledTask) {
    scheduledTask.stop();
  }

  if (!cron.validate(currentCronExpression)) {
    console.error(`[Scheduler]: Invalid cron expression: "${currentCronExpression}". Reverting to default.`);
    currentCronExpression = '0 */6 * * *';
  }

  scheduledTask = cron.schedule(currentCronExpression, async () => {
    console.log(`[Scheduler]: Automatic standards update check triggered (${new Date().toISOString()})...`);
    try {
      await executeMonitoringRun({ runType: 'SCHEDULED', triggeredBy: 'Automatic Scheduler' });
    } catch (err) {
      console.error('[Scheduler]: Scheduled standards check error:', err.message);
    }
  });

  console.log(`[Scheduler]: Automatic Standards Update Engine scheduler active (Cron: "${currentCronExpression}").`);
}

/**
 * Stops the active scheduler.
 */
function stopScheduler() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
    console.log('[Scheduler]: Automatic Standards Update Engine scheduler stopped.');
  }
}

/**
 * Returns the current live status of the scheduler.
 */
function getSchedulerStatus() {
  return {
    isActive: !!scheduledTask,
    isRunning: isJobRunning,
    cronExpression: currentCronExpression,
    lastRunTimestamp,
    nextRunTimestamp
  };
}

module.exports = {
  executeMonitoringRun,
  startScheduler,
  stopScheduler,
  getSchedulerStatus
};
