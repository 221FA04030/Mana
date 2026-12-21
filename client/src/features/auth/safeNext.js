/** Where to go after signing in: only a page of this site, never an address someone put in a link. */
export function safeNext(next, fallback = '/profile') {
  if (!next?.startsWith('/')) return fallback;
  const url = new URL(next, window.location.origin);
  return url.origin === window.location.origin ? url.pathname + url.search + url.hash : fallback;
}
