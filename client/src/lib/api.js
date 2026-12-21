const TIMEOUT_MS = 20_000;

export class ApiError extends Error {
  constructor(message, status, details = []) {
    super(message);
    this.status = status;
    /** Messages by form field, for example { email: 'Enter a valid email' }. */
    this.fields = Object.fromEntries(details.map(({ field, message: text }) => [field, text]));
  }
}

/** Sends a request and returns the whole `{ data, meta }` body (null for 204), or throws an ApiError fit to show. */
async function request(url, { signal, ...init } = {}) {
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  let response;
  try {
    response = await fetch(url, { ...init, signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
  } catch (err) {
    if (signal?.aborted) throw err;
    throw new ApiError('Could not reach Mana Tenali. Check your connection and try again.', 0);
  }
  if (response.status === 204) return null;
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    const { message = 'Something went wrong. Please try again.', details } = body?.error ?? {};
    throw new ApiError(message, response.status, details);
  }
  return body;
}

export function apiGet(path, { query = {}, signal } = {}) {
  const params = new URLSearchParams(Object.entries(query).filter(([, value]) => value));
  return request(`/api/v1${path}${params.size ? `?${params}` : ''}`, { signal });
}

export function apiSend(method, path, body) {
  return request(`/api/v1${path}`, {
    method,
    headers: body && { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
}
