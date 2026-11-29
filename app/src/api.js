const API_BASE = '/api/v1';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, options);
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      msg = body.detail || msg;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }
  return res.json();
}

export const api = {
  getHealth: () => request('/health'),
  getOdishaBoundary: () => request('/odisha/boundary'),
  getDashboardSummary: () => request('/dashboard/summary'),
  listMines: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) q.set(k, v);
    });
    const qs = q.toString();
    return request(`/mines${qs ? `?${qs}` : ''}`);
  },
  getMineDetail: (mineId) => request(`/mines/${mineId}`),
  getMineZones: (mineId) => request(`/mines/${mineId}/zones`),
  getRasterMeta: (mineId, layer, dateB) =>
    request(`/mines/${mineId}/rasters/${layer}/meta?date_b=${encodeURIComponent(dateB || '2025-03-15')}`),
  listAlerts: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) q.set(k, v);
    });
    const qs = q.toString();
    return request(`/alerts${qs ? `?${qs}` : ''}`);
  },
  getAlertTrail: (alertId) => request(`/alerts/${alertId}/trail`),
  evidencePackUrl: (alertId, format = 'zip', mode = 'regulator') =>
    `${API_BASE}/alerts/${alertId}/evidence-pack?format=${format}&mode=${mode}`,
  runAudit: (payload) =>
    request('/audits/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  pollJob: (jobId) => request(`/audits/jobs/${jobId}`),
  verifyMine: (mineId, dateC = '2025-11-15') =>
    request(`/mines/${mineId}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date_c: dateC }),
    }),
  updateAssumptions: (mineId, payload) =>
    request(`/mines/${mineId}/assumptions`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  importLeaseJson: (payload) =>
    request('/mines/import-lease', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  importLeaseFile: async (formData) => {
    const res = await fetch(`${API_BASE}/mines/import-lease-file`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || `Upload failed (${res.status})`);
    }
    return res.json();
  },
  autoDetectMine: (payload) =>
    request('/mines/auto-detect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
};

