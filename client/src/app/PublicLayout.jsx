import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { Skeleton } from '../components/Skeleton.jsx';

/** Around the few pages anyone may read without signing in: the privacy policy, the terms, deleting an account. */
export const PublicLayout = () => (
  <main
    id="main"
    className="mx-auto min-h-dvh w-full max-w-page pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
  >
    <div className="py-3">
      <Suspense fallback={<Skeleton className="mx-4 h-80" />}>
        <Outlet />
      </Suspense>
    </div>
  </main>
);
