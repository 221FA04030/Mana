import { Link } from 'react-router-dom';
import { Badge } from '../../../components/Badge.jsx';
import { Button } from '../../../components/Button.jsx';
import { Icon } from '../../../components/Icon.jsx';
import { NoPhoto } from '../../../components/NoPhoto.jsx';
import { Photo } from '../../../components/Photo.jsx';
import { SaveButton } from '../../../components/SaveButton.jsx';
import { cardClass } from '../../../components/surfaces.js';
import { CONDITIONS, LISTING_TYPES } from '../../../config/listingTypes.js';
import { formatPrice, formatTime, joinParts } from '../../../lib/format.js';
import { DateBlock } from './cards.jsx';

/** Home's cards below Community, from Docs/manatenali_homepage_Refrence.png. Each name's link covers its card. */
const Name = ({ to, children }) => (
  <h3 className="line-clamp-2 text-body leading-tight font-bold break-words text-ink md:text-reading">
    <Link to={to} className="after:absolute after:inset-0 after:rounded-card after:content-['']">
      {children}
    </Link>
  </h3>
);

const Price = ({ per, children }) => (
  <p className="text-lead leading-tight font-extrabold text-brand-green tabular-nums md:text-title">
    {children}
    {per && ` / ${per}`}
  </p>
);

const Fact = ({ icon, children }) => (
  <p className="flex min-w-0 items-center gap-1 text-caption text-ink-muted md:text-small">
    <Icon name={icon} size={14} className="text-brand-green" />
    <span className="truncate">{children}</span>
  </p>
);

/** The round green arrow. Decoration: the card itself is the link. */
const Arrow = () => (
  <span
    aria-hidden="true"
    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-green text-surface transition-colors group-hover:bg-brand-green-dark"
  >
    <Icon name="arrow_forward" size={18} />
  </span>
);

const Go = ({ to, name, children }) => (
  <Button to={to} size="sm" className="relative z-1 shrink-0 whitespace-nowrap">
    <span>
      {children}
      <span className="sr-only">: {name}</span>
    </span>
    <Icon name="arrow_forward" size={16} />
  </Button>
);

const Heart = ({ kind, item, savedIds }) =>
  savedIds && (
    <span className="absolute top-1.5 right-1.5 z-1 flex">
      <SaveButton kind={kind} item={{ ...item, isSaved: savedIds.includes(item.id) }} isIcon />
    </span>
  );

/** The photo fills the frame its card gives it, with whatever lies over it. */
const Picture = ({ src, icon, className, children }) => (
  <div className={`relative overflow-hidden rounded-control ${className}`}>
    {src ? (
      <Photo src={src} icon={icon} tile="green" className="absolute inset-0 h-full w-full" />
    ) : (
      <NoPhoto icon={icon} className="absolute inset-0" />
    )}
    {children}
  </div>
);

const upright = `group relative flex h-full flex-col gap-2 p-2 ${cardClass}`;
const sideways = `group relative flex h-full gap-3 p-2 ${cardClass}`;

export function ProductTile({ item, savedIds }) {
  const condition = CONDITIONS[item.condition];
  return (
    <article className={upright}>
      <Picture src={item.imageUrl} icon="sell" className="aspect-4/3">
        {condition && (
          <span className="absolute top-2 left-2 flex">
            <Badge tone="solid">{condition}</Badge>
          </span>
        )}
        <Heart kind="listing" item={item} savedIds={savedIds} />
      </Picture>
      <div className="flex flex-1 flex-col gap-1 px-1 pb-1">
        <Name to={`/listings/${item.id}`}>{item.title}</Name>
        <div className="mt-auto flex items-end justify-between gap-1">
          <div className="flex min-w-0 flex-col gap-1">
            <Price>{formatPrice(item.price)}</Price>
            {item.locality && <Fact icon="location_on">{item.locality}</Fact>}
          </div>
          <Arrow />
        </div>
      </div>
    </article>
  );
}

/** Two stand side by side on phones too, so there the photo is on top. */
export function RideTile({ item }) {
  const to = `/listings/${item.id}`;
  const isBooked = item.isAvailable === false;
  return (
    <article className={`${sideways} max-md:flex-col max-md:gap-2`}>
      <Picture
        src={item.imageUrl}
        icon={item.type === 'car' ? 'directions_car' : 'two_wheeler'}
        className="shrink-0 max-md:aspect-4/3 md:min-h-28 md:w-1/2"
      >
        {isBooked && (
          <span className="absolute top-2 left-2 flex">
            <Badge tone="dark">Booked</Badge>
          </span>
        )}
      </Picture>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1 max-md:px-1 max-md:pb-1 md:py-1">
        <Name to={to}>{item.name}</Name>
        <div className="rounded-control bg-tile-green px-2 py-1">
          <Price per="day">{formatPrice(item.pricePerDay)}</Price>
        </div>
        {item.seats && <Fact icon="airline_seat_recline_normal">{item.seats} Seats</Fact>}
        {item.locality && <Fact icon="location_on">{item.locality}</Fact>}
        <div className="mt-auto self-end pt-1">
          <Go to={to} name={item.name}>
            {isBooked ? 'View Details' : 'Rent Now'}
          </Go>
        </div>
      </div>
    </article>
  );
}

export function HouseTile({ item }) {
  const to = `/listings/${item.id}`;
  const kind = LISTING_TYPES.house.chips.options[item.kind];
  const size = [item.bedrooms && `${item.bedrooms} BHK`, kind].filter(Boolean).join(' ');
  return (
    <article className={sideways}>
      <Picture src={item.imageUrl} icon="home_work" className="min-h-28 w-2/5 shrink-0 md:w-1/2" />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1 py-1">
        <Name to={to}>{item.title}</Name>
        <Price per="month">{formatPrice(item.rentPerMonth)}</Price>
        {size && <Fact icon="bed">{size}</Fact>}
        <Fact icon="location_on">{item.locality ?? item.address}</Fact>
        <div className="mt-auto self-end pt-1">
          <Go to={to} name={item.title}>
            View Details
          </Go>
        </div>
      </div>
    </article>
  );
}

export function FoodTile({ item }) {
  return (
    <article className={upright}>
      <Picture
        src={item.imageUrl}
        icon={item.type === 'street-food' ? 'ramen_dining' : 'restaurant'}
        className="aspect-video"
      >
        {item.rating && (
          <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-0.5 rounded-full bg-surface px-2 py-1 text-caption leading-none font-bold text-ink tabular-nums shadow-card">
            <Icon name="star_fill" size={14} className="text-star" />
            <span className="sr-only">Rated </span>
            {item.rating.toFixed(1)}
          </span>
        )}
      </Picture>
      <div className="flex flex-1 items-end justify-between gap-1 px-1 pb-1">
        <div className="flex min-w-0 flex-col gap-0.5 self-start">
          <Name to={`/places/${item.id}`}>{item.name}</Name>
          <p className="truncate text-caption text-ink-muted md:text-small">{item.label}</p>
        </div>
        <Arrow />
      </div>
    </article>
  );
}

export function EventTile({ item, savedIds }) {
  const to = `/events/${item.id}`;
  const isOn = new Date(item.startsAt) <= new Date() && new Date(item.endsAt) > new Date();
  return (
    <article className={sideways}>
      <Picture src={item.imageUrl} icon="celebration" className="min-h-32 w-1/2 shrink-0 md:min-h-44">
        <span className="absolute top-2 left-2 flex">
          <DateBlock iso={item.startsAt} />
        </span>
        <Heart kind="event" item={item} savedIds={savedIds} />
      </Picture>
      <div className="flex min-w-0 flex-1 flex-col gap-1 py-1 md:justify-center md:gap-2 md:px-3">
        <Name to={to}>{item.name}</Name>
        <Fact icon="schedule">{isOn ? 'On now' : formatTime(item.startsAt)}</Fact>
        <Fact icon="location_on">{joinParts(item.venue, item.locality)}</Fact>
        <div className="mt-auto self-end pt-1 md:mt-0">
          <Go to={to} name={item.name}>
            View Event
          </Go>
        </div>
      </div>
    </article>
  );
}
