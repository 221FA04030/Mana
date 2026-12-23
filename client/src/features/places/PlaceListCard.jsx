import { Badge } from '../../components/Badge.jsx';
import { Button } from '../../components/Button.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Rating } from '../../components/Rating.jsx';
import { CardFact, CardPrice, RowCard } from '../../components/RowCard.jsx';
import { AMENITIES, PLACE_TYPES } from '../../config/placeTypes.js';
import { formatPrice } from '../../lib/format.js';

const costOf = ({ priceFrom, priceTo }) =>
  priceFrom && [priceFrom, priceTo].filter(Boolean).map(formatPrice).join('–');
const Cost = ({ item }) => {
  const cost = costOf(item);
  return cost ? <CardPrice per={PLACE_TYPES[item.type].price}>{cost}</CardPrice> : null;
};

const Food = ({ item }) => (
  <>
    {item.detail && <p className="line-clamp-2 text-small text-ink-muted">{item.detail}</p>}
    {item.hours && <CardFact icon="schedule">{item.hours}</CardFact>}
    <div className="mt-auto pt-0.5">
      <Cost item={item} />
    </div>
  </>
);

const Hotel = ({ item }) => {
  const known = (item.amenities ?? []).filter((key) => AMENITIES[key]);
  return (
    <>
      {item.address && <CardFact icon="location_on">{item.address}</CardFact>}
      {known.length > 0 && (
        <ul aria-label="What it has" className="flex flex-wrap gap-1">
          {known.slice(0, 3).map((key) => (
            <li key={key}>
              <Badge tone="green">{AMENITIES[key].label}</Badge>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-auto pt-0.5">
        <Cost item={item} />
      </div>
    </>
  );
};

const Shop = ({ item }) => item.address && <CardFact icon="location_on">{item.address}</CardFact>;

const Worker = ({ item }) => (
  <div className="flex min-w-0 items-center gap-2 text-small">
    {item.locality && <CardFact icon="location_on">{item.locality}</CardFact>}
    {item.rating && <Rating value={item.rating} />}
  </div>
);

const TYPES = {
  'street-food': { Facts: Food },
  restaurant: { Facts: Food },
  hotel: { Facts: Hotel },
  business: { Facts: Shop, look: 'small' },
  service: { Facts: Worker, look: 'small' },
};

/** A place in its feature's list: food and rooms with their prices, a shop with its address, a worker to call. */
export function PlaceListCard({ item, savedIds }) {
  const { Facts, look } = TYPES[item.type];
  return (
    <RowCard
      to={`/places/${item.id}`}
      kind="place"
      item={item}
      savedIds={savedIds}
      icon={PLACE_TYPES[item.type].icon}
      look={look}
      eyebrow={item.label ?? item.category ?? item.trade}
      action={
        item.type === 'service' &&
        item.phone && (
          <Button href={`tel:${item.phone}`} aria-label={`Call ${item.name}`} size="sm">
            <Icon name="call" size={16} />
            Call
          </Button>
        )
      }
    >
      <Facts item={item} />
    </RowCard>
  );
}
