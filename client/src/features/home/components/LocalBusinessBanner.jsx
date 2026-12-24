import { Link } from 'react-router-dom';
import { SectionHeading } from '../../../components/Heading.jsx';
import { Icon } from '../../../components/Icon.jsx';
import { useSwitchedOff } from '../../auth/useModules.js';
import { HomePicture } from './HomePicture.jsx';
import { t } from '../../../i18n/t.js';

/** The way to every shop and business in town. */
export function LocalBusinessBanner() {
  if (useSwitchedOff().includes('businesses')) return null;
  return (
    <section id="sec-businesses" aria-labelledby="sec-businesses-title" className="px-4">
      <Link
        to="/businesses"
        className="group relative flex min-h-28 items-center gap-1 overflow-hidden rounded-panel border border-border bg-linear-to-r from-tile-green to-mint-hero py-3 pr-3 pl-4 shadow-card md:min-h-44 md:pr-6 md:pl-8"
      >
        <span className="relative z-1 flex w-2/5 shrink-0 flex-col gap-1 text-brand-green-dark">
          <SectionHeading id="sec-businesses-title">{t('home.exploreLocalBusinesses')}</SectionHeading>
          <span className="text-caption leading-snug text-ink md:text-reading">
            {t('home.discoverShopsServicesAndTrusted')}
          </span>
        </span>
        <span className="flex h-full min-w-0 flex-1 justify-center self-end">
          <HomePicture name="local-business" className="max-h-40 w-full object-contain object-bottom" />
        </span>
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-brand-green-dark shadow-card transition-transform group-hover:translate-x-0.5 md:h-control md:w-control">
          <Icon name="arrow_forward" size={20} />
        </span>
      </Link>
    </section>
  );
}
