import { Badge } from '../../components/Badge.jsx';
import { GridCard } from '../../components/GridCard.jsx';
import { FUELS, GEARBOXES } from '../../config/listingTypes.js';
import { RENTAL_TYPES } from '../../config/rentals.js';
import { formatPrice, timeAgo } from '../../lib/format.js';
import { fromServer, t, words } from '../../i18n/t.js';
import { localityName } from '../../config/localities.js';

const KIND = words({ bike: 'common.bike', car: 'common.car' });
const DURATION = words({ hour: 'listings.hour', week: 'listings.week', month: 'listings.month' });
const PRICES = { hour: 'pricePerHour', week: 'pricePerWeek', month: 'pricePerMonth' };

/** The card shows the first two, and only what the owner said: seats and gearbox first, then fuel, what kind it is and who drives. */
const specsOf = (item) => [
  { icon: 'groups', text: item.seats && t('listings.seatsSeater', { seats: item.seats }) },
  { icon: 'auto_transmission', text: GEARBOXES[item.gearbox] },
  { icon: 'local_gas_station', text: FUELS[item.fuel] },
  {
    icon: item.type === 'car' ? 'directions_car' : 'two_wheeler',
    text: RENTAL_TYPES[item.type].chips.options[item.kind],
  },
  { icon: 'person', text: item.type === 'car' && fromServer(item.note) },
];

/** A bike or car for rent. `rentedBy` is "hour", "week" or "month"; otherwise the price is for a day. */
export function RentalCard({ item, rentedBy, savedIds }) {
  const other = item[PRICES[rentedBy]];
  return (
    <GridCard
      to={`/listings/${item.id}`}
      kind="listing"
      item={item}
      savedIds={savedIds}
      icon={item.type === 'car' ? 'directions_car' : 'two_wheeler'}
      corner={item.isAvailable === false && <Badge tone="dark">{t('common.booked')}</Badge>}
      price={formatPrice(other || item.pricePerDay)}
      per={`/ ${other ? DURATION[rentedBy] : t('listings.day')}`}
      badge={KIND[item.type]}
      facts={specsOf(item)}
      place={localityName(item.locality)}
      time={item.createdAt && timeAgo(item.createdAt)}
    />
  );
}
