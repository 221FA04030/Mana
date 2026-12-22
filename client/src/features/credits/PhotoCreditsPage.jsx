import { SitePhoto } from '../../components/SitePhoto.jsx';
import { PHOTOS } from '../../config/photos.js';
import { usePageTitle } from '../../lib/usePageTitle.js';

const link = 'font-semibold text-brand-green underline';

export function PhotoCreditsPage() {
  usePageTitle('Photo credits');
  return (
    <div className="flex flex-col gap-4 px-4">
      <h1 className="font-display text-[26px] font-bold">Photo credits</h1>
      <p className="max-w-prose text-[15px] text-ink-muted">
        These photographs come from Wikimedia Commons. We cropped, resized and lightly colour-corrected them.
        Photos on businesses, listings, events and posts were added by the people who published those.
      </p>
      <ul className="divide-y divide-border border-y border-border">
        {Object.entries(PHOTOS).map(([name, { title, by, source, license, licenseUrl }]) => (
          <li key={name} className="flex items-center gap-4 py-3 text-[14px]">
            <SitePhoto name={name} sizes="96px" alt="" className="h-16 w-24 shrink-0 rounded-md" />
            <p className="min-w-0 break-words">
              <a href={source} className={link}>
                {title}
              </a>{' '}
              by {by},{' '}
              <a href={licenseUrl} rel="license" className={link}>
                {license}
              </a>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
