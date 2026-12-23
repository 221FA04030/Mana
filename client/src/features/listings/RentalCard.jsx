import { Link } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { Icon } from '../../components/Icon.jsx';
import { NoPhoto } from '../../components/NoPhoto.jsx';
import { Photo } from '../../components/Photo.jsx';
import { SaveButton } from '../../components/SaveButton.jsx';
import { pulseClass } from '../../components/Skeleton.jsx';
import { cardClass } from '../../components/surfaces.js';
import { FUELS, GEARBOXES } from '../../config/listingTypes.js';
import { RENTAL_TYPES } from '../../config/rentals.js';
import { formatPrice } from '../../lib/format.js';

const KIND = { bike: 'Bike', car: 'Car' };
const PRICES = { hour: 'pricePerHour', week: 'pricePerWeek', month: 'pricePerMonth' };
const frame = `relative flex h-full gap-2.5 p-2 ${cardClass}`;
const media = 'relative min-h-26 w-19/50 shrink-0 overflow-hidden rounded-control md:min-h-32';

/** Only what the owner said: seats, fuel and gearbox, or the kind and place of a vehicle without them. */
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
    { icon: isCar ? 'person' : 'location_on', text: item.note },
  ].filter(({ text }) => text);
}

/** One vehicle, its photo beside its facts. `rentedBy` is "hour", "week" or "month"; otherwise the price is for a day. */
export function RentalCard({ item, rentedBy, savedIds }) {
  const to = `/listings/${item.id}`;
  const icon = item.type === 'car' ? 'directions_car' : 'two_wheeler';
  const other = item[PRICES[rentedBy]];
  const isBooked = item.isAvailable === false;
  return (
    <article className={`group ${frame}`}>
      <div className={media}>
        {item.imageUrl ? (
          <Photo
            src={item.imageUrl}
            alt=""
            icon={icon}
            tile="green"
            className="absolute inset-0 h-full w-full"
          />
        ) : (
          <NoPhoto icon={icon} className="absolute inset-0" />
        )}
        <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-micro font-bold text-ink shadow-card">
          <Icon name={icon} size={14} className="text-brand-green" />
          {KIND[item.type]}
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 py-1 pr-1">
        <div className="flex items-start justify-between gap-1">
          <h3 className="line-clamp-2 min-w-0 text-reading leading-tight font-bold break-words text-ink">
            <Link to={to} className="after:absolute after:inset-0 after:rounded-card after:content-['']">
              {item.name}
            </Link>
          </h3>
          {savedIds && (
            <span className="relative z-1 -mt-2 -mr-1.5 -mb-2 flex shrink-0">
              <SaveButton
                kind="listing"
                item={{ ...item, isSaved: savedIds.includes(item.id) }}
                isIcon
                isFlat
              />
            </span>
          )}
        </div>
        <ul
          aria-label="About this vehicle"
          className="flex flex-wrap gap-x-2 gap-y-0.5 text-caption font-medium text-ink-muted"
        >
          {specsOf(item).map((spec) => (
            <li key={spec.icon} className="flex max-w-full min-w-0 items-center gap-0.5">
              <Icon name={spec.icon} size={13} />
              <span className="truncate">{spec.text}</span>
            </li>
          ))}
        </ul>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-1 gap-y-1.5 pt-1.5">
          <p className="text-lead font-extrabold whitespace-nowrap text-brand-green tabular-nums md:text-title">
            {formatPrice(other || item.pricePerDay)}
            <span className="text-caption font-semibold"> / {other ? rentedBy : 'day'}</span>
          </p>
          {isBooked ? (
            <span className="rounded-full bg-tile-gray px-3 py-1.5 text-small font-bold text-ink">
              Booked
            </span>
          ) : (
            <Button to={to} variant="outline" size="sm" className="relative z-1 whitespace-nowrap">
              <span>
                Book Now<span className="sr-only">: {item.name}</span>
              </span>
              <Icon name="arrow_forward" size={14} />
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

export const RentalCardSkeleton = () => (
  <div className={frame}>
    <div className={`${media} bg-tile-gray motion-safe:animate-pulse`} />
    <div className="flex flex-1 flex-col gap-2 py-1">
      <div className={`h-4 w-3/4 ${pulseClass}`} />
      <div className={`h-3 w-1/2 ${pulseClass}`} />
      <div className={`mt-auto h-6 w-full ${pulseClass}`} />
    </div>
  </div>
);
