import { GridCard } from '../../components/GridCard.jsx';
import { CONDITIONS, LISTING_TYPES } from '../../config/listingTypes.js';
import { formatPrice, timeAgo } from '../../lib/format.js';
import { localityName } from '../../config/localities.js';

const { options: CATEGORIES, icons: ICONS } = LISTING_TYPES.product.chips;

/** Something for sale in Buy & Sell. */
export const ItemCard = ({ item, savedIds }) => (
  <GridCard
    to={`/listings/${item.id}`}
    kind="listing"
    item={item}
    savedIds={savedIds}
    icon="sell"
    price={formatPrice(item.price)}
    badge={CONDITIONS[item.condition]}
    facts={[{ icon: ICONS[item.category], text: CATEGORIES[item.category] }]}
    place={localityName(item.locality)}
    time={item.createdAt && timeAgo(item.createdAt)}
  />
);
