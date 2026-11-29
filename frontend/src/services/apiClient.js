import { config } from "../config";

export async function apiRequest(path, options = {}) {
  const url = path.startsWith("http") ? path : `${config.apiBaseUrl}${path}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...options.headers
    }
  });

  if (!response.ok) {
    const rawText = await response.text().catch(() => "");
    let message = rawText;
    if (rawText) {
      try {
        const parsed = JSON.parse(rawText);
        if (parsed && typeof parsed.detail === "string") {
          message = parsed.detail;
        } else if (parsed && Array.isArray(parsed.detail)) {
          message = parsed.detail.map((item) => item.msg || JSON.stringify(item)).join("; ");
        } else if (parsed && typeof parsed.message === "string") {
          message = parsed.message;
        }
      } catch {
        // Keep rawText if not JSON
      }
    }
    throw new Error(message || `API request failed (${response.status})`);
  }
  if (response.status === 204) return null;
  return response.json();
}
