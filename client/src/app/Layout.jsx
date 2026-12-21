import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { BottomNav } from '../components/BottomNav.jsx';
import { Footer } from '../components/Footer.jsx';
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
  const isHome = useLocation().pathname === '/';
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-[60] rounded-lg bg-surface px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <Header />
      <main
        id="main"
        tabIndex={-1}
        className={`w-full flex-1 outline-none ${isHome ? '' : 'mx-auto max-w-5xl pt-4 pb-12'}`}
      >
        {/* Home's hero starts at the very top, so Home places the notice itself. */}
        {!isHome && (
          <div className="mb-4 empty:hidden">
            <SampleNotice />
          </div>
        )}
        <Outlet />
      </main>
      <Footer />
      <BottomNav />
    </div>
  );
}
