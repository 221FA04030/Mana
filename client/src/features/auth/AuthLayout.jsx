import { Outlet } from 'react-router-dom';
import { Logo } from '../../components/Logo.jsx';
import { SampleNotice } from '../../components/SampleNotice.jsx';
import { cardClass } from '../../components/surfaces.js';

/**
 * The first screen for anyone not signed in: the brand on the mint band the header uses, and a white card
 * holding the sign-in, sign-up or password page.
 */
export function AuthLayout() {
  return (
    <div className="min-h-dvh bg-mint-top">
      <div className="mx-auto flex w-full max-w-narrow flex-col gap-4 px-4 pt-6 pb-10 sm:pt-12">
        <Logo />
        <div className={`p-5 sm:p-6 ${cardClass}`}>
          <main id="main">
            <Outlet />
          </main>
        </div>
        <div className="empty:hidden">
          <SampleNotice />
        </div>
      </div>
    </div>
  );
}
