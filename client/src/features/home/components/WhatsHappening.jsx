import megaphone from '../../../assets/lucide/megaphone.svg?raw';
import { Badge } from '../../../components/Badge.jsx';
import { CardLink } from '../../../components/CardLink.jsx';
import { Icon } from '../../../components/Icon.jsx';
import { Photo } from '../../../components/Photo.jsx';
import { LoadError } from '../../../components/StateCard.jsx';
import { cardClass } from '../../../components/surfaces.js';
import { useSwitchedOff } from '../../auth/useModules.js';
import { happenings } from '../happenings.js';
import { HomePicture } from './HomePicture.jsx';
import { Rail, Section } from './Section.jsx';
import { t } from '../../../i18n/t.js';

const PICTURE = 'aspect-hero-card w-full object-cover';

function HappeningCard({ card }) {
  const { to, kind, title, meta, metaIcon, imageUrl, picture, icon, tile } = card;
  return (
    <CardLink to={to}>
      <article className={`h-full overflow-hidden ${cardClass}`}>
        <div className="relative">
          {picture ? (
            <HomePicture name={picture} className={PICTURE} />
          ) : (
            <Photo src={imageUrl} icon={icon} tile={tile} className={PICTURE} />
          )}
          <span className="absolute bottom-1.5 left-1.5">
            <Badge tone="leaf">{kind}</Badge>
          </span>
        </div>
        <div className="flex flex-col gap-1.5 p-2 md:p-3">
          <h3 className="line-clamp-2 min-h-8 text-small leading-snug font-bold break-words text-ink md:text-reading">
            {title}
          </h3>
          <p className="flex items-center gap-1 text-caption text-ink-muted md:text-small">
            <Icon name={metaIcon} size={14} className="text-brand-green" />
            <span className="truncate">{meta}</span>
          </p>
        </div>
      </article>
    </CardLink>
  );
}

/** The next event, an offer and the latest post. `query` is Home's one request. */
export function WhatsHappening({ query: { data, isError, error, refetch } }) {
  const off = useSwitchedOff();
  return (
    <Section
      id="sec-happening"
      title={t('home.whatsHappeningInTenali')}
      about={t('home.eventsOffersAndLocalUpdates')}
      seeAll="/promotions"
      svg={megaphone}
    >
      {isError && !data ? (
        <div className="px-4">
          <LoadError title={t('home.localUpdatesDidntLoad')} error={error} onRetry={refetch} />
        </div>
      ) : (
        <Rail
          items={data ? happenings(data, off) : []}
          isLoading={!data}
          skeleton="h-card-update-tall min-w-card-update flex-1"
          empty={t('home.nothingHereRightNow')}
        >
          {(card) => (
            <li key={card.kind} className="min-w-card-update flex-1">
              <HappeningCard card={card} />
            </li>
          )}
        </Rail>
      )}
    </Section>
  );
}
