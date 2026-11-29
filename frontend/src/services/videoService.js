import { apiRequest } from "./apiClient";
import { config } from "../config";

const ALLOWED_TYPES = new Set([
  "video/mp4", "video/webm", "video/quicktime", "video/ogg", "video/x-matroska"
]);
const ALLOWED_EXTENSIONS = /\.(mp4|webm|mov|mkv|ogv|ogg)$/i;

export function validateVideoFile(file) {
  if (!file) throw new Error("Choose a video file first.");
  const validType = ALLOWED_TYPES.has(file.type) || ALLOWED_EXTENSIONS.test(file.name);
  if (!validType) throw new Error("Unsupported format. Choose MP4, WebM, MOV, MKV or OGG.");
  const maxBytes = config.maxUploadMb * 1024 * 1024;
  if (file.size > maxBytes) throw new Error(`File exceeds the ${config.maxUploadMb} MB limit.`);
  return true;
}

export async function uploadVideo(file) {
  validateVideoFile(file);
  const form = new FormData();
  form.append("file", file);
  return apiRequest("/api/videos/upload", { method: "POST", body: form });
}

export async function transcodeVideo(videoId, force = false) {
  const qs = force ? "?force=true" : "";
  return apiRequest(`/api/videos/${encodeURIComponent(videoId)}/transcode${qs}`, {
    method: "POST"
  });
}

export async function packageHls(videoId, force = false) {
  const qs = force ? "?force=true" : "";
  return apiRequest(`/api/videos/${encodeURIComponent(videoId)}/hls${qs}`, {
    method: "POST"
  });
}

export async function analyzeVideo(videoId) {
  return apiRequest(`/analysis/analyze/${encodeURIComponent(videoId)}`, {
    method: "POST",
    body: JSON.stringify({})
  });
}

export async function getVideoDecisions(videoId, payload) {
  return apiRequest(`/api/videos/${encodeURIComponent(videoId)}/decisions`, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function isHlsUrl(value) {
  try { return new URL(value).pathname.toLowerCase().endsWith(".m3u8"); }
  catch { return false; }
}
