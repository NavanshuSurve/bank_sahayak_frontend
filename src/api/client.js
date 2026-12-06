import { CONFIG } from '../config.js';

export class ServiceError extends Error {
  constructor(message, code = 'UNAVAILABLE', status = 0, errors = {}) {
    super(message);
    this.name = 'ServiceError';
    this.code = code;
    this.status = status;
    this.errors = errors || {};
  }
}

function formatBackendErrors(payload, fallback) {
  if (!payload || typeof payload !== 'object') return fallback;
  const fieldMsgs = [];
  if (payload.errors && typeof payload.errors === 'object') {
    for (const [k, v] of Object.entries(payload.errors)) {
      const msg = Array.isArray(v) ? v.join(', ') : String(v);
      fieldMsgs.push(k === 'non_field_errors' ? msg : `${k}: ${msg}`);
    }
  }
  if (fieldMsgs.length) return `${payload.detail || fallback} (${fieldMsgs.join('; ')})`;
  return payload.detail || payload.error || fallback;
}

export async function apiRequest(
  path,
  { method = 'GET', body, token = null, idempotencyKey = null, auth = true, signal, timeoutMs = null } = {}
) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort, { once: true });
  if (signal?.aborted) controller.abort();
  const timer = setTimeout(abort, timeoutMs ?? CONFIG.requestTimeoutMs);

  const headers = new Headers({ Accept: 'application/json' });
  if (auth && token) headers.set('Authorization', `Token ${token}`);
  if (idempotencyKey) headers.set('Idempotency-Key', idempotencyKey);

  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) headers.set('Content-Type', 'application/json');

  try {
    const base = new URL(CONFIG.apiBaseUrl || '/', window.location.origin);
    const url = new URL(path, base);
    const response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
      signal: controller.signal,
    });

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      const code =
        payload?.code ||
        (response.status === 401
          ? 'INVALID_CREDENTIALS'
          : response.status === 503
          ? 'SERVICE_UNAVAILABLE'
          : 'REQUEST_FAILED');
      const message = formatBackendErrors(payload, `Request failed (${response.status}).`);
      throw new ServiceError(message, code, response.status, payload?.errors || {});
    }
    return payload;
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    if (error.name === 'AbortError') throw new ServiceError('The request timed out.', 'TIMEOUT', 0);
    throw new ServiceError('Unable to reach the banking backend.', 'NETWORK_ERROR', 0);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

/**
 * Like apiRequest, but for binary responses (TTS audio). Resolves with a
 * Blob; throws ServiceError with the backend's JSON error on failure.
 */
export async function apiRequestBlob(
  path,
  { method = 'GET', body, token = null, auth = true, signal, timeoutMs = null } = {}
) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort, { once: true });
  if (signal?.aborted) controller.abort();
  const timer = setTimeout(abort, timeoutMs ?? CONFIG.requestTimeoutMs);

  const headers = new Headers({ Accept: 'audio/mpeg, application/json' });
  if (auth && token) headers.set('Authorization', `Token ${token}`);
  if (body !== undefined) headers.set('Content-Type', 'application/json');

  try {
    const base = new URL(CONFIG.apiBaseUrl || '/', window.location.origin);
    const url = new URL(path, base);
    const response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      const payload = await response.json().catch(() => null);
      const message = formatBackendErrors(
        payload,
        `Request failed (${response.status}).`
      );
      throw new ServiceError(message, payload?.code || 'REQUEST_FAILED', response.status, payload?.errors || {});
    }
    return await response.blob();
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    if (error.name === 'AbortError') throw new ServiceError('The request timed out.', 'TIMEOUT', 0);
    throw new ServiceError('Unable to reach the banking backend.', 'NETWORK_ERROR', 0);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}
