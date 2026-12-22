import { PageHeading } from '../../components/Heading.jsx';
import { Page } from '../../components/Page.jsx';
import { SitePhoto } from '../../components/SitePhoto.jsx';
import { HOME_PHOTOS, PHOTOS } from '../../config/photos.js';
import { usePageTitle } from '../../lib/usePageTitle.js';

const link = 'font-bold text-brand-green underline';

const thumbnail = 'h-16 w-24 shrink-0 rounded-control';

const Credit = ({ title, by, source, license, licenseUrl, children }) => (
  <li className="flex items-center gap-4 py-3 text-body">
    {children}
    <p className="min-w-0 break-words">
      <a href={source} className={link}>
        {title}
      </a>{' '}
      {by && `by ${by}`}
      {', '}
      <a href={licenseUrl} rel="license" className={link}>
        {license}
      </a>
    </p>
  </li>
);

export function PhotoCreditsPage() {
  usePageTitle('Photo credits');
  return (
    <Page>
      <PageHeading>Photo credits</PageHeading>
      <p className="max-w-prose text-reading text-ink-muted">
        These photographs come from Wikimedia Commons. We cropped, resized and lightly colour-corrected them.
        Photos on businesses, listings, events and posts were added by the people who published those. The
        clock tower, fair and shop pictures on Home are illustrations made for this site.
      </p>
      <ul className="divide-y divide-border border-y border-border">
        {Object.entries(PHOTOS).map(([name, credit]) => (
          <Credit key={name} {...credit}>
            <SitePhoto name={name} sizes="96px" alt="" className={thumbnail} />
          </Credit>
        ))}
        {HOME_PHOTOS.map(({ file, ...credit }) => (
          <Credit key={file} {...credit}>
            <img src={file} alt="" loading="lazy" className={`${thumbnail} object-cover`} />
          </Credit>
        ))}
      </ul>
    </Page>
  );
}
