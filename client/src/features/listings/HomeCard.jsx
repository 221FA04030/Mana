import { Badge } from '../../components/Badge.jsx';
import { PosterCard } from '../../components/PosterCard.jsx';
import { CardFact, CardPrice } from '../../components/RowCard.jsx';
import { FURNISHING } from '../../config/listingTypes.js';
import { formatPrice } from '../../lib/format.js';

/** A home for rent in its list, under a large photograph. */
export const HomeCard = ({ item, savedIds }) => (
  <PosterCard
    to={`/listings/${item.id}`}
    kind="listing"
    item={item}
    savedIds={savedIds}
    icon="home_work"
    corner={item.tag && <Badge tone="leaf">{item.tag}</Badge>}
    open="View Details"
    aside={<CardPrice per="/ month">{formatPrice(item.rentPerMonth)}</CardPrice>}
  >
    {item.address && <CardFact icon="location_on">{item.address}</CardFact>}
    {FURNISHING[item.furnishing] && <CardFact icon="weekend">{FURNISHING[item.furnishing]}</CardFact>}
  </PosterCard>
);
