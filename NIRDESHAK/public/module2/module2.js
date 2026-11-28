// =========================================================
// NIRDESHAK Module 2 - Frontend UI Controller
// Manages post-tender workspace, contractors, evaluations, and reports
// =========================================================

let currentTenderId = null;
let currentTenderData = null;

document.addEventListener('DOMContentLoaded', () => {
  initTabs();
  loadDashboardStats();
  loadTendersList();
  bindFormHandlers();
});

function initTabs() {
  const tabButtons = document.querySelectorAll('.m2-tab-btn');
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      tabButtons.forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.m2-tab-content').forEach(c => c.style.display = 'none');

      btn.classList.add('active');
      const targetId = btn.getAttribute('data-tab');
      const targetContent = document.getElementById(targetId);
      if (targetContent) targetContent.style.display = 'block';

      if (targetId === 'tabComparison') loadComparisonMatrix();
      if (targetId === 'tabAudit') loadAuditLogs();
    });
  });
}

async function loadDashboardStats() {
  try {
    const res = await fetch('/api/module2/dashboard/stats');
    const json = await res.json();
    if (json.success && json.data) {
      const d = json.data;
      document.getElementById('metricTotalTenders').textContent = d.total_tenders || '0';
      document.getElementById('metricTotalContractors').textContent = d.total_contractors || '0';
      document.getElementById('metricEligible').textContent = d.eligible_contractors || '0';
      document.getElementById('metricIneligible').textContent = d.not_eligible_contractors || '0';
      document.getElementById('metricPending').textContent = d.pending_contractors || '0';
      document.getElementById('metricCriticalRisks').textContent = d.critical_risks || '0';
    }
  } catch (err) {
    console.warn('Failed to load stats:', err.message);
  }
}

async function loadTendersList(selectTenderId = null) {
  try {
    const res = await fetch('/api/module2/tenders');
    const json = await res.json();
    const select = document.getElementById('tenderSelect');
    select.innerHTML = '';

    if (!json.success || !json.data || json.data.length === 0) {
      select.innerHTML = '<option value="">No published tenders available. Upload one.</option>';
      return;
    }

    select.innerHTML = '<option value="">-- Select Active Tender Workspace --</option>';
    json.data.forEach(t => {
      const opt = document.createElement('option');
      opt.value = t.id;
      opt.textContent = `${t.tender_ref_no} — ${t.tender_title.slice(0, 50)} (${t.contractor_count || 0} Bidders)`;
      select.appendChild(opt);
    });

    select.addEventListener('change', (e) => {
      if (e.target.value) {
        selectTender(parseInt(e.target.value, 10));
      }
    });

    if (selectTenderId) {
      select.value = selectTenderId;
      selectTender(selectTenderId);
    } else if (json.data.length > 0) {
      select.value = json.data[0].id;
      selectTender(json.data[0].id);
    }
  } catch (err) {
    console.error('Error loading tenders:', err);
  }
}

async function selectTender(tenderId) {
  currentTenderId = tenderId;
  try {
    const res = await fetch(`/api/module2/tenders/${tenderId}`);
    const json = await res.json();
    if (!json.success || !json.data) return;

    currentTenderData = json.data;
    renderTenderBanner(currentTenderData);
    renderCriteriaList(currentTenderData.criteria);
    renderContractorsList(currentTenderData.contractors);
  } catch (err) {
    console.error('Error selecting tender:', err);
  }
}

function renderTenderBanner(t) {
  const banner = document.getElementById('tenderBanner');
  banner.style.display = 'block';

  document.getElementById('tbRefNo').textContent = t.tender_ref_no;
  document.getElementById('tbTitle').textContent = t.tender_title;
  document.getElementById('tbAuthority').textContent = `Authority: ${t.issuing_authority || 'N/A'} | Est. Value: ${formatCurrency(t.estimated_value)}`;

  const badge = document.getElementById('tbCriteriaBadge');
  const btnApprove = document.getElementById('btnApproveCriteria');

  if (t.criteria_approved) {
    badge.className = 'badge-eligible';
    badge.textContent = `CRITERIA APPROVED by ${t.criteria_approved_by || 'Committee'}`;
    btnApprove.style.display = 'none';
  } else {
    badge.className = 'badge-pending';
    badge.textContent = 'CRITERIA: PENDING COMMITTEE APPROVAL';
    btnApprove.style.display = 'inline-block';
    btnApprove.onclick = () => approveCriteria(t.id);
  }
}

async function approveCriteria(tenderId) {
  try {
    const res = await fetch(`/api/module2/tenders/${tenderId}/criteria/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approvedBy: 'Evaluation Committee Chairperson' })
    });
    const json = await res.json();
    if (json.success) {
      alert('Criteria checklist formally approved. Contractor evaluations may now proceed.');
      selectTender(tenderId);
    }
  } catch (err) {
    alert('Failed to approve criteria: ' + err.message);
  }
}

function renderCriteriaList(criteria = []) {
  const container = document.getElementById('criteriaContainer');
  if (!criteria || criteria.length === 0) {
    container.innerHTML = '<p style="color: #64748b;">No criteria extracted yet. Upload a tender document.</p>';
    return;
  }

  let html = `
    <table class="m2-table">
      <thead>
        <tr>
          <th>Code</th>
          <th>Category</th>
          <th>Requirement Title</th>
          <th>Threshold / Rule</th>
          <th>Mandatory</th>
          <th>Clause Ref</th>
          <th>Required Evidence</th>
        </tr>
      </thead>
      <tbody>
  `;

  criteria.forEach(c => {
    const isMandatory = c.is_mandatory;
    const badge = isMandatory
      ? '<span style="color: #dc2626; font-weight: 700;">YES</span>'
      : '<span style="color: #64748b;">NO</span>';

    html += `
      <tr>
        <td style="font-weight: 700; color: #0a3161;">${c.criterion_code || 'CRIT'}</td>
        <td style="font-size: 0.8rem; color: #475569;">${formatCat(c.criterion_category)}</td>
        <td style="font-weight: 600;">${c.title}</td>
        <td>${c.minimum_threshold ? `${c.minimum_threshold} ${c.threshold_unit || ''}` : 'Documentary'}</td>
        <td>${badge}</td>
        <td style="font-size: 0.8rem; color: #64748b;">${c.clause_reference || 'N/A'}</td>
        <td style="font-size: 0.8rem;">${c.required_evidence || c.description}</td>
      </tr>
    `;
  });

  html += '</tbody></table>';
  container.innerHTML = html;
}

function renderContractorsList(contractors = []) {
  const container = document.getElementById('contractorsContainer');
  if (!contractors || contractors.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 30px; color: #64748b;">
        <p>No contractors registered for this tender yet.</p>
        <button class="m2-btn" onclick="openModal('modalRegisterContractor')">+ Register First Contractor</button>
      </div>
    `;
    return;
  }

  let html = '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 16px;">';

  contractors.forEach(c => {
    const isEligible = c.overall_eligibility_status === 'ELIGIBLE';
    const isPending = c.overall_eligibility_status === 'PENDING_VERIFICATION';
    const badgeClass = isEligible ? 'badge-eligible' : (isPending ? 'badge-pending' : 'badge-ineligible');

    html += `
      <div style="background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
          <div>
            <div style="font-weight: 700; color: #0a3161; font-size: 1.05rem;">${c.company_name}</div>
            <div style="font-size: 0.8rem; color: #64748b; margin-top: 3px;">PAN: ${c.pan_number || 'N/A'} | GSTIN: ${c.gstin || 'N/A'}</div>
          </div>
          <span class="${badgeClass}">${c.overall_eligibility_status || 'PENDING'}</span>
        </div>

        <div style="margin: 14px 0; font-size: 0.85rem; border-top: 1px solid #e2e8f0; padding-top: 10px;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
            <span style="color: #64748b;">Risk Level:</span>
            <span class="badge-risk-${(c.overall_risk_level || 'low').toLowerCase().replace('_risk', '')}">${c.overall_risk_level || 'LOW_RISK'}</span>
          </div>
        </div>

        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          <button class="m2-btn" onclick="viewContractorDetail(${c.id})">🔍 View Findings</button>
          <button class="m2-btn m2-btn-secondary" onclick="evaluateSingleContractor(${c.id})">⚡ Evaluate</button>
          <button class="m2-btn m2-btn-secondary" onclick="downloadContractorReport(${c.id})">⬇ PDF</button>
        </div>
      </div>
    `;
  });

  html += '</div>';
  container.innerHTML = html;
}

async function evaluateSingleContractor(contractorId) {
  if (!currentTenderId) return;
  try {
    const res = await fetch(`/api/module2/tenders/${currentTenderId}/contractors/${contractorId}/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ performedBy: 'Evaluation Officer' })
    });
    const json = await res.json();
    if (json.success) {
      alert(`Evaluation completed for contractor: ${json.data.companyName}. Outcome: ${json.data.overallEligibility}`);
      selectTender(currentTenderId);
      loadDashboardStats();
    }
  } catch (err) {
    alert('Evaluation error: ' + err.message);
  }
}

async function evaluateAllContractors() {
  if (!currentTenderId) {
    alert('Please select an active tender workspace first.');
    return;
  }
  try {
    const res = await fetch(`/api/module2/tenders/${currentTenderId}/evaluate-all`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ performedBy: 'Evaluation Committee' })
    });
    const json = await res.json();
    if (json.success) {
      alert(`Completed evaluation across ${json.evaluatedCount} contractors.`);
      selectTender(currentTenderId);
      loadDashboardStats();
    }
  } catch (err) {
    alert('Error evaluating contractors: ' + err.message);
  }
}

async function loadComparisonMatrix() {
  if (!currentTenderId) return;
  const container = document.getElementById('comparisonContainer');
  container.innerHTML = '<p style="color: #64748b;">Loading comparative evaluation matrix...</p>';

  try {
    const res = await fetch(`/api/module2/tenders/${currentTenderId}/comparison`);
    const json = await res.json();
    if (!json.success || !json.data) return;

    const { contractors = [], requirementMatrix = [] } = json.data;
    if (contractors.length === 0) {
      container.innerHTML = '<p style="color: #64748b;">No contractors available for comparison.</p>';
      return;
    }

    let html = `
      <div style="overflow-x: auto;">
        <table class="m2-table">
          <thead>
            <tr>
              <th style="min-width: 200px;">Tender Requirement</th>
              <th style="min-width: 140px;">Prescribed Threshold</th>
    `;

    contractors.forEach(c => {
      const isEligible = c.overall_eligibility_status === 'ELIGIBLE';
      const badge = isEligible ? 'badge-eligible' : (c.overall_eligibility_status === 'NOT_ELIGIBLE' ? 'badge-ineligible' : 'badge-pending');
      html += `
        <th style="min-width: 220px;">
          <div>${c.company_name}</div>
          <div style="margin-top: 4px;"><span class="${badge}">${c.overall_eligibility_status}</span></div>
        </th>
      `;
    });

    html += `</tr></thead><tbody>`;

    requirementMatrix.forEach(req => {
      html += `
        <tr>
          <td>
            <div style="font-weight: 700; color: #0a3161;">${req.criterion_code}: ${req.title}</div>
            <div style="font-size: 0.75rem; color: #64748b;">${formatCat(req.criterion_category)} | ${req.is_mandatory ? 'MANDATORY' : 'OPTIONAL'}</div>
          </td>
          <td style="font-size: 0.85rem;">${req.minimum_threshold ? `${req.minimum_threshold} ${req.threshold_unit || ''}` : 'Documentary'}</td>
      `;

      req.findings.forEach(f => {
        const isComp = f.compliance_status === 'COMPLIANT';
        const color = isComp ? '#059669' : (f.compliance_status === 'NON_COMPLIANT' ? '#dc2626' : '#d97706');

        html += `
          <td>
            <div style="font-weight: 700; color: ${color}; font-size: 0.85rem;">${f.compliance_status}</div>
            <div style="font-size: 0.8rem; margin: 3px 0;">${f.value_extracted}</div>
            <div style="font-size: 0.75rem; color: #64748b;">${(f.explanation || '').slice(0, 90)}...</div>
          </td>
        `;
      });

      html += `</tr>`;
    });

    html += `</tbody></table></div>`;
    container.innerHTML = html;
  } catch (err) {
    container.innerHTML = '<p style="color: #dc2626;">Failed to load comparison matrix: ' + err.message + '</p>';
  }
}

async function viewContractorDetail(contractorId) {
  const modal = document.getElementById('modalContractorDetail');
  const body = document.getElementById('cdModalBody');
  modal.classList.add('active');
  body.innerHTML = 'Loading contractor credentials, documents, and evaluation findings...';

  try {
    const res = await fetch(`/api/module2/contractors/${contractorId}`);
    const json = await res.json();
    if (!json.success || !json.data) return;

    const c = json.data;
    document.getElementById('cdModalTitle').textContent = `${c.company_name} — Comprehensive Evaluation Detail`;

    let html = `
      <!-- Company Overview -->
      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 14px; margin-bottom: 16px;">
        <div style="display: flex; justify-content: space-between;">
          <div>
            <div style="font-size: 1.1rem; font-weight: 700; color: #0a3161;">${c.company_name}</div>
            <div style="font-size: 0.85rem; color: #64748b;">Registration/CIN: ${c.company_registration_no || 'N/A'} | PAN: ${c.pan_number || 'N/A'} | GSTIN: ${c.gstin || 'N/A'}</div>
          </div>
          <div>
            <span class="${c.overall_eligibility_status === 'ELIGIBLE' ? 'badge-eligible' : 'badge-ineligible'}">${c.overall_eligibility_status}</span>
          </div>
        </div>
      </div>

      <!-- Upload Document Form -->
      <div style="background: #ffffff; border: 1px dashed #cbd5e1; border-radius: 6px; padding: 12px; margin-bottom: 16px;">
        <div style="font-weight: 600; color: #0a3161; font-size: 0.9rem; margin-bottom: 8px;">Upload Qualification Document for Contractor</div>
        <form id="formUploadContractorDoc" onsubmit="handleContractorDocUpload(event, ${c.id})" style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
          <select name="category" required style="padding: 6px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 0.85rem;">
            <option value="AUDITED_FINANCIALS">Audited Financial Statements (Balance Sheet)</option>
            <option value="COMPLETION_CERTIFICATE">Work Completion Certificate (Client)</option>
            <option value="COMPANY_REGISTRATION">Company Registration / Incorporation Certificate</option>
            <option value="GST_REGISTRATION">GST Registration Certificate</option>
            <option value="PAN_CARD">PAN Card Copy</option>
            <option value="TURNOVER_CERTIFICATE">CA Turnover Certificate (UDIN)</option>
            <option value="SOLVENCY_CERTIFICATE">Banker Solvency Certificate</option>
            <option value="TECHNICAL_STAFF">Key Technical Personnel Schedule</option>
            <option value="EQUIPMENT_SCHEDULE">Machinery & Plant Schedule</option>
            <option value="ISO_CERTIFICATION">ISO 9001 / Quality Certification</option>
            <option value="OTHER_SUPPORTING">Other Supporting Document</option>
          </select>
          <input type="file" name="contractorDocument" accept=".pdf,.txt" required style="font-size: 0.85rem;">
          <button type="submit" class="m2-btn">Upload & Ingest</button>
        </form>
      </div>

      <!-- Evaluation Findings Table -->
      <h4 style="margin: 16px 0 8px 0; color: #0a3161;">Requirement-by-Requirement Evaluation Matrix</h4>
    `;

    if (c.evaluations && c.evaluations.length > 0) {
      html += `
        <table class="m2-table" style="margin-bottom: 16px;">
          <thead>
            <tr>
              <th>Criterion</th>
              <th>Status</th>
              <th>Contractor Value Extracted</th>
              <th>Evaluation Explanation</th>
            </tr>
          </thead>
          <tbody>
      `;
      c.evaluations.forEach(e => {
        const isC = e.compliance_status === 'COMPLIANT';
        const col = isC ? '#059669' : (e.compliance_status === 'NON_COMPLIANT' ? '#dc2626' : '#d97706');
        html += `
          <tr>
            <td style="font-weight: 600;">${e.criterion_code}: ${e.criterion_title}</td>
            <td style="font-weight: 700; color: ${col};">${e.compliance_status}</td>
            <td style="font-size: 0.85rem;">${e.contractor_value_extracted || 'N/A'}</td>
            <td style="font-size: 0.8rem; color: #475569;">${e.compliance_explanation || ''}</td>
          </tr>
        `;
      });
      html += `</tbody></table>`;
    } else {
      html += `<p style="color: #64748b;">No evaluations performed yet. Click "Evaluate" button.</p>`;
    }

    body.innerHTML = html;
  } catch (err) {
    body.innerHTML = '<p style="color: #dc2626;">Error: ' + err.message + '</p>';
  }
}

async function handleContractorDocUpload(e, contractorId) {
  e.preventDefault();
  const form = e.target;
  const formData = new FormData(form);

  try {
    const res = await fetch(`/api/module2/contractors/${contractorId}/documents`, {
      method: 'POST',
      body: formData
    });
    const json = await res.json();
    if (json.success) {
      alert('Document uploaded and credentials successfully extracted!');
      viewContractorDetail(contractorId);
      selectTender(currentTenderId);
    }
  } catch (err) {
    alert('Upload error: ' + err.message);
  }
}

async function loadAuditLogs() {
  if (!currentTenderId) return;
  const container = document.getElementById('auditContainer');
  container.innerHTML = 'Loading audit logs...';

  try {
    const res = await fetch(`/api/module2/tenders/${currentTenderId}/audit-logs`);
    const json = await res.json();
    if (!json.success || !json.data || json.data.length === 0) {
      container.innerHTML = '<p style="color: #64748b;">No audit entries recorded for this tender yet.</p>';
      return;
    }

    let html = `
      <table class="m2-table">
        <thead>
          <tr>
            <th>Timestamp</th>
            <th>Action</th>
            <th>Entity Type</th>
            <th>Actor</th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
    `;

    json.data.forEach(log => {
      html += `
        <tr>
          <td style="font-size: 0.8rem; color: #64748b;">${new Date(log.created_at).toLocaleString('en-IN')}</td>
          <td style="font-weight: 700; color: #0a3161;">${log.action}</td>
          <td style="font-size: 0.85rem;">${log.entity_type}</td>
          <td style="font-size: 0.85rem;">${log.performed_by}</td>
          <td style="font-size: 0.8rem; color: #475569;">${JSON.stringify(log.details)}</td>
        </tr>
      `;
    });

    html += `</tbody></table>`;
    container.innerHTML = html;
  } catch (err) {
    container.innerHTML = '<p style="color: #dc2626;">Failed to load audit logs.</p>';
  }
}

function bindFormHandlers() {
  // Upload Tender Form
  const formTender = document.getElementById('formUploadTender');
  if (formTender) {
    formTender.addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData(formTender);
      try {
        const res = await fetch('/api/module2/tenders/upload', {
          method: 'POST',
          body: formData
        });
        const json = await res.json();
        if (json.success) {
          alert(`Tender document uploaded! Extracted ${json.data.extractedRequirements.criteria.length} eligibility criteria.`);
          closeModal('modalUploadTender');
          loadTendersList(json.tenderId);
          loadDashboardStats();
        } else {
          alert('Error: ' + json.error);
        }
      } catch (err) {
        alert('Upload failed: ' + err.message);
      }
    });
  }

  // Register Contractor Form
  const formContractor = document.getElementById('formRegisterContractor');
  if (formContractor) {
    formContractor.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!currentTenderId) {
        alert('Please select an active tender workspace first.');
        return;
      }
      const formData = new FormData(formContractor);
      const payload = {
        companyName: formData.get('companyName'),
        companyRegistrationNo: formData.get('companyRegistrationNo'),
        panNumber: formData.get('panNumber'),
        gstin: formData.get('gstin')
      };

      try {
        const res = await fetch(`/api/module2/tenders/${currentTenderId}/contractors`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const json = await res.json();
        if (json.success) {
          alert('Contractor profile registered successfully.');
          closeModal('modalRegisterContractor');
          selectTender(currentTenderId);
          loadDashboardStats();
        } else {
          alert('Error: ' + json.error);
        }
      } catch (err) {
        alert('Failed to register contractor: ' + err.message);
      }
    });
  }

  const btnNewTender = document.getElementById('btnOpenNewTenderModal');
  if (btnNewTender) btnNewTender.onclick = () => openModal('modalUploadTender');

  const btnNewContractor = document.getElementById('btnOpenNewContractorModal');
  if (btnNewContractor) btnNewContractor.onclick = () => openModal('modalRegisterContractor');

  const btnEvalAll = document.getElementById('btnEvaluateAll');
  if (btnEvalAll) btnEvalAll.onclick = () => evaluateAllContractors();
}

function downloadPdfReport(reportType) {
  if (!currentTenderId) {
    alert('Please select an active tender workspace first.');
    return;
  }
  window.open(`/api/module2/tenders/${currentTenderId}/reports/${reportType}`, '_blank');
}

function downloadContractorReport(contractorId) {
  if (!currentTenderId) return;
  window.open(`/api/module2/tenders/${currentTenderId}/reports/CONTRACTOR_WISE_EVALUATION_REPORT?contractorId=${contractorId}`, '_blank');
}

function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('active');
}

function formatCurrency(val) {
  if (!val) return 'Not Specified';
  const num = Number(val);
  if (num >= 10000000) return `Rs. ${(num / 10000000).toFixed(2)} Cr`;
  if (num >= 100000) return `Rs. ${(num / 100000).toFixed(2)} Lakhs`;
  return `Rs. ${num.toLocaleString('en-IN')}`;
}

function formatCat(cat) {
  const map = {
    LEGAL_ELIGIBILITY: 'Legal Eligibility',
    TECHNICAL_QUALIFICATION: 'Technical Qualification',
    PREVIOUS_EXPERIENCE: 'Work Experience',
    FINANCIAL_CAPACITY: 'Financial Capacity',
    MANDATORY_REGISTRATION: 'Mandatory Registration',
    CERTIFICATIONS_LICENCES: 'Certifications & Licences',
    TENDER_SPECIFIC_CONDITIONS: 'Tender-Specific Conditions'
  };
  return map[cat] || cat;
}
