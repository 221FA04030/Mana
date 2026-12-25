import { GridCard } from '../../components/GridCard.jsx';
import { localityName } from '../../config/localities.js';
import { FOOD_CATEGORIES, STALL } from '../../config/streetFood.js';
import { formatPrice } from '../../lib/format.js';

/** A street food stall in a list: its food, what it costs, when it is open and where. */
export function StallCard({ item, savedIds }) {
  const prices = [...new Set([item.priceFrom, item.priceTo].filter(Boolean))].map(formatPrice);
  return (
    <GridCard
      to={`/street-food/${item.id}`}
      kind="stall"
      item={item}
      savedIds={savedIds}
      icon={STALL.icon}
      score={{ value: item.rating }}
      price={prices.join('–')}
      badge={FOOD_CATEGORIES[item.category]}
      facts={[
        { icon: 'restaurant', text: item.dishes?.join(', ') },
        { icon: 'schedule', text: item.hours },
      ]}
      place={localityName(item.locality)}
    />
  );
}
