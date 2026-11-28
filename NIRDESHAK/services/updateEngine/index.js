// =========================================================
// Nirdeshak - Automatic Standards Update Engine
// Module: services/updateEngine/index.js
// Main entrypoint exporting unified update engine capabilities
// =========================================================

const sourceMonitor = require('./sourceMonitor');
const changeDetector = require('./changeDetector');
const documentProcessor = require('./documentProcessor');
const versionComparator = require('./versionComparator');
const impactAnalyzer = require('./impactAnalyzer');
const updateApprovalService = require('./updateApprovalService');
const scheduler = require('./scheduler');
const adminAuditService = require('./adminAuditService');

module.exports = {
  // Source Monitor
  checkAllSources: sourceMonitor.checkAllSources,
  checkSingleSource: sourceMonitor.checkSingleSource,
  computeHash: sourceMonitor.computeHash,

  // Change Detector
  detectStandardChange: changeDetector.detectStandardChange,
  extractBaseStandardNumber: changeDetector.extractBaseStandardNumber,
  formatUpdateType: changeDetector.formatUpdateType,

  // Document Processor
  processStandardsDocument: documentProcessor.processStandardsDocument,
  parseClausesFromText: documentProcessor.parseClausesFromText,
  computeFileHash: documentProcessor.computeFileHash,

  // Version Comparator
  compareStandardVersions: versionComparator.compareStandardVersions,
  performDeterministicComparison: versionComparator.performDeterministicComparison,
  generateAiDiffExplanation: versionComparator.generateAiDiffExplanation,

  // Impact Analyzer
  analyzeStandardImpact: impactAnalyzer.analyzeStandardImpact,

  // Approval Service
  getPendingUpdates: updateApprovalService.getPendingUpdates,
  getPendingUpdateById: updateApprovalService.getPendingUpdateById,
  approveUpdate: updateApprovalService.approveUpdate,
  rejectUpdate: updateApprovalService.rejectUpdate,

  // Scheduler
  executeMonitoringRun: scheduler.executeMonitoringRun,
  startScheduler: scheduler.startScheduler,
  stopScheduler: scheduler.stopScheduler,
  getSchedulerStatus: scheduler.getSchedulerStatus,

  // Audit Service
  recordAuditLog: adminAuditService.recordAuditLog,
  getAuditLogs: adminAuditService.getAuditLogs,
  getAuditStatistics: adminAuditService.getAuditStatistics
};
