import { Link } from 'react-router-dom';
import { Photo } from '../../../components/Photo.jsx';
import { joinParts } from '../../../lib/format.js';

const food = (place) => [place.label, place.detail];
const DESCRIBE = {
  business: (place) => [place.category, place.address],
  service: (place) => [place.trade, place.locality],
  'street-food': food,
  restaurant: food,
};

const Rating = ({ value }) => (
  <span className="shrink-0 text-[14px] font-bold tabular-nums">
    <span aria-hidden="true" className="text-leaf">
      ★{' '}
    </span>
    <span className="sr-only">Rated </span>
    {value.toFixed(1)}
  </span>
);

/**
 * One place in a Home list. Its photo leads when its owner added one. Without one it is a plain line of
 * text: a stock picture here would pass for the real shop.
 */
export function PlaceEntry({ place }) {
  return (
    <article className="relative flex items-center gap-3 border-t border-border py-3.5">
      {place.imageUrl && (
        <Photo src={place.imageUrl} icon="storefront" tile="green" className="h-20 w-24 rounded-lg" />
      )}
      <div className="min-w-0 flex-1">
        <h3 className="flex items-baseline justify-between gap-3 text-[16px] font-bold">
          {/* The link covers the row; the Call link sits above it. */}
          <Link to={`/places/${place.id}`} className="min-w-0 after:absolute after:inset-0 hover:underline">
            {place.name}
          </Link>
          {place.rating && <Rating value={place.rating} />}
        </h3>
        <p className="text-[14px] text-ink-muted">{joinParts(...DESCRIBE[place.type](place))}</p>
      </div>
      {place.phone && (
        <a
          href={`tel:${place.phone}`}
          aria-label={`Call ${place.name}`}
          className="relative z-1 inline-flex h-11 shrink-0 items-center rounded-lg border border-border bg-surface px-4 text-[14px] font-semibold text-brand-green hover:border-leaf"
        >
          Call
        </a>
      )}
    </article>
  );
}
