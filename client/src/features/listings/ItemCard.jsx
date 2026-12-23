import { Link } from 'react-router-dom';
import { Badge } from '../../components/Badge.jsx';
import { Icon } from '../../components/Icon.jsx';
import { NoPhoto } from '../../components/NoPhoto.jsx';
import { Photo } from '../../components/Photo.jsx';
import { SaveButton } from '../../components/SaveButton.jsx';
import { cardClass } from '../../components/surfaces.js';
import { CONDITIONS } from '../../config/listingTypes.js';
import { formatPrice, timeAgo } from '../../lib/format.js';

const Fact = ({ icon, children }) => (
  <p className="flex min-w-0 items-center gap-1 text-small text-ink-muted">
    <Icon name={icon} size={15} className="text-brand-green" />
    <span className="truncate">{children}</span>
  </p>
);

/** Something for sale, its photo beside its facts. The name's link covers the card; the heart sits above it. */
export function ItemCard({ item, savedIds }) {
  return (
    <article className={`group relative flex h-full gap-3 p-2 ${cardClass}`}>
      <div className="relative min-h-28 w-2/5 max-w-44 shrink-0 overflow-hidden rounded-control">
        {item.imageUrl ? (
          <Photo
            src={item.imageUrl}
            alt=""
            icon="sell"
            tile="green"
            className="absolute inset-0 h-full w-full"
          />
        ) : (
          <NoPhoto icon="sell" className="absolute inset-0" />
        )}
        {savedIds && (
          <span className="absolute top-1.5 right-1.5 z-1 flex">
            <SaveButton kind="listing" item={{ ...item, isSaved: savedIds.includes(item.id) }} isIcon />
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 py-1 pr-1">
        <h3 className="line-clamp-2 text-reading leading-tight font-bold break-words text-ink">
          <Link
            to={`/listings/${item.id}`}
            className="after:absolute after:inset-0 after:rounded-card after:content-['']"
          >
            {item.title}
          </Link>
        </h3>
        <p className="text-title leading-tight font-extrabold text-brand-green tabular-nums">
          {formatPrice(item.price)}
        </p>
        {item.locality && <Fact icon="location_on">{item.locality}</Fact>}
        {item.createdAt && <Fact icon="schedule">{timeAgo(item.createdAt)}</Fact>}
        {CONDITIONS[item.condition] && (
          <span className="mt-auto flex pt-0.5">
            <Badge tone="green">{CONDITIONS[item.condition]}</Badge>
          </span>
        )}
      </div>
    </article>
  );
}
