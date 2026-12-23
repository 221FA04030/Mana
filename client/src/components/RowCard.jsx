import { Link } from 'react-router-dom';
import { Button } from './Button.jsx';
import { Icon } from './Icon.jsx';
import { NoPhoto } from './NoPhoto.jsx';
import { Photo } from './Photo.jsx';
import { SaveButton } from './SaveButton.jsx';
import { pulseClass } from './Skeleton.jsx';
import { panelClass } from './surfaces.js';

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
 * Something in a list, its square photo beside its facts: a shop, an offer. The name's link covers the card; the heart
 * and the button, which says `open`, sit above it. `eyebrow` says what kind of thing it is, `aside` stands by the button.
 */
export function RowCard({ to, kind, item, savedIds, icon, eyebrow, open, aside, children }) {
  const name = item.name ?? item.title;
  const hasHeart = Boolean(kind && savedIds);
  return (
    <article className={`group relative flex h-full gap-3.5 p-3 ${panelClass}`}>
      <div className="relative min-h-28 w-28 shrink-0 self-stretch overflow-hidden rounded-card">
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
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className={`flex min-h-6 flex-wrap items-center gap-1 ${hasHeart ? 'pr-9' : ''}`}>{eyebrow}</div>
        <h3
          className={`line-clamp-2 text-lead leading-tight font-bold break-words text-ink ${hasHeart ? 'pr-6' : ''}`}
        >
          <Link to={to} className="after:absolute after:inset-0 after:rounded-panel after:content-['']">
            {name}
          </Link>
        </h3>
        {children}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1.5">
          {aside}
          <Button to={to} variant="outline" size="sm" className="relative z-1 ml-auto whitespace-nowrap">
            <span>
              {open}
              <span className="sr-only">: {name}</span>
            </span>
            <Icon name="arrow_forward" size={16} />
          </Button>
        </div>
      </div>
      {hasHeart && (
        <span className="absolute top-1.5 right-1.5 z-1 flex">
          <CardHeart kind={kind} item={item} savedIds={savedIds} isFlat />
        </span>
      )}
    </article>
  );
}

/** What stands for these cards while they load. */
export const RowCardSkeleton = () => (
  <div className={`flex h-full gap-3.5 p-3 ${panelClass}`}>
    <div className="h-28 w-28 shrink-0 rounded-card bg-tile-gray motion-safe:animate-pulse" />
    <div className="flex flex-1 flex-col gap-2 py-1">
      <div className={`h-3 w-1/3 ${pulseClass}`} />
      <div className={`h-4 w-3/4 ${pulseClass}`} />
      <div className={`h-3 w-1/2 ${pulseClass}`} />
    </div>
  </div>
);
