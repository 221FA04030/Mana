import { Link } from 'react-router-dom';
import { Badge } from '../../../components/Badge.jsx';
import { Button } from '../../../components/Button.jsx';
import { CardLink } from '../../../components/CardLink.jsx';
import { Icon } from '../../../components/Icon.jsx';
import { NoPhoto } from '../../../components/NoPhoto.jsx';
import { Photo } from '../../../components/Photo.jsx';
import { Rating } from '../../../components/Rating.jsx';
import { RatingCount } from '../../../components/Stars.jsx';
import { cardClass } from '../../../components/surfaces.js';
import {
  dayAndMonth,
  formatPrice,
  formatShortDay,
  formatTime,
  joinParts,
  timeAgo,
} from '../../../lib/format.js';
import { FUELS, FURNISHING, GEARBOXES } from '../../../config/listingTypes.js';
import { AMENITIES } from '../../../config/placeTypes.js';
import { LikeButton } from '../../community/LikeButton.jsx';
import { ProviderLikeButton } from '../../providers/ProviderLikeButton.jsx';
import { fromServer, t } from '../../../i18n/t.js';
import { localityName } from '../../../config/localities.js';

const card = `overflow-hidden ${cardClass}`;
const topPhoto = 'aspect-4/3 w-full';
const widePhoto = 'aspect-video w-full';
const eyebrow = 'block text-micro font-bold uppercase';
const heading = 'text-body font-bold text-ink';
const small = 'text-caption text-ink-muted';
const price = 'font-extrabold text-brand-green tabular-nums';

const CONDITIONS = {
  new: {
    get label() {
      return t('common.new');
    },
    tone: 'green',
  },
  like_new: {
    get label() {
      return t('common.likeNew');
    },
    tone: 'green',
  },
  good: {
    get label() {
      return t('common.good');
    },
    tone: 'blue',
  },
  fair: {
    get label() {
      return t('common.fair');
    },
    tone: 'amber',
  },
};

/** A card's photo with short labels laid over its corners. */
function Cover({ corner, foot, className = topPhoto, ...photo }) {
  return (
    <div className="relative">
      {photo.src ? (
        <Photo iconSize={40} className={className} {...photo} />
      ) : (
        <NoPhoto icon={photo.icon} className={className} />
      )}
      {corner && <span className="absolute top-2 left-2 flex">{corner}</span>}
      {foot && <span className="absolute right-2 bottom-2 flex">{foot}</span>}
    </div>
  );
}

/** A small fact with its icon, on one line. */
const Meta = ({ icon, children }) => (
  <p className={`${small} flex min-w-0 items-center gap-1`}>
    <Icon name={icon} size={14} className="text-brand-green" />
    <span className="truncate">{children}</span>
  </p>
);

const Stars = ({ value }) => (
  <span className="rounded-full bg-surface px-2 py-1 text-caption leading-none shadow-card">
    <Rating value={value} />
  </span>
);

function Count({ icon, value, label }) {
  return (
    <span className="inline-flex items-center gap-1">
      <Icon name={icon} size={18} />
      {value}
      <span className="sr-only"> {label}</span>
    </span>
  );
}

/**
 * The compact post in Home's carousel, search and saved items. The text's link covers the whole card; the
 * like button sits above it. Lists that do not say whether you liked the post show only the number.
 */
export function PostCard({ post }) {
  const to = `/posts/${post.id}`;
  return (
    <div className="group relative h-full">
      <article className={`${card} flex h-full flex-col p-3 pb-1`}>
        <div className="flex items-center gap-2.5">
          <Photo
            src={post.author.avatarUrl}
            icon="person_fill"
            iconSize={20}
            tile="green"
            className="h-9 w-9 rounded-full"
          />
          <div className="min-w-0">
            <h3 className="truncate text-body leading-tight font-bold text-ink">{post.author.name}</h3>
            <p className={`${small} truncate`}>
              {joinParts(localityName(post.locality), timeAgo(post.createdAt))}
            </p>
          </div>
        </div>
        <div className="mt-2.5 flex flex-1 items-start gap-3">
          <Link
            to={to}
            className="min-w-0 flex-1 text-reading leading-snug text-ink after:absolute after:inset-0 after:rounded-card after:content-['']"
          >
            <span className="line-clamp-3 break-words">{post.text}</span>
          </Link>
          {post.imageUrl && (
            <Photo src={post.imageUrl} icon="forum_fill" tile="blue" className="h-16 w-24 rounded-control" />
          )}
        </div>
        <div className="mt-2 flex min-h-9 items-center gap-5 text-small font-semibold text-ink-muted tabular-nums">
          {post.likedByMe === undefined ? (
            <Count icon="favorite" value={post.likeCount} label={t('common.likes')} />
          ) : (
            <span className="relative z-1 inline-flex">
              <LikeButton post={post} />
            </span>
          )}
          <Count icon="chat_bubble" value={post.commentCount} label={t('common.comments')} />
        </div>
      </article>
    </div>
  );
}

const LISTING_CARDS = { product: ProductCard, bike: RideCard, car: RideCard, house: HomeRentalCard };

/** Any marketplace or rental listing, opening its page. */
export function ListingCard({ item, rentedBy }) {
  const Card = LISTING_CARDS[item.type];
  return (
    <CardLink to={`/listings/${item.id}`}>
      <Card item={item} rentedBy={rentedBy} />
    </CardLink>
  );
}

function ProductCard({ item }) {
  const condition = CONDITIONS[item.condition];
  return (
    <article className={`${card} flex h-full flex-col`}>
      <Cover
        src={item.imageUrl}
        alt={item.title}
        icon="sell"
        tile="green"
        corner={condition && <Badge tone="leaf">{condition.label}</Badge>}
      />
      <div className="flex flex-1 flex-col gap-0.5 p-3">
        <p className={`text-lead ${price}`}>{formatPrice(item.price)}</p>
        <h3 className={`${heading} line-clamp-2 leading-tight`}>{item.title}</h3>
        <div className="mt-auto pt-1.5">
          <Meta icon="location_on">
            {joinParts(localityName(item.locality), item.createdAt && timeAgo(item.createdAt))}
          </Meta>
          {item.seller && <Meta icon="person">{item.seller.name}</Meta>}
        </div>
      </div>
    </article>
  );
}

/** `rentedBy` shows the price for an "hour", "week" or "month" instead of a day. */
function RideCard({ item, rentedBy }) {
  const other = { hour: item.pricePerHour, week: item.pricePerWeek, month: item.pricePerMonth }[rentedBy];
  const isCar = item.type === 'car';
  const isBooked = item.isAvailable === false;
  return (
    <article className={`${card} flex h-full flex-col`}>
      <Cover
        src={item.imageUrl}
        alt={item.name}
        icon={isCar ? 'directions_car' : 'two_wheeler'}
        tile="green"
        corner={
          <Badge tone={isBooked ? 'dark' : 'leaf'}>
            {isBooked ? t('common.booked') : t('common.available')}
          </Badge>
        }
      />
      <div className="flex flex-1 flex-col gap-0.5 p-3">
        <h3 className={`${heading} line-clamp-2 leading-tight`}>{item.name}</h3>
        <p className={`text-lead ${price}`}>
          {other
            ? `${formatPrice(other)}/${t(`listings.${rentedBy}`)}`
            : `${formatPrice(item.pricePerDay)}${t('common.perDay')}`}
        </p>
        {!other && item.pricePerHour && (
          <p className="text-small font-semibold text-ink tabular-nums">
            {t('home.priceperhourHour', { pricePerHour: formatPrice(item.pricePerHour) })}
          </p>
        )}
        <div className="mt-auto flex flex-col gap-0.5 pt-1.5">
          {isCar && !isBooked && <Meta icon="airline_seat_recline_normal">{fromServer(item.label)}</Meta>}
          {(item.fuel || item.gearbox) && (
            <Meta icon="local_gas_station">{joinParts(FUELS[item.fuel], GEARBOXES[item.gearbox])}</Meta>
          )}
          <Meta icon={isCar ? 'person' : 'location_on'}>{localityName(fromServer(item.note))}</Meta>
        </div>
      </div>
    </article>
  );
}

function HomeRentalCard({ item }) {
  return (
    <article className={`${card} flex h-full flex-col`}>
      <Cover
        src={item.imageUrl}
        alt={item.title}
        icon="home_work"
        tile="green"
        className={widePhoto}
        corner={item.tag && <Badge tone="leaf">{fromServer(item.tag)}</Badge>}
      />
      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className={`text-title ${price}`}>
          {formatPrice(item.rentPerMonth)}
          <span className="text-small font-semibold text-ink-muted"> {t('home.month2')}</span>
        </p>
        <h3 className="line-clamp-2 text-reading leading-tight font-bold text-ink">{item.title}</h3>
        <div className="mt-auto flex flex-wrap gap-x-3 gap-y-0.5 pt-1">
          <Meta icon="location_on">{item.address}</Meta>
          {item.furnishing && <Meta icon="weekend">{FURNISHING[item.furnishing]}</Meta>}
        </div>
      </div>
    </article>
  );
}

const costOf = ({ priceFrom, priceTo }) =>
  priceFrom && [priceFrom, priceTo].filter(Boolean).map(formatPrice).join('–');

export function FoodCard({ item }) {
  const isStreet = item.type === 'street-food';
  const cost = costOf(item);
  return (
    <article className={`${card} flex h-full flex-col`}>
      <Cover
        src={item.imageUrl}
        alt={item.name}
        icon={isStreet ? 'ramen_dining' : 'restaurant'}
        tile="amber"
        className={isStreet ? topPhoto : widePhoto}
        foot={item.rating && <Stars value={item.rating} />}
      />
      <div className="flex flex-1 flex-col gap-0.5 p-3">
        <span className={`${eyebrow} truncate text-brand-green`}>{item.label}</span>
        <h3 className="text-reading leading-tight font-bold text-ink">{item.name}</h3>
        <p className={`${small} line-clamp-2`}>{item.detail}</p>
        <div className="mt-auto flex flex-wrap gap-x-3 gap-y-0.5 pt-1.5">
          {cost && <Meta icon="currency_rupee">{t('home.costForOne', { cost })}</Meta>}
          {item.hours && <Meta icon="schedule">{item.hours}</Meta>}
        </div>
      </div>
    </article>
  );
}

export function StayCard({ item }) {
  const cost = costOf(item);
  return (
    <article className={`${card} flex h-full flex-col`}>
      <Cover
        src={item.imageUrl}
        alt={item.name}
        icon="hotel"
        tile="blue"
        className={widePhoto}
        foot={item.rating && <Stars value={item.rating} />}
      />
      <div className="flex flex-1 flex-col gap-0.5 p-3">
        <span className={`${eyebrow} truncate text-brand-green`}>
          {fromServer(item.category) ?? t('home.stayInTenali')}
        </span>
        <h3 className="text-reading leading-tight font-bold text-ink">{item.name}</h3>
        <Meta icon="location_on">{item.address}</Meta>
        {item.amenities?.length > 0 && (
          <ul aria-label={t('common.whatItHas')} className="mt-1.5 flex flex-wrap gap-1.5">
            {item.amenities.slice(0, 4).map((key) => (
              <li key={key}>
                <Badge tone="green">{AMENITIES[key]?.label ?? key}</Badge>
              </li>
            ))}
          </ul>
        )}
        {cost && (
          <p className={`mt-auto pt-2 text-lead ${price}`}>
            {cost}
            <span className="text-small font-semibold text-ink-muted"> {t('common.aNight')}</span>
          </p>
        )}
      </div>
    </article>
  );
}

/** The day an event starts, the way a wall calendar shows it. */
export function DateBlock({ iso }) {
  const { month, day } = dayAndMonth(iso);
  return (
    <time
      dateTime={iso}
      className="flex w-12 flex-col items-center rounded-control bg-surface py-1.5 leading-none shadow-card"
    >
      <span className="text-micro font-bold text-coral-red uppercase">{month}</span>
      <span className="text-headline font-extrabold text-ink tabular-nums">{day}</span>
    </time>
  );
}

export function EventCard({ item }) {
  const entry = item.price === 0 ? t('common.free') : item.price && formatPrice(item.price);
  const isOn = new Date(item.startsAt) <= new Date() && new Date(item.endsAt) > new Date();
  return (
    <CardLink to={`/events/${item.id}`}>
      <article className={`${card} flex h-full flex-col`}>
        <Cover
          src={item.imageUrl}
          alt={item.name}
          icon="celebration"
          tile="amber"
          className={widePhoto}
          corner={<DateBlock iso={item.startsAt} />}
          foot={entry && <Badge tone="leaf">{entry}</Badge>}
        />
        <div className="flex flex-1 flex-col gap-1 p-3">
          <h3 className="line-clamp-2 text-reading leading-tight font-bold text-ink">{item.name}</h3>
          <Meta icon="schedule">{isOn ? t('common.onNow') : formatTime(item.startsAt)}</Meta>
          <Meta icon="location_on">{joinParts(item.venue, localityName(item.locality))}</Meta>
        </div>
      </article>
    </CardLink>
  );
}

/** A service provider: who they are, what customers say, and the way to call or like them. */
export function ServiceRow({ item }) {
  return (
    <div className="relative flex h-full flex-col gap-2 p-3">
      <div className="flex items-center gap-3">
        <Photo
          src={item.imageUrl}
          alt=""
          icon="person_fill"
          iconSize={28}
          tile="green"
          className="h-14 w-14 rounded-control"
        />
        <div className="min-w-0 flex-1">
          <span className={`${eyebrow} truncate text-brand-green`}>{fromServer(item.trade)}</span>
          <h3 className={`${heading} truncate`}>
            {/* The link covers the card; the heart and the Call button sit above it. */}
            <Link
              to={`/places/${item.id}`}
              state={{ isProvider: true }}
              className="after:absolute after:inset-0 after:content-['']"
            >
              {item.name}
            </Link>
          </h3>
          {item.locality && <Meta icon="location_on">{localityName(item.locality)}</Meta>}
        </div>
      </div>
      {item.isTopRated && (
        <span className="flex">
          <Badge tone="amber">{t('common.topRated')}</Badge>
        </span>
      )}
      <div className="mt-auto flex min-h-9 items-center gap-3">
        {item.rating ? (
          <RatingCount rating={item.rating} count={item.ratingCount} />
        ) : (
          <span className={small}>{t('common.noReviewsYet')}</span>
        )}
        {item.likeCount !== undefined && <ProviderLikeButton provider={item} />}
        {item.phone && (
          <Button
            href={`tel:${item.phone}`}
            aria-label={t('common.callName', { name: item.name })}
            variant="soft"
            size="sm"
            className="relative z-1 ml-auto"
          >
            {t('common.call')}
          </Button>
        )}
      </div>
    </div>
  );
}

export function BusinessCard({ item }) {
  return (
    <article className={`${card} flex h-full items-center gap-3 p-2.5`}>
      <Photo
        src={item.imageUrl}
        alt={item.name}
        icon="storefront"
        tile="green"
        className="h-16 w-16 rounded-control"
      />
      <div className="min-w-0 flex-1">
        <span className={`${eyebrow} text-ink-muted`}>{fromServer(item.category)}</span>
        <h3 className={`${heading} truncate`}>{item.name}</h3>
        <p className={small}>{item.address}</p>
      </div>
    </article>
  );
}

/** "₹300 ₹400 25% off": whichever of them the offer gives. */
export function OfferPrice({ item }) {
  const { originalPrice, offerPrice, discountPercent } = item;
  const now = offerPrice ?? originalPrice;
  if (!now && now !== 0 && !discountPercent) return null;
  return (
    <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-body font-bold text-brand-green-deep">
      {(now || now === 0) && <span>{now === 0 ? t('common.free') : formatPrice(now)}</span>}
      {offerPrice != null && originalPrice != null && (
        <s className="text-small font-medium text-ink-muted">
          <span className="sr-only">{t('common.was')} </span>
          {formatPrice(originalPrice)}
        </s>
      )}
      {discountPercent && <span>{t('common.discountpercentOff', { discountPercent })}</span>}
    </p>
  );
}

/** A coupon: what it is on the left, what people get on the right of the dashed line. */
export function OfferCard({ item }) {
  return (
    <article className={`${card} flex h-full`}>
      <div className="flex w-28 shrink-0 flex-col border-r border-dashed border-border-strong">
        {item.imageUrl ? (
          <Photo src={item.imageUrl} icon="percent" tile="green" className="min-h-28 w-full flex-1" />
        ) : (
          <NoPhoto
            icon={item.placement === 'banner' ? 'campaign' : 'percent'}
            className="min-h-28 w-full flex-1"
          />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1 p-3">
        {item.sponsored && <Badge caps>{t('common.sponsored')}</Badge>}
        <h3 className="line-clamp-2 text-lead leading-tight font-extrabold text-brand-green-deep">
          {item.title}
        </h3>
        <p className="line-clamp-2 text-small text-ink-muted">{item.subtitle}</p>
        <OfferPrice item={item} />
        <div className="mt-auto flex w-full flex-wrap items-center justify-between gap-2 pt-1.5">
          {item.endsAt && (
            <Meta icon="schedule">{t('common.untilEndsat', { endsAt: formatShortDay(item.endsAt) })}</Meta>
          )}
          {item.code && (
            <span className="rounded-control border border-dashed border-brand-green bg-tile-green px-2 py-1 font-mono text-caption font-bold text-brand-green-deep">
              {item.code}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
