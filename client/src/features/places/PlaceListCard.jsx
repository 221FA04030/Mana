import { Badge } from '../../components/Badge.jsx';
import { Rating } from '../../components/Rating.jsx';
import { CardFact, RowCard } from '../../components/RowCard.jsx';
import { AMENITIES, PLACE_TYPES } from '../../config/placeTypes.js';
import { formatPrice } from '../../lib/format.js';
import { ProviderCard } from '../providers/ProviderCard.jsx';

const costOf = ({ priceFrom, priceTo }) =>
  priceFrom && [priceFrom, priceTo].filter(Boolean).map(formatPrice).join('–');

/** The API joins what a kitchen is known for and where it is: "Dum Biryani · Bose Road", or only the second. */
function Food({ item }) {
  const parts = (item.detail ?? '').split(' · ').filter(Boolean);
  const where = parts.pop();
  return (
    <>
      {parts.length > 0 && <CardFact icon="restaurant">{parts.join(', ')}</CardFact>}
      {where && <CardFact icon="location_on">{where}</CardFact>}
      {item.hours && <CardFact icon="schedule">{item.hours}</CardFact>}
    </>
  );
}

const Address = ({ item }) => item.address && <CardFact icon="location_on">{item.address}</CardFact>;

const FACTS = { 'street-food': Food, restaurant: Food, hotel: Address, business: Address };

/** A place in its feature's list: somewhere to eat, stay or shop. A worker to call has a card of their own. */
export function PlaceListCard({ item, savedIds }) {
  if (item.type === 'service') return <ProviderCard item={item} />;
  const type = PLACE_TYPES[item.type];
  const Facts = FACTS[item.type];
  const label = item.label ?? item.category;
  const badges = [
    label,
    ...(item.amenities ?? [])
      .filter((key) => AMENITIES[key])
      .slice(0, 2)
      .map((key) => AMENITIES[key].label),
  ].filter(Boolean);
  return (
    <RowCard
      to={`/places/${item.id}`}
      kind="place"
      item={item}
      savedIds={savedIds}
      icon={type.icon}
      price={costOf(item)}
      per={type.price}
      foot={
        badges.length > 0 &&
        badges.map((name) => (
          <Badge key={name} tone="green">
            {name}
          </Badge>
        ))
      }
    >
      {item.rating && (
        <p className="flex text-small">
          <Rating value={item.rating} />
        </p>
      )}
      <Facts item={item} />
    </RowCard>
  );
}
