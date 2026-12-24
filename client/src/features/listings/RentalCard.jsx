import { Badge } from '../../components/Badge.jsx';
import { GridCard } from '../../components/GridCard.jsx';
import { FUELS, GEARBOXES } from '../../config/listingTypes.js';
import { RENTAL_TYPES } from '../../config/rentals.js';
import { formatPrice, timeAgo } from '../../lib/format.js';

const KIND = { bike: 'Bike', car: 'Car' };
const PRICES = { hour: 'pricePerHour', week: 'pricePerWeek', month: 'pricePerMonth' };

/** Two facts, and only what the owner said: seats and gearbox first, then fuel, what kind it is and who drives. */
const specsOf = (item) =>
  [
    { icon: 'groups', text: item.seats && `${item.seats} Seater` },
    { icon: 'auto_transmission', text: GEARBOXES[item.gearbox] },
    { icon: 'local_gas_station', text: FUELS[item.fuel] },
    {
      icon: item.type === 'car' ? 'directions_car' : 'two_wheeler',
      text: RENTAL_TYPES[item.type].chips.options[item.kind],
    },
    { icon: 'person', text: item.type === 'car' && item.note },
  ]
    .filter(({ text }) => text)
    .slice(0, 2);

/** A bike or car for rent. `rentedBy` is "hour", "week" or "month"; otherwise the price is for a day. */
export function RentalCard({ item, rentedBy, savedIds }) {
  const other = item[PRICES[rentedBy]];
  return (
    <GridCard
      to={`/listings/${item.id}`}
      kind="listing"
      item={item}
      savedIds={savedIds}
      isLandscape
      icon={item.type === 'car' ? 'directions_car' : 'two_wheeler'}
      corner={item.isAvailable === false && <Badge tone="dark">Booked</Badge>}
      price={formatPrice(other || item.pricePerDay)}
      per={`/ ${other ? rentedBy : 'day'}`}
      badge={KIND[item.type]}
      facts={specsOf(item)}
      place={item.locality}
      time={item.createdAt && timeAgo(item.createdAt)}
    />
  );
}
