const TIMEOUT_MS = 20_000;

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

/** GET /api/v1<path>; returns the whole `{ data, meta }` body, or throws an ApiError fit to show. */
export async function apiGet(path, { query = {}, signal } = {}) {
  const params = new URLSearchParams(Object.entries(query).filter(([, value]) => value));
  const url = `/api/v1${path}${params.size ? `?${params}` : ''}`;
  const timeout = AbortSignal.timeout(TIMEOUT_MS);

  let response;
  try {
    response = await fetch(url, { signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
  } catch (err) {
    if (signal?.aborted) throw err;
    throw new ApiError('Could not reach Mana Tenali. Check your connection and try again.', 0);
  }
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    throw new ApiError(body?.error?.message ?? 'Something went wrong. Please try again.', response.status);
  }
  return body;
}
