import { Suspense, useLayoutEffect } from 'react';
import { Outlet, useLocation, useMatches, useNavigationType } from 'react-router-dom';
import { BottomNav } from '../components/BottomNav.jsx';
import { Header } from '../components/Header.jsx';
import { SampleNotice } from '../components/SampleNotice.jsx';
import { Skeleton } from '../components/Skeleton.jsx';
import { useIsProviderPage } from '../features/providers/useProvider.js';
import { t } from '../i18n/t.js';

/** How far down each page of this visit was left, by its place in the history. */
const leftAt = new Map();
/** The page on show. It is drawn afresh when the language changes, and must not jump to its top. */
let shown;

/** New pages open at the top, also the same address again. Back and Forward return to where the page was left. */
function useScroll() {
  const { pathname, key, state } = useLocation();
  const isReturn = useNavigationType() === 'POP';
  const isMenu = Boolean(state?.isMenuOpen); // the menu lies over the page, which stays where it is
  useLayoutEffect(() => {
    window.history.scrollRestoration = 'manual';
    // Instant, and not returned: newer browsers answer with a promise.
    const top = ((isReturn || key === shown) && leftAt.get(key)) || 0;
    if (!isMenu) window.scrollTo({ top, behavior: 'instant' });
    shown = key;
    const remember = () => leftAt.set(key, window.scrollY);
    window.addEventListener('scroll', remember, { passive: true });
    return () => window.removeEventListener('scroll', remember);
  }, [pathname, key, isReturn, isMenu]);
}

/**
 * What is at the top of a page, from its route's `handle.top`:
 * - 'site': the shared header with the menu, locality, news, profile and search. Only for routes that ask for it.
 * - 'bleed': the page's own picture, up to the very edge of the screen. It shows SampleNotice itself.
 *   A service provider's page is one too, which only the place itself can tell.
 * - nothing said, as for every new route: the page's own heading, just below the phone's status bar.
 */
function useTop() {
  const asked = useMatches().findLast(({ handle }) => handle?.top)?.handle.top ?? 'page';
  return useIsProviderPage() ? 'bleed' : asked;
}

/** Only for the first page of a visit: after that the page before stays until the next one is here. */
const PageLoading = () => (
  <div className="flex flex-col gap-4 px-4 pt-3">
    <Skeleton className="aspect-hero md:aspect-hero-wide" />
    <Skeleton />
  </div>
);

export function Layout() {
  useScroll();
  const top = useTop();
  const hasHeader = top === 'site';
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-60 rounded-control bg-surface px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t('navigation.skipToContent')}
      </a>
      {hasHeader && <Header />}
      <main
        id="main"
        tabIndex={-1}
        className={`mx-auto w-full max-w-page flex-1 pb-bar outline-none ${hasHeader ? 'lg:pb-12' : ''} ${top === 'page' ? 'pt-[env(safe-area-inset-top)]' : ''}`}
      >
        <Suspense fallback={<PageLoading />}>
          {top === 'bleed' ? (
            <Outlet />
          ) : (
            <div className="pt-3">
              <div className="px-4 pb-4 empty:hidden">
                <SampleNotice />
              </div>
              <Outlet />
            </div>
          )}
        </Suspense>
      </main>
      <BottomNav isOnDesktop={!hasHeader} />
    </div>
  );
}
