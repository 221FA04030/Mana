import { Page } from '../../components/Page.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { SitePhoto } from '../../components/SitePhoto.jsx';
import { cardClass } from '../../components/surfaces.js';
import { HOME_PHOTOS, PHOTOS } from '../../config/photos.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { t } from '../../i18n/t.js';

const link = 'font-bold text-brand-green underline';

const thumbnail = 'h-16 w-24 shrink-0 rounded-control';

const Credit = ({ title, by, source, license, licenseUrl, children }) => (
  <li className="flex items-center gap-4 py-3 text-body">
    {children}
    <p className="min-w-0 break-words">
      <a href={source} className={link}>
        {title}
      </a>{' '}
      {by && t('credits.byName', { name: by })}
      {', '}
      <a href={licenseUrl} rel="license" className={link}>
        {license}
      </a>
    </p>
  </li>
);

export function PhotoCreditsPage() {
  usePageTitle(t('credits.photoCredits'));
  return (
    <Page>
      <PageTop title={t('credits.photoCredits')} />
      <p className="max-w-prose text-reading text-ink-muted">
        {t('credits.thesePhotographsComeFromWikimedia')}
      </p>
      <ul className={`divide-y divide-border px-4 ${cardClass}`}>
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
