import { GridCard } from '../../components/GridCard.jsx';
import { AMENITIES, PLACE_TYPES } from '../../config/placeTypes.js';
import { formatPrice } from '../../lib/format.js';
import { ProviderCard } from '../providers/ProviderCard.jsx';
import { fromServer } from '../../i18n/t.js';

const costOf = ({ priceFrom, priceTo }) =>
  priceFrom && [priceFrom, priceTo].filter(Boolean).map(formatPrice).join('–');

/** The API joins what a kitchen is known for and where it is: "Dum Biryani · Bose Road", or only the second. */
function food({ detail, hours }) {
  const parts = (detail ?? '').split(' · ').filter(Boolean);
  const place = parts.pop();
  return {
    place,
    facts: [
      { icon: 'restaurant', text: parts.join(', ') },
      { icon: 'schedule', text: hours },
    ],
  };
}

const FACTS = {
  'street-food': food,
  restaurant: food,
  hotel: ({ address, amenities = [] }) => ({
    place: address,
    facts: amenities
      .filter((key) => AMENITIES[key])
      .map((key) => ({ icon: AMENITIES[key].icon, text: AMENITIES[key].label })),
  }),
  business: ({ address }) => ({ place: address }),
};

/** A place in its feature's list: somewhere to eat, stay or shop. A worker to call has buttons of their own. */
export function PlaceListCard({ item, savedIds }) {
  if (item.type === 'service') return <ProviderCard item={item} />;
  const type = PLACE_TYPES[item.type];
  return (
    <GridCard
      to={`/places/${item.id}`}
      kind="place"
      item={item}
      savedIds={savedIds}
      icon={type.icon}
      score={{ value: item.rating }}
      price={costOf(item)}
      per={type.price}
      badge={fromServer(item.label ?? item.category)}
      {...FACTS[item.type](item)}
    />
  );
}
