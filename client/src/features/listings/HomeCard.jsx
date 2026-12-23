import { Badge } from '../../components/Badge.jsx';
import { PosterCard } from '../../components/PosterCard.jsx';
import { CardFact, CardPrice } from '../../components/RowCard.jsx';
import { FURNISHING, LISTING_TYPES } from '../../config/listingTypes.js';
import { formatPrice, joinParts } from '../../lib/format.js';

const { options: KINDS } = LISTING_TYPES.house.chips;

/** Who it suits, where the owner said: the API's tag is "2 BHK · Family", or without the second part. */
const suitsOf = ({ tag }) => tag?.split(' · ')[1];

/** A home for rent in its list, under a large photograph. */
export function HomeCard({ item, savedIds }) {
  const furnishing = FURNISHING[item.furnishing];
  const suits = suitsOf(item);
  const label = joinParts(KINDS[item.kind], suits);
  return (
    <PosterCard
      to={`/listings/${item.id}`}
      kind="listing"
      item={item}
      savedIds={savedIds}
      icon="home_work"
      corner={label && <Badge tone="leaf">{label}</Badge>}
      open="View Details"
      isLarge
      aside={<CardPrice per="/ month">{formatPrice(item.rentPerMonth)}</CardPrice>}
    >
      {item.address && <CardFact icon="location_on">{item.address}</CardFact>}
      {(furnishing || suits) && (
        <div className="flex min-w-0 items-center gap-3">
          {furnishing && <CardFact icon="weekend">{furnishing}</CardFact>}
          {furnishing && suits && <span aria-hidden="true" className="h-3.5 border-l border-border-strong" />}
          {suits && <CardFact icon="group">{suits}</CardFact>}
        </div>
      )}
    </PosterCard>
  );
}
