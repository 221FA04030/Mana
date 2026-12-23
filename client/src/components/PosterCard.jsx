import { Link } from 'react-router-dom';
import { Button } from './Button.jsx';
import { Icon } from './Icon.jsx';
import { NoPhoto } from './NoPhoto.jsx';
import { Photo } from './Photo.jsx';
import { CardHeart } from './RowCard.jsx';
import { pulseClass } from './Skeleton.jsx';
import { cardClass } from './surfaces.js';

const LOOKS = {
  plain: { frame: cardClass, picture: 'aspect-video w-full' },
  large: { frame: cardClass.replace('rounded-card', 'rounded-panel'), picture: 'aspect-3/2 w-full' },
};

/**
 * Something in a list under its own wide picture: a home, an event. `corner` and `foot` lie over the picture. The
 * name's link covers the card; the heart and the button, which says `open`, sit above it. `isLarge` is a home's: a taller picture, rounder corners and an arrow on the button.
 */
export function PosterCard({
  to,
  kind,
  item,
  savedIds,
  icon,
  corner,
  foot,
  eyebrow,
  open,
  aside,
  isLarge = false,
  children,
}) {
  const { frame, picture } = LOOKS[isLarge ? 'large' : 'plain'];
  const name = item.name ?? item.title;
  return (
    <article className={`group relative flex h-full flex-col overflow-hidden ${frame}`}>
      <div className="relative">
        {item.imageUrl ? (
          <Photo src={item.imageUrl} alt="" icon={icon} tile="green" className={picture} />
        ) : (
          <NoPhoto icon={icon} className={picture} />
        )}
        {corner && <span className="absolute top-2.5 left-2.5 flex">{corner}</span>}
        <span className="absolute top-2.5 right-2.5 z-1 flex">
          <CardHeart kind={kind} item={item} savedIds={savedIds} />
        </span>
        {foot && <span className="absolute bottom-2.5 left-2.5 flex">{foot}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        {eyebrow && <p className="text-caption font-bold text-brand-green">{eyebrow}</p>}
        <h3 className="line-clamp-2 text-lead leading-tight font-bold break-words text-ink">
          <Link to={to} className="after:absolute after:inset-0 after:content-['']">
            {name}
          </Link>
        </h3>
        {children}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
          {aside}
          <Button
            to={to}
            variant="outline"
            size={isLarge ? 'md' : 'sm'}
            className="relative z-1 ml-auto whitespace-nowrap"
          >
            <span>
              {open}
              <span className="sr-only">: {name}</span>
            </span>
            {isLarge && <Icon name="arrow_forward" size={16} />}
          </Button>
        </div>
      </div>
    </article>
  );
}

export const PosterCardSkeleton = () => (
  <div className={`overflow-hidden ${cardClass}`}>
    <div className={`bg-tile-gray motion-safe:animate-pulse ${LOOKS.plain.picture}`} />
    <div className="flex flex-col gap-2 p-3">
      <div className={`h-4 w-3/4 ${pulseClass}`} />
      <div className={`h-3 w-1/2 ${pulseClass}`} />
      <div className={`h-7 w-1/3 ${pulseClass}`} />
    </div>
  </div>
);
