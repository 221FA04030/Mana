import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { BottomNav } from '../components/BottomNav.jsx';
import { Header } from '../components/Header.jsx';
import { SampleNotice } from '../components/SampleNotice.jsx';

/** New pages open at the top. Going to the same address again counts too. */
function useScrollToTop() {
  const { pathname, key } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' }); // not returned: newer browsers answer with a promise
  }, [pathname, key]);
}

export function Layout() {
  useScrollToTop();
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-60 rounded-control bg-surface px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <Header />
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-page flex-1 pt-3 pb-bar outline-none lg:pb-12"
      >
        <div className="px-4 pb-4 empty:hidden">
          <SampleNotice />
        </div>
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}
