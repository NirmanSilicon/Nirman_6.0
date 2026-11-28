// =========================================================
// Nirdeshak - Admin Console Controller
// File: admin.js
// Handles: Dynamic metrics, pending updates queue, modal views,
// approval/rejection workflows, and manual monitoring triggers.
// =========================================================

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

let activePendingUpdates = [];
let currentSelectedUpdate = null;

document.addEventListener('DOMContentLoaded', () => {
  initAdminDashboard();
});

function initAdminDashboard() {
  loadDashboardData();

  const runBtn = document.getElementById('runCheckNowBtn');
  if (runBtn) {
    runBtn.addEventListener('click', handleRunCheckNow);
  }

  const refreshBtn = document.getElementById('refreshAdminBtn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      showAlert('Refreshing dashboard data...', 'info');
      loadDashboardData();
    });
  }

  const filterSelect = document.getElementById('updateTypeFilter');
  if (filterSelect) {
    filterSelect.addEventListener('change', () => {
      renderPendingUpdates(filterSelect.value);
    });
  }

  const closeModalBtn = document.getElementById('closeModalBtn');
  if (closeModalBtn) {
    closeModalBtn.addEventListener('click', closeModal);
  }

  const modalApproveBtn = document.getElementById('modalApproveBtn');
  if (modalApproveBtn) {
    modalApproveBtn.addEventListener('click', () => {
      if (currentSelectedUpdate) {
        handleApproveUpdate(currentSelectedUpdate.id);
      }
    });
  }

  const modalRejectBtn = document.getElementById('modalRejectBtn');
  if (modalRejectBtn) {
    modalRejectBtn.addEventListener('click', () => {
      if (currentSelectedUpdate) {
        handleRejectUpdate(currentSelectedUpdate.id);
      }
    });
  }
}

async function loadDashboardData() {
  try {
    // 1. Load Status & Metrics
    const statusRes = await fetch('/api/admin/updates/status');
    if (statusRes.ok) {
      const data = await statusRes.json();
      renderStatusMetrics(data);
    }

    // 2. Load Pending Updates
    const pendingRes = await fetch('/api/admin/updates/pending');
    if (pendingRes.ok) {
      const data = await pendingRes.json();
      activePendingUpdates = data.updates || [];
      renderPendingUpdates();
    }

    // 3. Load Audit Logs
    const logsRes = await fetch('/api/admin/audit-logs?limit=20');
    if (logsRes.ok) {
      const data = await logsRes.json();
      renderAuditLogs(data.logs || []);
    }
  } catch (err) {
    showAlert('Error loading administrative data: ' + err.message, 'error');
  }
}

function renderStatusMetrics(data) {
  const stats = data.statistics || {};
  const scheduler = data.scheduler || {};

  const pendingEl = document.getElementById('metricPendingCount');
  if (pendingEl) pendingEl.textContent = stats.pending_count || '0';

  const totalEl = document.getElementById('metricTotalStandards');
  if (totalEl) totalEl.textContent = stats.total_standards || '714';

  const sourcesEl = document.getElementById('metricSourcesCount');
  if (sourcesEl) sourcesEl.textContent = (data.sources && data.sources.length) || '4';

  const schedStatusEl = document.getElementById('metricSchedulerStatus');
  if (schedStatusEl) {
    schedStatusEl.textContent = scheduler.isActive ? 'Active' : 'Idle';
    schedStatusEl.style.color = scheduler.isActive ? '#059669' : '#64748b';
  }

  const schedCronEl = document.getElementById('metricSchedulerCron');
  if (schedCronEl) {
    schedCronEl.textContent = `Cron: ${scheduler.cronExpression || '0 */6 * * *'}`;
  }

  const lastRunEl = document.getElementById('metricLastRun');
  if (lastRunEl) {
    if (stats.last_monitoring_time) {
      const d = new Date(stats.last_monitoring_time);
      lastRunEl.textContent = d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else {
      lastRunEl.textContent = 'None recorded';
    }
  }

  // Render sources table
  const sourcesBody = document.getElementById('monitoringSourcesTableBody');
  if (sourcesBody && Array.isArray(data.sources)) {
    if (data.sources.length === 0) {
      sourcesBody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: #64748b;">No sources configured.</td></tr>`;
    } else {
      sourcesBody.innerHTML = data.sources.map(s => {
        const statusBadge = s.last_status === 'SUCCESS'
          ? `<span style="color: #059669; font-weight: 700;">&#10003; Healthy</span>`
          : (s.last_status === 'AUTH_REQUIRED'
            ? `<span style="color: #d97706; font-weight: 700;">&#9888; Auth Required</span>`
            : `<span style="color: #64748b; font-weight: 600;">${escapeHtml(s.last_status || 'Idle')}</span>`);

        const lastCheck = s.last_checked_at
          ? new Date(s.last_checked_at).toLocaleTimeString()
          : 'Pending';

        return `
          <tr>
            <td style="font-weight: 600; color: #0a3161;">${escapeHtml(s.source_name)}</td>
            <td><code>${escapeHtml(s.access_mechanism)}</code></td>
            <td style="max-width: 320px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
              <a href="${escapeHtml(s.source_url)}" target="_blank" rel="noopener noreferrer" style="color: #0369a1; text-decoration: none;">
                ${escapeHtml(s.source_url)}
              </a>
            </td>
            <td>${lastCheck}</td>
            <td>${statusBadge}</td>
          </tr>
        `;
      }).join('');
    }
  }
}

function renderPendingUpdates(filterType = '') {
  const tbody = document.getElementById('pendingUpdatesTableBody');
  if (!tbody) return;

  const filtered = filterType
    ? activePendingUpdates.filter(u => u.update_type === filterType)
    : activePendingUpdates;

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align: center; color: #64748b; padding: 30px;">
          &#10003; All detected standards updates have been reviewed. Queue is clear.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered.map(u => {
    const badgeClass = getBadgeClassForUpdate(u.update_type);
    const affectedCount = u.affected_products_count !== undefined ? u.affected_products_count : '0';
    const detectedAt = u.created_at ? new Date(u.created_at).toLocaleDateString() : 'Recent';

    return `
      <tr>
        <td style="font-weight: 700; color: #0a3161;">${escapeHtml(u.is_number)}</td>
        <td style="max-width: 300px; font-weight: 500;">${escapeHtml(u.detected_title)}</td>
        <td><span class="badge-update-type ${badgeClass}">${formatUpdateType(u.update_type)}</span></td>
        <td>${escapeHtml(u.detected_edition || (u.detected_publication_year ? `Year ${u.detected_publication_year}` : 'N/A'))}</td>
        <td><strong>${affectedCount}</strong> products</td>
        <td>${detectedAt}</td>
        <td style="text-align: right; white-space: nowrap;">
          <button type="button" class="btn-action-view" data-id="${u.id}">View Details</button>
          <button type="button" class="btn-action-approve" data-id="${u.id}">Approve</button>
          <button type="button" class="btn-action-reject" data-id="${u.id}">Reject</button>
        </td>
      </tr>
    `;
  }).join('');

  // Bind actions
  tbody.querySelectorAll('.btn-action-view').forEach(b => {
    b.addEventListener('click', () => openUpdateModal(parseInt(b.dataset.id, 10)));
  });
  tbody.querySelectorAll('.btn-action-approve').forEach(b => {
    b.addEventListener('click', () => handleApproveUpdate(parseInt(b.dataset.id, 10)));
  });
  tbody.querySelectorAll('.btn-action-reject').forEach(b => {
    b.addEventListener('click', () => handleRejectUpdate(parseInt(b.dataset.id, 10)));
  });
}

function renderAuditLogs(logs) {
  const tbody = document.getElementById('auditLogsTableBody');
  if (!tbody) return;

  if (logs.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: #64748b; padding: 20px;">No audit records available.</td></tr>`;
    return;
  }

  tbody.innerHTML = logs.map(l => {
    const time = l.created_at ? new Date(l.created_at).toLocaleString() : '';
    let detailsSummary = '';
    if (l.details) {
      if (typeof l.details === 'string') detailsSummary = l.details;
      else if (l.details.isNumber) detailsSummary = `${l.details.isNumber} &bull; ${l.details.updateType || ''} &bull; ${l.details.adminNotes || ''}`;
      else detailsSummary = JSON.stringify(l.details).slice(0, 100);
    }

    return `
      <tr>
        <td style="white-space: nowrap; font-size: 12px; color: #64748b;">${time}</td>
        <td style="font-weight: 700; color: #0a3161;">${escapeHtml(l.action)}</td>
        <td><code>${escapeHtml(l.entity_type)}</code></td>
        <td>${escapeHtml(l.performed_by || 'Admin')}</td>
        <td style="max-width: 400px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(detailsSummary)}</td>
      </tr>
    `;
  }).join('');
}

async function handleRunCheckNow() {
  const btn = document.getElementById('runCheckNowBtn');
  const txt = document.getElementById('runCheckBtnText');

  if (btn) btn.disabled = true;
  if (txt) txt.textContent = 'Polling Official BIS Sources...';

  try {
    const res = await fetch('/api/admin/updates/run-now', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminUser: 'Administrator (Web Console)' })
    });

    const data = await res.json();
    if (data.success) {
      const r = data.result || {};
      showAlert(`Monitoring cycle completed successfully. Discovered: ${r.itemsDetected || 0} candidates, Queued: ${r.updatesPending || 0} pending updates.`, 'success');
      loadDashboardData();
    } else {
      showAlert('Monitoring check encountered an error: ' + data.error, 'error');
    }
  } catch (err) {
    showAlert('Failed to contact monitoring service: ' + err.message, 'error');
  } finally {
    if (btn) btn.disabled = false;
    if (txt) txt.textContent = '▶ Run Update Check Now';
  }
}

async function openUpdateModal(id) {
  try {
    const res = await fetch(`/api/admin/updates/${id}`);
    if (!res.ok) throw new Error('Update not found');
    const data = await res.json();
    const update = data.update;
    currentSelectedUpdate = update;

    const modal = document.getElementById('updateDetailModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalBadge = document.getElementById('modalBadge');
    const modalBody = document.getElementById('modalBodyContent');

    if (modalTitle) modalTitle.textContent = `${update.is_number} — ${update.detected_title}`;
    if (modalBadge) {
      modalBadge.className = `badge-update-type ${getBadgeClassForUpdate(update.update_type)}`;
      modalBadge.textContent = formatUpdateType(update.update_type);
    }

    const comp = update.comparison || {};
    const imp = update.impactAnalysis || {};

    const addedList = Array.isArray(comp.added_clauses) ? comp.added_clauses : [];
    const moddedList = Array.isArray(comp.modified_clauses) ? comp.modified_clauses : [];
    const removedList = Array.isArray(comp.removed_clauses) ? comp.removed_clauses : [];
    const productsList = Array.isArray(imp.affected_product_families) ? imp.affected_product_families : [];
    const aiInterps = Array.isArray(imp.ai_interpretations) ? imp.ai_interpretations : [];
    const reviewFlags = Array.isArray(imp.expert_review_flags) ? imp.expert_review_flags : [];

    if (modalBody) {
      modalBody.innerHTML = `
        <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 12px 16px; margin-bottom: 16px;">
          <h4 style="margin: 0 0 8px 0; color: #0a3161; font-size: 14px;">Metadata Verification</h4>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 13px;">
            <div><strong>Detected Standard:</strong> ${escapeHtml(update.is_number)}</div>
            <div><strong>Detected Edition/Year:</strong> ${escapeHtml(update.detected_edition || `Year ${update.detected_publication_year}`)}</div>
            <div><strong>Active Database Status:</strong> ${escapeHtml(update.existing_status || 'New Standard')}</div>
            <div><strong>Supersedes:</strong> ${escapeHtml(update.supersedes_is_number || 'None')}</div>
          </div>
        </div>

        <div style="margin-bottom: 16px;">
          <h4 style="margin: 0 0 6px 0; color: #0a3161; font-size: 14px;">Deterministic Clause Comparison</h4>
          <p style="margin: 0 0 8px 0; color: #475569;">${escapeHtml(comp.deterministic_diff_summary || 'Clause-level comparison completed.')}</p>
          <div style="display: flex; gap: 12px; margin-bottom: 8px;">
            <span style="color: #059669; font-weight: 700;">+ ${addedList.length} Added Clauses</span>
            <span style="color: #0369a1; font-weight: 700;">&bull; ${moddedList.length} Modified Clauses</span>
            <span style="color: #dc2626; font-weight: 700;">- ${removedList.length} Removed Clauses</span>
          </div>
        </div>

        <div style="background: #eef2f6; border-left: 4px solid #0a3161; padding: 12px 14px; border-radius: 4px; margin-bottom: 16px;">
          <h4 style="margin: 0 0 6px 0; color: #0a3161; font-size: 13.5px;">Grounded AI Technical Explanation (Gemini)</h4>
          <p style="margin: 0; color: #1e293b; font-size: 13px; line-height: 1.5;">${escapeHtml(comp.ai_diff_explanation || 'No narrative explanation available.')}</p>
        </div>

        <div style="margin-bottom: 16px;">
          <h4 style="margin: 0 0 6px 0; color: #0a3161; font-size: 14px;">Catalogue Impact Assessment (${productsList.length} Products Mapped)</h4>
          ${productsList.length > 0 ? `
            <div style="max-height: 120px; overflow-y: auto; border: 1px solid #cbd5e1; border-radius: 4px; padding: 8px 12px; background: #ffffff;">
              <ul style="margin: 0; padding-left: 20px; font-size: 12.5px;">
                ${productsList.map(p => `<li><strong>${escapeHtml(p.canonical_name)}</strong> (${escapeHtml(p.division_council)}) &bull; ${escapeHtml(p.relationship_type)}</li>`).join('')}
              </ul>
            </div>
          ` : '<p style="color: #64748b; margin: 0;">No existing product families are currently mapped to this standard.</p>'}
        </div>

        ${reviewFlags.length > 0 ? `
          <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 6px; padding: 12px 16px; margin-bottom: 16px;">
            <h4 style="margin: 0 0 6px 0; color: #92400e; font-size: 13.5px;">&#9888; Expert Review Advisory Flags</h4>
            <ul style="margin: 0; padding-left: 20px; color: #92400e; font-size: 12.5px;">
              ${reviewFlags.map(f => `<li>${escapeHtml(f)}</li>`).join('')}
            </ul>
          </div>
        ` : ''}
      `;
    }

    if (modal) modal.classList.add('admin-modal--active');
  } catch (err) {
    showAlert('Error viewing update details: ' + err.message, 'error');
  }
}

function closeModal() {
  const modal = document.getElementById('updateDetailModal');
  if (modal) modal.classList.remove('admin-modal--active');
  currentSelectedUpdate = null;
}

async function handleApproveUpdate(id) {
  const notes = prompt('Enter administrative notes / verification rationale for approving this update:', 'Verified against official BIS publication and approved for catalogue ingestion.');
  if (notes === null) return; // User cancelled

  try {
    const res = await fetch(`/api/admin/updates/${id}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        adminUser: 'Authorized Procurement Administrator',
        notes: notes || 'Approved'
      })
    });

    const data = await res.json();
    if (data.success) {
      showAlert(`Update #${id} (${data.result.isNumber}) successfully APPROVED and ingested into active database. Embeddings refreshed: ${data.result.embeddingRefreshed ? 'Yes' : 'No'}.`, 'success');
      closeModal();
      loadDashboardData();
    } else {
      showAlert('Approval failed: ' + data.error, 'error');
    }
  } catch (err) {
    showAlert('Network error during approval: ' + err.message, 'error');
  }
}

async function handleRejectUpdate(id) {
  const reason = prompt('Enter rationale for rejecting this update candidate:', 'Does not meet official verification criteria or is not applicable.');
  if (reason === null) return;

  try {
    const res = await fetch(`/api/admin/updates/${id}/reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        adminUser: 'Authorized Procurement Administrator',
        reason: reason || 'Rejected'
      })
    });

    const data = await res.json();
    if (data.success) {
      showAlert(`Update #${id} (${data.result.isNumber}) marked as REJECTED.`, 'info');
      closeModal();
      loadDashboardData();
    } else {
      showAlert('Rejection failed: ' + data.error, 'error');
    }
  } catch (err) {
    showAlert('Network error during rejection: ' + err.message, 'error');
  }
}

function showAlert(message, type = 'info') {
  const alertEl = document.getElementById('adminStatusAlert');
  if (!alertEl) return;

  alertEl.textContent = message;
  alertEl.style.display = 'block';

  if (type === 'success') {
    alertEl.style.background = '#ecfdf5';
    alertEl.style.color = '#065f46';
    alertEl.style.border = '1px solid #a7f3d0';
  } else if (type === 'error') {
    alertEl.style.background = '#fef2f2';
    alertEl.style.color = '#991b1b';
    alertEl.style.border = '1px solid #fecaca';
  } else {
    alertEl.style.background = '#eff6ff';
    alertEl.style.color = '#1e40af';
    alertEl.style.border = '1px solid #bfdbfe';
  }

  setTimeout(() => {
    if (alertEl) alertEl.style.display = 'none';
  }, 6000);
}

function getBadgeClassForUpdate(type) {
  switch (type) {
    case 'REVISED_EDITION': return 'badge-update-type--revised';
    case 'AMENDMENT': return 'badge-update-type--amendment';
    case 'WITHDRAWN': return 'badge-update-type--withdrawn';
    case 'SUPERSEDED': return 'badge-update-type--superseded';
    case 'REAFFIRMATION': return 'badge-update-type--reaffirmation';
    case 'NEW_STANDARD': return 'badge-update-type--new';
    default: return 'badge-update-type--revised';
  }
}

function formatUpdateType(t) {
  switch (t) {
    case 'REVISED_EDITION': return 'Revised Edition';
    case 'AMENDMENT': return 'Amendment';
    case 'WITHDRAWN': return 'Withdrawn';
    case 'SUPERSEDED': return 'Superseded';
    case 'REAFFIRMATION': return 'Reaffirmation';
    case 'NEW_STANDARD': return 'New Standard';
    default: return String(t);
  }
}
