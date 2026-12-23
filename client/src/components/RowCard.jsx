import { Link } from 'react-router-dom';
import { Icon } from './Icon.jsx';
import { NoPhoto } from './NoPhoto.jsx';
import { Photo } from './Photo.jsx';
import { SaveButton } from './SaveButton.jsx';
import { pulseClass } from './Skeleton.jsx';
import { cardClass } from './surfaces.js';

/** One fact with its icon, on one line. */
export const CardFact = ({ icon, children }) => (
  <p className="flex min-w-0 items-center gap-1 text-small text-ink-muted">
    <Icon name={icon} size={15} className="text-brand-green" />
    <span className="truncate">{children}</span>
  </p>
);

/**
 * Something in a list, drawn like what is for sale in Buy & Sell: its photo, with the heart on it, beside its facts. The
 * name's link covers the card. `corner` lies over the photo, `per` says what the price is for, `foot` is the badges below.
 */
export function RowCard({ to, kind, item, savedIds, icon, corner, price, per, foot, children }) {
  return (
    <article className={`group relative flex h-full gap-3 p-2 ${cardClass}`}>
      <div className="relative min-h-28 w-2/5 max-w-44 shrink-0 overflow-hidden rounded-control">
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
        {corner && <span className="absolute top-1.5 left-1.5 flex">{corner}</span>}
        {kind && savedIds && (
          <span className="absolute top-1.5 right-1.5 z-1 flex">
            <SaveButton kind={kind} item={{ ...item, isSaved: savedIds.includes(item.id) }} isIcon />
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 py-1 pr-1">
        <h3 className="line-clamp-2 text-reading leading-tight font-bold break-words text-ink">
          <Link to={to} className="after:absolute after:inset-0 after:rounded-card after:content-['']">
            {item.name ?? item.title}
          </Link>
        </h3>
        {price && (
          <p className="text-title leading-tight font-extrabold text-brand-green tabular-nums">
            {price}
            {per && <span className="text-caption font-semibold text-ink-muted"> {per}</span>}
          </p>
        )}
        {children}
        {foot && <div className="mt-auto flex flex-wrap items-center gap-1 pt-0.5">{foot}</div>}
      </div>
    </article>
  );
}

/** What stands for these cards while they load. */
export const RowCardSkeleton = () => (
  <div className={`flex h-full gap-3 p-2 ${cardClass}`}>
    <div className="h-28 w-2/5 max-w-44 shrink-0 rounded-control bg-tile-gray motion-safe:animate-pulse" />
    <div className="flex flex-1 flex-col gap-2 py-1">
      <div className={`h-4 w-3/4 ${pulseClass}`} />
      <div className={`h-4 w-1/3 ${pulseClass}`} />
      <div className={`h-3 w-1/2 ${pulseClass}`} />
    </div>
  </div>
);
