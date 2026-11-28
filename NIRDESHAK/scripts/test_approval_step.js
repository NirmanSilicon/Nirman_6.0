const { approveUpdate } = require('../services/updateEngine/updateApprovalService');
const { query } = require('../database');

async function testApproval() {
  console.log('Testing approveUpdate for pending update ID 1...');
  const res = await approveUpdate(1, {
    adminUser: 'Quality Director (BIS Integration)',
    notes: 'Approved verification test: IS 1786 revised edition update.'
  });
  console.log('Approval Result:', res);

  // Check the updated standard
  const stdRes = await query("SELECT id, is_number, version, publication_year, status, supersedes FROM standards WHERE is_number = 'IS 1786:2026'");
  console.log('Updated standard in DB:', stdRes.rows);

  // Check version history
  const histRes = await query("SELECT * FROM standards_version_history WHERE standard_id = $1 ORDER BY id DESC LIMIT 2", [res.standardId]);
  console.log('Version history records:', histRes.rows);

  // Check audit log
  const auditRes = await query("SELECT * FROM admin_audit_logs WHERE action = 'UPDATE_APPROVED' ORDER BY id DESC LIMIT 1");
  console.log('Audit log record:', auditRes.rows);
}

testApproval().catch(err => {
  console.error('Test approval failed:', err);
  process.exit(1);
});
