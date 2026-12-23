import { Badge } from '../../components/Badge.jsx';
import { CardFact, CardPrice, RowCard } from '../../components/RowCard.jsx';
import { FURNISHING } from '../../config/listingTypes.js';
import { formatPrice } from '../../lib/format.js';

/** A home for rent in its list. */
export const HomeCard = ({ item, savedIds }) => (
  <RowCard to={`/listings/${item.id}`} kind="listing" item={item} savedIds={savedIds} icon="home_work">
    <CardPrice per="/ month">{formatPrice(item.rentPerMonth)}</CardPrice>
    {item.address && <CardFact icon="location_on">{item.address}</CardFact>}
    {FURNISHING[item.furnishing] && <CardFact icon="weekend">{FURNISHING[item.furnishing]}</CardFact>}
    {item.tag && (
      <span className="mt-auto flex pt-0.5">
        <Badge tone="green">{item.tag}</Badge>
      </span>
    )}
  </RowCard>
);
