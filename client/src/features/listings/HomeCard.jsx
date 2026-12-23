import { Badge } from '../../components/Badge.jsx';
import { CardFact, RowCard } from '../../components/RowCard.jsx';
import { FURNISHING, LISTING_TYPES } from '../../config/listingTypes.js';
import { formatPrice } from '../../lib/format.js';

const { options: KINDS } = LISTING_TYPES.house.chips;

/** Who it suits, where the owner said: the API's tag is "2 BHK · Family", or without the second part. */
const suitsOf = ({ tag }) => tag?.split(' · ')[1];

/** A home for rent in its list. */
export function HomeCard({ item, savedIds }) {
  const furnishing = FURNISHING[item.furnishing];
  const badges = [KINDS[item.kind], suitsOf(item)].filter(Boolean);
  return (
    <RowCard
      to={`/listings/${item.id}`}
      kind="listing"
      item={item}
      savedIds={savedIds}
      icon="home_work"
      price={formatPrice(item.rentPerMonth)}
      per="/ month"
      foot={
        badges.length > 0 &&
        badges.map((name) => (
          <Badge key={name} tone="green">
            {name}
          </Badge>
        ))
      }
    >
      {item.address && <CardFact icon="location_on">{item.address}</CardFact>}
      {furnishing && <CardFact icon="weekend">{furnishing}</CardFact>}
    </RowCard>
  );
}
