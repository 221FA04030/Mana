import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { BottomNav } from '../components/BottomNav.jsx';
import { Header } from '../components/Header.jsx';

/** New pages open at the top; addresses like /#sec-events jump to that section every time they are pressed. */
function useScrollToTarget() {
  const { pathname, hash, key } = useLocation();
  useEffect(() => {
    const target = hash && document.getElementById(hash.slice(1));
    if (target) target.scrollIntoView({ block: 'start', inline: 'center' });
    else window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash, key]);
}

export function Layout() {
  useScrollToTarget();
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
        className="mx-auto w-full max-w-5xl flex-1 pt-3 pb-24 outline-none lg:pb-12"
      >
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}
