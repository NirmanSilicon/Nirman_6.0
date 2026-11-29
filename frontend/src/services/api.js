
import { API_BASE_URL } from '../constants/config';

const TIMEOUT = 15000;

// Central function for all backend requests
async function apiRequest(endpoint, options = {}) {
  const controller = new AbortController();

  const timeoutId = setTimeout(() => {
    controller.abort();
  }, TIMEOUT);

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      signal: controller.signal,
    });

    const responseText = await response.text();

    let data = null;

    if (responseText) {
      try {
        data = JSON.parse(responseText);
      } catch {
        throw new Error('Invalid JSON response from server');
      }
    }

    if (!response.ok) {
      throw new Error(
        data?.message ||
        data?.detail ||
        `Server error: ${response.status}`
      );
    }

    return data;

  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('Request timed out. Please try again.');
    }

    if (error.message === 'Network request failed') {
      throw new Error(
        'Cannot connect to backend. Check your server and network.'
      );
    }

    throw error;

  } finally {
    clearTimeout(timeoutId);
  }
}

// GET request
export function apiGet(endpoint) {
  return apiRequest(endpoint, {
    method: 'GET',
  });
}

// POST request
export function apiPost(endpoint, body) {
  return apiRequest(endpoint, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

// PUT request
export function apiPut(endpoint, body) {
  return apiRequest(endpoint, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

// DELETE request
export function apiDelete(endpoint) {
  return apiRequest(endpoint, {
    method: 'DELETE',
  });
}
