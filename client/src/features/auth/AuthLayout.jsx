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
 * The first screen for anyone not signed in, around the sign-in, sign-up and password pages.
 * Phones (to 767): the header's forest band, then the page fills the screen, clear of notches and the home bar.
 * Tablets (768 to 1023): the form on a card. Wide screens (1024 up): the form beside the welcome panel.
 */
export function AuthLayout() {
  return (
    <div className="grid min-h-dvh bg-surface md:max-lg:bg-forest lg:grid-cols-2">
      <WelcomePanel />
      <div className="flex min-w-0 flex-col md:max-lg:justify-center pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]">
        <header className="on-forest bg-forest pt-[env(safe-area-inset-top)] lg:hidden">
          <div className="mx-auto max-w-form px-5 py-1.5 xs:px-6 md:pt-8">
            <Logo tone="light" />
          </div>
        </header>
        <div className="mx-auto flex w-full max-w-form flex-1 flex-col gap-6 px-5 pt-6 pb-4 xs:px-6 xs:pt-8 md:max-lg:flex-none md:max-lg:pt-4 md:max-lg:pb-16 lg:max-w-narrow lg:justify-center lg:px-0 lg:py-12">
          <div className="max-md:flex max-md:flex-1 max-md:flex-col md:max-lg:rounded-card md:max-lg:border md:max-lg:border-border md:max-lg:bg-surface md:max-lg:p-10 md:max-lg:shadow-card">
            <div className="mb-6 hidden lg:block">
              <BrandMark />
            </div>
            <main id="main" className="max-md:flex max-md:flex-1 max-md:flex-col">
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
