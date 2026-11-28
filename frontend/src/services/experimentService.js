import { apiRequest } from "./apiClient";

export async function createExperiment(payload) {
  return apiRequest("/api/experiments", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export async function listExperiments() {
  return apiRequest("/api/experiments");
}

export async function getExperiment(experimentId) {
  return apiRequest(`/api/experiments/${encodeURIComponent(experimentId)}`);
}

export async function submitMeasurements(experimentId, payload) {
  return apiRequest(`/api/experiments/${encodeURIComponent(experimentId)}/measurements`, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export async function getExperimentDecisions(experimentId) {
  return apiRequest(`/api/decisions?experiment_id=${encodeURIComponent(experimentId)}`);
}

export async function getExperimentMetrics(experimentId) {
  return apiRequest(`/api/metrics?experiment_id=${encodeURIComponent(experimentId)}`);
}
