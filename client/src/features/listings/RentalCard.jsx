import { Button } from '../../components/Button.jsx';
import { GridCard } from '../../components/GridCard.jsx';
import { Icon } from '../../components/Icon.jsx';
import { FUELS, GEARBOXES } from '../../config/listingTypes.js';
import { RENTAL_TYPES } from '../../config/rentals.js';
import { formatPrice, timeAgo } from '../../lib/format.js';

const KIND = { bike: 'Bike', car: 'Car' };
const PRICES = { hour: 'pricePerHour', week: 'pricePerWeek', month: 'pricePerMonth' };

/** Only what the owner said: seats, fuel and gearbox, or the kind of a vehicle without them and who drives. */
function specsOf(item) {
  const isCar = item.type === 'car';
  const { options } = RENTAL_TYPES[item.type].chips;
  const known = [
    { icon: 'person_fill', text: item.seats && `${item.seats} Seats` },
    { icon: 'local_gas_station', text: FUELS[item.fuel] },
    { icon: 'settings', text: GEARBOXES[item.gearbox] },
  ].filter(({ text }) => text);
  if (known.length > 1) return known;
  return [
    ...known,
    { icon: isCar ? 'directions_car' : 'two_wheeler', text: options[item.kind] },
    { icon: 'person', text: isCar && item.note },
  ];
}

/** A bike or car for rent. `rentedBy` is "hour", "week" or "month"; otherwise the price is for a day. */
export function RentalCard({ item, rentedBy, savedIds }) {
  const to = `/listings/${item.id}`;
  const icon = item.type === 'car' ? 'directions_car' : 'two_wheeler';
  const other = item[PRICES[rentedBy]];
  const isBooked = item.isAvailable === false;
  return (
    <GridCard
      to={to}
      kind="listing"
      item={item}
      savedIds={savedIds}
      icon={icon}
      corner={
        <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-micro font-bold text-ink shadow-card">
          <Icon name={icon} size={14} className="text-brand-green" />
          {KIND[item.type]}
        </span>
      }
      price={formatPrice(other || item.pricePerDay)}
      per={`/ ${other ? rentedBy : 'day'}`}
      badge={isBooked ? 'Booked' : 'Available'}
      facts={specsOf(item)}
      place={item.locality}
      time={item.createdAt && timeAgo(item.createdAt)}
      action={
        !isBooked && (
          <Button to={to} variant="outline" size="sm" className="flex-1 whitespace-nowrap">
            <span>
              Book Now<span className="sr-only">: {item.name}</span>
            </span>
            <Icon name="arrow_forward" size={14} />
          </Button>
        )
      }
    />
  );
}
