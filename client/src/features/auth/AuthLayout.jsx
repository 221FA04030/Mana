import { Outlet } from 'react-router-dom';
import { BrandMark, Logo } from '../../components/Logo.jsx';
import { SampleNotice } from '../../components/SampleNotice.jsx';
import { StreetScene } from './StreetScene.jsx';

/** What Mana Tenali is, beside the form on wide screens. Phones go straight to the form. */
const WelcomePanel = () => (
  <aside
    aria-label="About Mana Tenali"
    className="sticky top-0 hidden h-dvh flex-col overflow-hidden bg-forest text-surface lg:flex"
  >
    <div className="flex flex-col items-start gap-10 px-12 pt-10 xl:px-16 xl:pt-14">
      <Logo tone="light" />
      <div className="flex flex-col gap-4">
        <p className="text-display leading-none font-extrabold tracking-tight">
          <span className="block">Your city.</span>
          <span className="block">Your people.</span>
          <span className="block text-lime-banner">Your Mana.</span>
        </p>
        <p className="max-w-sm text-input leading-relaxed text-mint-top">
          Good food, trusted services, offers and events around Tenali, and neighbours to buy from, sell to
          and talk with.
        </p>
      </div>
    </div>
    <StreetScene className="mt-6 min-h-0 w-full flex-1" />
  </aside>
);

/**
 * The first screen for anyone not signed in, around the sign-in, sign-up and password pages. Phones: the
 * header's mint band, then the form. Tablets: the form on a card. Wide screens: the form beside the panel.
 */
export function AuthLayout() {
  return (
    <div className="grid min-h-dvh bg-surface sm:max-lg:bg-mint-top lg:grid-cols-2">
      <WelcomePanel />
      <div className="flex min-w-0 flex-col">
        <header className="bg-mint-top py-3 sm:pt-10 lg:hidden">
          <div className="mx-auto max-w-form px-5">
            <Logo />
          </div>
        </header>
        <div className="mx-auto flex w-full max-w-form flex-1 flex-col gap-6 px-5 pt-8 pb-10 sm:max-lg:pt-4 lg:max-w-narrow lg:justify-center lg:px-0 lg:py-12">
          <div className="sm:max-lg:rounded-card sm:max-lg:border sm:max-lg:border-border sm:max-lg:bg-surface sm:max-lg:p-10 sm:max-lg:shadow-card">
            <div className="mb-6 hidden lg:block">
              <BrandMark />
            </div>
            <main id="main">
              <Outlet />
            </main>
          </div>
          <div className="empty:hidden">
            <SampleNotice />
          </div>
        </div>
      </div>
    </div>
  );
}
