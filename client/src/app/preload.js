import { matchRoutes } from 'react-router-dom';

/** Where people go most from Home. */
const LIKELY = ['/', '/community', '/marketplace', '/rentals'];

/** Fetches the file of the page at this address, if it is not here yet. */
const preload = (routes, path) => matchRoutes(routes, path)?.at(-1).route.element?.type.preload?.();

/** Long enough on a slow phone connection for the page itself, pictures too: those come first. */
const SETTLED_AFTER_MS = 6000;
const whenQuiet = (work) => (window.requestIdleCallback ? window.requestIdleCallback(work) : work());

/**
 * Pages load as they are opened, and these three keep that from being felt: the page being opened loads alongside the
 * session check, a link's page from the moment it is pressed, and the likely ones once everything else is quiet.
 */
export function startPreloading(routes) {
  preload(routes, window.location.pathname);

  document.addEventListener(
    'pointerdown',
    ({ target }) => {
      const link = target.closest?.('a[href]');
      if (link?.origin === window.location.origin) preload(routes, link.pathname);
    },
    { passive: true },
  );

  const { saveData, effectiveType = '4g' } = navigator.connection ?? {};
  if (saveData || effectiveType.includes('2g')) return; // their data is dear, or slow to come
  const preloadLikely = () => LIKELY.forEach((path) => preload(routes, path));
  window.addEventListener('load', () => setTimeout(() => whenQuiet(preloadLikely), SETTLED_AFTER_MS));
}
