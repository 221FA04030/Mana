import { Link } from 'react-router-dom';
import { Icon } from './Icon.jsx';
import { NoPhoto } from './NoPhoto.jsx';
import { Photo } from './Photo.jsx';
import { Rating } from './Rating.jsx';
import { SaveButton } from './SaveButton.jsx';
import { pulseClass } from './Skeleton.jsx';
import { cardClass } from './surfaces.js';

const LOOKS = {
  /** A picture people choose by: food, rooms, homes. */
  photo: { frame: 'p-2', media: 'min-h-32 w-2/5 max-w-44' },
  /** Someone to call or a shop to visit, whose picture says less. */
  small: { frame: 'items-center p-3', media: 'h-20 w-20' },
};

/** One fact with its icon, on one line. */
export const CardFact = ({ icon, children }) => (
  <p className="flex min-w-0 items-center gap-1 text-small text-ink-muted">
    <Icon name={icon} size={15} className="text-brand-green" />
    <span className="truncate">{children}</span>
  </p>
);

/** What it costs, with what that is for in smaller words. */
export const CardPrice = ({ per, children }) => (
  <p className="text-lead leading-tight font-extrabold text-brand-green tabular-nums">
    {children}
    {per && <span className="text-caption font-semibold text-ink-muted"> {per}</span>}
  </p>
);

/** The heart on a card, once it is known what this person has saved. */
export const CardHeart = ({ kind, item, savedIds, isFlat }) =>
  savedIds && (
    <SaveButton kind={kind} item={{ ...item, isSaved: savedIds.includes(item.id) }} isIcon isFlat={isFlat} />
  );

/**
 * Something in a list, its photo beside its facts. The name's link covers the card; the heart and `action` sit
 * above it. `eyebrow` says what kind of thing it is.
 */
export function RowCard({
  to,
  state,
  kind,
  item,
  savedIds,
  icon,
  look = 'photo',
  eyebrow,
  action,
  children,
}) {
  const { frame, media } = LOOKS[look];
  const isSmall = look === 'small';
  const heart = <CardHeart kind={kind} item={item} savedIds={savedIds} isFlat={isSmall} />;
  return (
    <article className={`group relative flex h-full gap-3 ${frame} ${cardClass}`}>
      <div className={`relative shrink-0 overflow-hidden rounded-control ${media}`}>
        {item.imageUrl ? (
          <Photo
            src={item.imageUrl}
            alt=""
            icon={icon}
            tile="green"
            className="absolute inset-0 h-full w-full"
          />
        ) : (
          <NoPhoto icon={icon} className="absolute inset-0" />
        )}
        {!isSmall && savedIds && <span className="absolute top-1.5 right-1.5 z-1 flex">{heart}</span>}
        {!isSmall && item.rating && (
          <span className="absolute bottom-1.5 left-1.5 rounded-full bg-surface px-2 py-1 text-caption leading-none shadow-card">
            <Rating value={item.rating} />
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 py-0.5">
        {eyebrow && <p className="truncate text-caption font-bold text-brand-green">{eyebrow}</p>}
        <h3 className="line-clamp-2 text-reading leading-tight font-bold break-words text-ink">
          <Link
            to={to}
            state={state}
            className="after:absolute after:inset-0 after:rounded-card after:content-['']"
          >
            {item.name ?? item.title}
          </Link>
        </h3>
        {children}
      </div>
      {isSmall && (savedIds || action) && (
        <div className="relative z-1 flex shrink-0 flex-col items-end justify-center gap-1">
          {heart}
          {action}
        </div>
      )}
    </article>
  );
}

const Bones = ({ look }) => {
  const { frame, media } = LOOKS[look];
  return (
    <div className={`flex h-full gap-3 ${frame} ${cardClass}`}>
      <div className={`shrink-0 rounded-control bg-tile-gray motion-safe:animate-pulse ${media}`} />
      <div className="flex flex-1 flex-col gap-2 py-1">
        <div className={`h-3 w-1/3 ${pulseClass}`} />
        <div className={`h-4 w-3/4 ${pulseClass}`} />
        <div className={`h-3 w-1/2 ${pulseClass}`} />
      </div>
    </div>
  );
};
/** What stands for these cards while they load. */
export const RowCardSkeleton = () => <Bones look="photo" />;
export const SmallCardSkeleton = () => <Bones look="small" />;
