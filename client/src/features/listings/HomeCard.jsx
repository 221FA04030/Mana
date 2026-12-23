import { GridCard } from '../../components/GridCard.jsx';
import { FURNISHING, LISTING_TYPES } from '../../config/listingTypes.js';
import { formatPrice, timeAgo } from '../../lib/format.js';

const { options: KINDS } = LISTING_TYPES.house.chips;

/** Who it suits, where the owner said: the API's tag is "2 BHK · Family", or without the second part. */
const suitsOf = ({ tag }) => tag?.split(' · ')[1];

/** A home for rent. */
export const HomeCard = ({ item, savedIds }) => (
  <GridCard
    to={`/listings/${item.id}`}
    kind="listing"
    item={item}
    savedIds={savedIds}
    icon="home_work"
    price={formatPrice(item.rentPerMonth)}
    per="/ month"
    badge={KINDS[item.kind]}
    facts={[
      { icon: 'bed', text: item.bedrooms && `${item.bedrooms} BHK` },
      { icon: 'weekend', text: FURNISHING[item.furnishing] },
      { icon: 'group', text: suitsOf(item) },
    ]}
    place={item.locality ?? item.address}
    time={item.createdAt && timeAgo(item.createdAt)}
  />
);
