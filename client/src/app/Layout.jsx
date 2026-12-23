import { useLayoutEffect } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import { BottomNav } from '../components/BottomNav.jsx';
import { Header } from '../components/Header.jsx';
import { SampleNotice } from '../components/SampleNotice.jsx';

/** How far down each page of this visit was left, by its place in the history. */
const leftAt = new Map();

/** New pages open at the top, also the same address again. Back and Forward return to where the page was left. */
function useScroll() {
  const { pathname, key, state } = useLocation();
  const isReturn = useNavigationType() === 'POP';
  const isMenu = Boolean(state?.isMenuOpen); // the menu lies over the page, which stays where it is
  useLayoutEffect(() => {
    window.history.scrollRestoration = 'manual';
    // Instant, and not returned: newer browsers answer with a promise.
    if (!isMenu) window.scrollTo({ top: (isReturn && leftAt.get(key)) || 0, behavior: 'instant' });
    const remember = () => leftAt.set(key, window.scrollY);
    window.addEventListener('scroll', remember, { passive: true });
    return () => window.removeEventListener('scroll', remember);
  }, [pathname, key, isReturn, isMenu]);
}

/** Pages whose own top stands in for the shared header. They show SampleNotice themselves. */
const OWN_TOP = new Set(['/rentals']);

export function Layout() {
  useScroll();
  const hasOwnTop = OWN_TOP.has(useLocation().pathname.replace(/\/+$/, ''));
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-60 rounded-control bg-surface px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      {!hasOwnTop && <Header />}
      <main
        id="main"
        tabIndex={-1}
        className={`mx-auto w-full max-w-page flex-1 pb-bar outline-none lg:pb-12 ${hasOwnTop ? '' : 'pt-3'}`}
      >
        {!hasOwnTop && (
          <div className="px-4 pb-4 empty:hidden">
            <SampleNotice />
          </div>
        )}
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}
