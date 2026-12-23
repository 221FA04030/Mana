import { Link } from 'react-router-dom';
import { Badge } from '../../components/Badge.jsx';
import { Button } from '../../components/Button.jsx';
import { Icon } from '../../components/Icon.jsx';
import { NoPhoto } from '../../components/NoPhoto.jsx';
import { Photo } from '../../components/Photo.jsx';
import { SaveButton } from '../../components/SaveButton.jsx';
import { cardClass } from '../../components/surfaces.js';
import { FUELS, GEARBOXES, LISTING_TYPES } from '../../config/listingTypes.js';
import { formatPrice } from '../../lib/format.js';

const PRICES = { hour: 'pricePerHour', week: 'pricePerWeek', month: 'pricePerMonth' };
const photoClass = 'aspect-video w-full';

/** What is known about it, as [icon, words]. The API leaves out what the owner did not say. */
function factsOf(item) {
  if (item.type === 'bike') return [['location_on', item.note]];
  return [
    // While it is booked the API's label says so, instead of the seats.
    ['airline_seat_recline_normal', item.isAvailable !== false && item.label],
    ['local_gas_station', FUELS[item.fuel]],
    ['auto_transmission', GEARBOXES[item.gearbox]],
    ['person', item.note],
    ['location_on', item.locality],
  ];
}

/**
 * A bike or a car on the rentals page. The name's link covers the whole card; the heart and the button sit above
 * it. `rentedBy` is "hour", "week" or "month", and a day otherwise: only prices the owner gave are shown.
 */
export function RentalCard({ item, rentedBy, savedIds }) {
  const to = `/listings/${item.id}`;
  const { icon, chips } = LISTING_TYPES[item.type];
  const isBooked = item.isAvailable === false;
  const other = item[PRICES[rentedBy]];
  const kind = chips.options[item.kind];
  return (
    <article className={`group relative flex h-full flex-col overflow-hidden ${cardClass}`}>
      <div className="relative">
        {item.imageUrl ? (
          <Photo
            src={item.imageUrl}
            alt={item.name}
            icon={icon}
            iconSize={48}
            tile="green"
            className={photoClass}
          />
        ) : (
          <NoPhoto icon={icon} className={photoClass} />
        )}
        <span className="absolute top-3 left-3 flex">
          <Badge tone={isBooked ? 'dark' : 'leaf'}>{isBooked ? 'Booked' : 'Available'}</Badge>
        </span>
        {savedIds && (
          <span className="absolute top-2 right-2 z-1 flex">
            <SaveButton kind="listing" item={{ ...item, isSaved: savedIds.includes(item.id) }} isIcon />
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div>
          {kind && <p className="text-caption font-bold text-brand-green">{kind}</p>}
          <h3 className="text-title leading-tight font-extrabold text-ink">
            <Link to={to} className="after:absolute after:inset-0 after:rounded-card after:content-['']">
              <span className="line-clamp-2 break-words">{item.name}</span>
            </Link>
          </h3>
        </div>
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-small text-ink-muted">
          {factsOf(item)
            .filter(([, words]) => words)
            .map(([name, words]) => (
              <li key={name} className="flex min-w-0 items-center gap-1">
                <Icon name={name} size={16} className="text-brand-green" />
                <span className="truncate">{words}</span>
              </li>
            ))}
        </ul>
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-3">
          <p className="text-headline leading-tight font-extrabold text-brand-green tabular-nums">
            {other ? `${formatPrice(other)}/${rentedBy}` : `${formatPrice(item.pricePerDay)}/day`}
          </p>
          <span className="relative z-1 flex shrink-0">
            <Button
              to={to}
              variant={isBooked ? 'quiet' : 'primary'}
              aria-label={`${isBooked ? 'View Details' : 'Rent Now'}: ${item.name}`}
            >
              {isBooked ? 'View Details' : 'Rent Now'}
            </Button>
          </span>
        </div>
      </div>
    </article>
  );
}
