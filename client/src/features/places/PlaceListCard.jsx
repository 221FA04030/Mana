import { Badge } from '../../components/Badge.jsx';
import { PosterCard } from '../../components/PosterCard.jsx';
import { Rating } from '../../components/Rating.jsx';
import { CardFact, CardPrice, RowCard } from '../../components/RowCard.jsx';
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
      {parts.length > 0 && <CardFact icon="star">Known for {parts.join(', ')}</CardFact>}
      {where && <CardFact icon="location_on">{where}</CardFact>}
      {item.hours && <CardFact icon="schedule">{item.hours}</CardFact>}
    </>
  );
}

const Hotel = ({ item }) => {
  const known = (item.amenities ?? []).filter((key) => AMENITIES[key]);
  return (
    <>
      {item.address && <CardFact icon="location_on">{item.address}</CardFact>}
      {known.length > 0 && (
        <ul aria-label="What it has" className="flex flex-wrap gap-1 pt-0.5">
          {known.slice(0, 3).map((key) => (
            <li key={key} className="flex">
              <Badge tone="green">{AMENITIES[key].label}</Badge>
            </li>
          ))}
        </ul>
      )}
    </>
  );
};

/** A place in its feature's list: food and rooms under a wide photo with their prices, a shop beside its own. */
export function PlaceListCard({ item, savedIds }) {
  if (item.type === 'service') return <ProviderCard item={item} />;
  const type = PLACE_TYPES[item.type];
  const shared = {
    to: `/places/${item.id}`,
    kind: 'place',
    item,
    savedIds,
    icon: type.icon,
    open: 'View Details',
  };
  if (item.type === 'business') {
    return (
      <RowCard
        {...shared}
        eyebrow={item.category && <Badge tone="green">{item.category}</Badge>}
        aside={
          item.rating && (
            <span className="text-small">
              <Rating value={item.rating} />
            </span>
          )
        }
      >
        {item.address && <CardFact icon="location_on">{item.address}</CardFact>}
      </RowCard>
    );
  }
  const cost = costOf(item);
  const label = item.label ?? item.category;
  const Facts = item.type === 'hotel' ? Hotel : Food;
  return (
    <PosterCard
      {...shared}
      corner={label && <Badge tone="leaf">{label}</Badge>}
      foot={
        item.rating && (
          <span className="rounded-full bg-surface px-2.5 py-1 text-small leading-none shadow-card">
            <Rating value={item.rating} />
          </span>
        )
      }
      aside={cost && <CardPrice per={type.price}>{cost}</CardPrice>}
    >
      <Facts item={item} />
    </PosterCard>
  );
}
