import { Outlet } from 'react-router-dom';
import { Logo } from '../../components/Logo.jsx';
import { SampleNotice } from '../../components/SampleNotice.jsx';
import { SitePhoto } from '../../components/SitePhoto.jsx';
import { PHOTOS } from '../../config/photos.js';

const PHOTO = 'market';
const credit = 'underline decoration-surface/50 underline-offset-2 hover:decoration-surface';

/** The photo's licence asks for credit where it is shown, so it is given here in full; /photo-credits is for members. */
function PhotoCredit() {
  const { title, by, source, license, licenseUrl } = PHOTOS[PHOTO];
  return (
    <p className="text-[11px] text-surface/85">
      Photo:{' '}
      <a href={source} className={credit}>
        {title}
      </a>{' '}
      by {by},{' '}
      <a href={licenseUrl} rel="license" className={credit}>
        {license}
      </a>
      , cropped and colour-corrected
    </p>
  );
}

/**
 * The first screen for anyone not signed in: a photograph of Tenali beside a white panel holding the
 * sign-in, sign-up or password page. On phones the photograph becomes a band above the panel.
 */
export function AuthLayout() {
  return (
    <div className="min-h-dvh bg-mint-top lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <aside className="relative h-52 overflow-hidden sm:h-64 lg:sticky lg:top-0 lg:h-dvh">
        <SitePhoto name={PHOTO} sizes="(min-width: 1024px) 55vw, 100vw" isMain className="h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-green-deep/85 via-brand-green-deep/25 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 px-5 pt-5 pb-9 text-surface lg:p-10">
          <p className="hidden max-w-md font-display text-[30px] leading-tight font-bold lg:block">
            Tenali&apos;s own place for neighbours, food, rentals, events and offers.
          </p>
          <PhotoCredit />
        </div>
      </aside>

      <div className="flex flex-col items-center px-4 pb-10 lg:justify-center lg:py-10">
        <div className="relative -mt-6 w-full max-w-[26rem] rounded-3xl border border-border bg-surface p-6 shadow-[0_12px_40px_-12px_rgb(21_51_31/0.25)] sm:p-8 lg:mt-0">
          <div className="mb-6 text-brand-green-deep">
            <Logo />
          </div>
          <main id="main">
            <Outlet />
          </main>
        </div>
        <div className="mt-4 w-full max-w-[26rem] empty:hidden">
          <SampleNotice />
        </div>
      </div>
    </div>
  );
}
