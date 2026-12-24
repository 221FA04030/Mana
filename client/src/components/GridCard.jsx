import { Link } from 'react-router-dom';
import { atCardSize } from '../lib/photoSrcSet.js';
import { Icon } from './Icon.jsx';
import { NoPhoto } from './NoPhoto.jsx';
import { Photo } from './Photo.jsx';
import { SaveButton } from './SaveButton.jsx';
import { pulseClass } from './Skeleton.jsx';
import { cardClass } from './surfaces.js';
import { t } from '../i18n/t.js';

const frameOf = (isWide) => `relative flex h-full p-1.5 ${isWide ? 'gap-1.5' : 'flex-col'} ${cardClass}`;
const mediaOf = (isWide) =>
  `relative shrink-0 overflow-hidden rounded-control ${isWide ? 'min-h-32 w-2/5' : 'aspect-7/4'}`;
/** So cards side by side keep one shape. */
const MOST_FACTS = 2;

const Fact = ({ icon, className = '', children }) => (
  <span className={`flex min-w-0 items-center gap-1 ${className}`}>
    <Icon name={icon} size={14} className="text-brand-green" />
    <span className="truncate">{children}</span>
  </span>
);

/** The score on the photo, with how many gave it where that is known. */
const Score = ({ value, count }) => (
  <span className="absolute right-1.5 bottom-1.5 inline-flex items-center gap-0.5 rounded-full bg-surface px-2 py-1 text-caption leading-none font-bold text-ink tabular-nums shadow-card">
    <Icon name="star_fill" size={13} className="text-star" />
    <span className="sr-only">{t('common.rated')} </span>
    {value.toFixed(1)}
    {count > 0 && (
      <span className="font-medium text-ink-muted">
        ({count}
        <span className="sr-only"> {t(count === 1 ? 'counts.review' : 'counts.reviews')}</span>)
      </span>
    )}
  </span>
);

/** How many photos there are, where the one shown is not all of them. */
const PhotoCount = ({ count }) => (
  <span className="absolute right-1.5 bottom-1.5 inline-flex items-center gap-0.5 rounded-full bg-surface px-2 py-1 text-caption leading-none font-bold text-ink tabular-nums shadow-card">
    <Icon name="image" size={13} className="text-brand-green" />
    {count}
    <span className="sr-only"> {t('common.photos')}</span>
  </span>
);

/**
 * Something in a list, two to a row on phones, from Docs/rental_refrence_image.png: a wide photo, the name, price and
 * badge, two facts, then place and time. Every feature gives its own facts, and what is missing leaves no gap. The name's link covers the card; the heart and `action` sit above it.
 * `isWide` puts the photo beside the facts, for lists with one to a row on phones.
 * `corner` and `sign` lie over the photo, `per` says what the price is for, `place` and `time` close the card.
 */
export function GridCard({
  to,
  state,
  kind,
  item,
  savedIds,
  heart,
  icon,
  corner,
  sign,
  score,
  price,
  per,
  badge,
  about,
  facts = [],
  place,
  time,
  action,
  children,
  isWide = false,
}) {
  const known = facts.filter(({ text }) => text).slice(0, isWide ? undefined : MOST_FACTS);
  return (
    <article className={`group ${frameOf(isWide)}`}>
      <div className={mediaOf(isWide)}>
        {item.imageUrl ? (
          <Photo
            src={atCardSize(item.imageUrl)}
            icon={icon}
            tile="green"
            className="absolute inset-0 h-full w-full"
          />
        ) : (
          <NoPhoto icon={icon} className="absolute inset-0" />
        )}
        {corner && <span className="absolute top-1.5 left-1.5 flex">{corner}</span>}
        {sign && <span className="absolute bottom-1.5 left-1.5 flex">{sign}</span>}
        {score?.value && <Score {...score} />}
        {!score?.value && item.imageUrl && item.photoCount > 1 && <PhotoCount count={item.photoCount} />}
        {(heart || (kind && savedIds)) && (
          <span className="absolute top-1.5 right-1.5 z-1 flex">
            {heart ?? (
              <SaveButton
                kind={kind}
                item={{ ...item, isSaved: savedIds.includes(item.id) }}
                isIcon
                isSmall
              />
            )}
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 px-1.5 pt-2 pb-1">
        <h3 className="line-clamp-2 text-body leading-tight font-bold break-words text-ink md:text-reading">
          <Link
            to={to}
            state={state}
            className="after:absolute after:inset-0 after:rounded-card after:content-['']"
          >
            {item.name ?? item.title}
          </Link>
        </h3>
        {(price || badge) && (
          <div className="flex flex-wrap items-center justify-between gap-1">
            {price && (
              <p className="text-lead leading-tight font-extrabold text-brand-green tabular-nums md:text-title">
                {price}
                {per && (
                  <span className="text-caption font-semibold whitespace-nowrap text-ink-muted"> {per}</span>
                )}
              </p>
            )}
            {badge && (
              <span className="max-w-full truncate rounded-full bg-meadow-soft px-1.5 py-0.5 md:px-2 text-micro font-bold text-brand-green-dark">
                {badge}
              </span>
            )}
          </div>
        )}
        {children}
        {about && (
          <p className={`${isWide ? 'line-clamp-2' : 'line-clamp-1'} text-small break-words text-ink-muted`}>
            {about}
          </p>
        )}
        {known.length > 0 && (
          <ul className="flex flex-wrap gap-x-2.5 gap-y-1 text-caption text-ink-muted">
            {known.map((fact) => (
              <li key={fact.icon} className="flex max-w-full min-w-0">
                <Fact icon={fact.icon}>{fact.text}</Fact>
              </li>
            ))}
          </ul>
        )}
        {(place || time) && (
          <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-1.5 text-caption text-ink-muted">
            {place && <Fact icon="location_on">{place}</Fact>}
            {time && (
              <Fact icon="schedule" className="shrink-0">
                {time}
              </Fact>
            )}
          </div>
        )}
        {action && <div className="relative z-1 flex gap-1.5">{action}</div>}
      </div>
    </article>
  );
}

/** What stands for these cards while they load. */
export const GridCardSkeleton = ({ isWide = false }) => (
  <div className={frameOf(isWide)}>
    <div className={`${mediaOf(isWide)} bg-tile-gray motion-safe:animate-pulse`} />
    <div className="flex flex-1 flex-col gap-2 px-1.5 pt-2 pb-1">
      <div className={`h-4 w-3/4 ${pulseClass}`} />
      <div className={`h-5 w-1/2 ${pulseClass}`} />
      <div className={`h-3 w-full ${pulseClass}`} />
    </div>
  </div>
);

export const WideCardSkeleton = () => <GridCardSkeleton isWide />;
