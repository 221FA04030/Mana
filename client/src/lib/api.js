import { fromServer, t } from '../i18n/t.js';

/** The server may have to wake up first, which takes it 20 to 30 seconds. */
const TIMEOUT_MS = 40_000;

export class ApiError extends Error {
  constructor(message, status, details = [], code) {
    super(fromServer(message));
    this.status = status;
    /** The API's own name for the problem, for the few that need more than their message. */
    this.code = code;
    /** Messages by form field, for example { email: 'Enter a valid email' }. */
    this.fields = Object.fromEntries(details.map(({ field, message: text }) => [field, fromServer(text)]));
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
    throw new ApiError(t('common.couldNotReachManaTenali'), 0);
  }
  if (response.status === 204) return null;
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    const { message = t('common.somethingWentWrongPleaseTry'), details, code } = body?.error ?? {};
    throw new ApiError(message, response.status, details, code);
  }
  return body;
}

function urlOf(path, query) {
  const params = new URLSearchParams(Object.entries(query).filter(([, value]) => value));
  return `/api/v1${path}${params.size ? `?${params}` : ''}`;
}

export const apiGet = (path, { query = {}, signal } = {}) => request(urlOf(path, query), { signal });

/** Saves a file the API makes, under the name the API gave it. */
export async function apiDownload(path, query = {}) {
  const response = await fetch(urlOf(path, query)).catch(() => null);
  if (!response?.ok) {
    const body = await response?.json().catch(() => null);
    throw new ApiError(body?.error?.message ?? t('common.theDownloadDidNotWork'), response?.status ?? 0);
  }
  const url = URL.createObjectURL(await response.blob());
  const name = /filename="?([^";]+)/.exec(response.headers.get('Content-Disposition') ?? '')?.[1];
  const link = Object.assign(document.createElement('a'), { href: url, download: name ?? 'mana-tenali.csv' });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function apiSend(method, path, body) {
  return request(`/api/v1${path}`, {
    method,
    headers: body && { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
}
