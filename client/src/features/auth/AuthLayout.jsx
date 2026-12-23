import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { SampleNotice } from '../../components/SampleNotice.jsx';
import { Skeleton } from '../../components/Skeleton.jsx';
import { ClockTower, Clouds, Leaves, SideWave, Town, Wave } from './AuthBackground.jsx';
import { AuthBranding } from './AuthBranding.jsx';

/**
 * The first screen for anyone not signed in, around the sign-in, register and password pages.
 * Phones and tablets: the brand and the clock tower under the sky, then the form, then the town at the foot.
 * Wide screens (1024 up): the sky and tower beside the form, over the same town. Sizes: `auth-*` in index.css.
 */
export function AuthLayout() {
  return (
    <div className="auth-page relative flex min-h-dvh flex-col overflow-hidden bg-dew text-bark">
      <Leaves />
      <header className="auth-sky relative isolate overflow-hidden pt-[env(safe-area-inset-top)] lg:absolute lg:flex lg:flex-col lg:justify-between">
        <Clouds />
        <AuthBranding />
        <ClockTower />
        <Wave />
        <SideWave />
      </header>
      <Town />
      <div className="auth-form relative z-10 flex flex-1 flex-col pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] lg:justify-center lg:pt-16">
        <div className="mx-auto flex w-full max-w-narrow flex-col gap-4 px-6 pt-2">
          <main id="main">
            <Suspense fallback={<Skeleton className="h-80" />}>
              <Outlet />
            </Suspense>
          </main>
          <div className="empty:hidden">
            <SampleNotice />
          </div>
        </div>
      </div>
    </div>
  );
}
