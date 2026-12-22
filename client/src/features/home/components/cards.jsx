import { Link } from 'react-router-dom';
import { Badge } from '../../../components/Badge.jsx';
import { Button } from '../../../components/Button.jsx';
import { CardLink } from '../../../components/CardLink.jsx';
import { Icon } from '../../../components/Icon.jsx';
import { Photo } from '../../../components/Photo.jsx';
import { Rating } from '../../../components/Rating.jsx';
import { cardClass } from '../../../components/surfaces.js';
import { formatEventTime, formatPrice, joinParts, timeAgo } from '../../../lib/format.js';
import { LikeButton } from '../../community/LikeButton.jsx';

const card = `overflow-hidden ${cardClass}`;
const topPhoto = 'h-28 w-full';
const eyebrow = 'block text-micro font-bold uppercase';
const heading = 'text-body font-bold text-ink';
const small = 'text-caption text-ink-muted';

const CONDITIONS = {
  new: { label: 'New', tone: 'green' },
  like_new: { label: 'Like New', tone: 'green' },
  good: { label: 'Good', tone: 'blue' },
  fair: { label: 'Fair', tone: 'amber' },
};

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
            <p className={`${small} truncate`}>{joinParts(post.locality, timeAgo(post.createdAt))}</p>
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
            <Count icon="favorite" value={post.likeCount} label="likes" />
          ) : (
            <span className="relative z-1 inline-flex">
              <LikeButton post={post} />
            </span>
          )}
          <Count icon="chat_bubble" value={post.commentCount} label="comments" />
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
    <article className={`${card} h-full`}>
      <Photo src={item.imageUrl} alt={item.title} icon="sell" tile="green" className={topPhoto} />
      <div className="p-2.5">
        {condition && <Badge tone={condition.tone}>{condition.label}</Badge>}
        <h3 className={`${heading} mt-1 line-clamp-2 leading-tight`}>{item.title}</h3>
        <p className="mt-0.5 text-body font-extrabold text-brand-green tabular-nums">
          {formatPrice(item.price)}
        </p>
        <p className={`${small} mt-0.5`}>{item.locality}</p>
      </div>
    </article>
  );
}

/** `rentedBy` shows the price for a "week" or "month" instead of a day. */
function RideCard({ item, rentedBy }) {
  const longer = { week: item.pricePerWeek, month: item.pricePerMonth }[rentedBy];
  const icon = item.type === 'car' ? 'directions_car' : 'two_wheeler';
  return (
    <article className={`${card} h-full`}>
      <Photo src={item.imageUrl} alt={item.name} icon={icon} tile="green" className={topPhoto} />
      <div className="p-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className={`${eyebrow} truncate text-brand-green`}>{item.label}</span>
          <span className="shrink-0 text-small font-extrabold text-ink tabular-nums">
            {longer ? `${formatPrice(longer)}/${rentedBy}` : `${formatPrice(item.pricePerDay)}/day`}
          </span>
        </div>
        <h3 className={`${heading} mt-1`}>{item.name}</h3>
        <p className={small}>{item.note}</p>
      </div>
    </article>
  );
}

function HomeRentalCard({ item }) {
  return (
    <article className={`${card} flex h-full items-center gap-3 p-2.5`}>
      <Photo
        src={item.imageUrl}
        alt={item.title}
        icon="home_work"
        tile="red"
        className="h-24 w-24 rounded-control"
      />
      <div className="min-w-0 flex-1">
        {item.tag && <Badge tone="green">{item.tag}</Badge>}
        <h3 className="mt-1 truncate text-reading font-bold text-ink">{item.title}</h3>
        <p className="truncate text-small text-ink-muted">{item.address}</p>
        <p className="mt-1 text-reading font-extrabold text-brand-green tabular-nums">
          {formatPrice(item.rentPerMonth)} / month
        </p>
      </div>
    </article>
  );
}

export function FoodCard({ item }) {
  const isStreet = item.type === 'street-food';
  return (
    <article className={`${card} h-full`}>
      <Photo
        src={item.imageUrl}
        alt={item.name}
        icon={isStreet ? 'ramen_dining' : 'restaurant'}
        tile="red"
        className={topPhoto}
      />
      <div className="p-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className={`${eyebrow} truncate ${isStreet ? 'text-coral-red' : 'text-brand-green'}`}>
            {item.label}
          </span>
          {item.rating && (
            <span className="text-caption leading-none">
              <Rating value={item.rating} />
            </span>
          )}
        </div>
        <h3 className={`${heading} mt-0.5`}>{item.name}</h3>
        <p className={small}>{item.detail}</p>
      </div>
    </article>
  );
}

/** A photo above a kind, a name and one more line: `item` gives `name` and `imageUrl`. */
export function PhotoCard({ item, icon, tile, label, detail }) {
  return (
    <article className={`${card} h-full`}>
      <Photo src={item.imageUrl} alt={item.name} icon={icon} tile={tile} className={topPhoto} />
      <div className="p-2.5">
        {label}
        <h3 className={`${heading} mt-0.5 line-clamp-2`}>{item.name}</h3>
        <p className={`${small} line-clamp-2`}>{detail}</p>
      </div>
    </article>
  );
}

export function StayCard({ item }) {
  const price = item.priceFrom && [item.priceFrom, item.priceTo].filter(Boolean).map(formatPrice).join('–');
  return (
    <PhotoCard
      item={item}
      icon="hotel"
      tile="blue"
      label={<span className={`${eyebrow} text-brand-green`}>Stay in Tenali</span>}
      detail={joinParts(price, item.address)}
    />
  );
}

export function EventCard({ item }) {
  const price = item.price === 0 ? 'Free' : item.price && formatPrice(item.price);
  return (
    <CardLink to={`/events/${item.id}`}>
      <PhotoCard
        item={item}
        icon="celebration"
        tile="amber"
        label={
          <time dateTime={item.startsAt} className={`${eyebrow} text-gold-ink`}>
            {formatEventTime(item.startsAt)}
          </time>
        }
        detail={joinParts(item.venue, price)}
      />
    </CardLink>
  );
}

export function ServiceRow({ item }) {
  return (
    <div className="relative flex items-center justify-between gap-2 p-3">
      <div className="min-w-0">
        <span className={`${eyebrow} text-brand-green`}>{item.trade}</span>
        <h3 className={`${heading} truncate`}>
          {/* The link covers the row; the Call button sits above it. */}
          <Link to={`/places/${item.id}`} className="after:absolute after:inset-0 after:content-['']">
            {item.name}
          </Link>
        </h3>
        <p className={`${small} flex items-center gap-1.5`}>
          {item.locality}
          {item.rating && <Rating value={item.rating} />}
        </p>
      </div>
      {item.phone && (
        <Button
          href={`tel:${item.phone}`}
          aria-label={`Call ${item.name}`}
          variant="soft"
          size="sm"
          className="relative z-1"
        >
          Call
        </Button>
      )}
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
        <span className={`${eyebrow} text-ink-muted`}>{item.category}</span>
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
      {(now || now === 0) && <span>{now === 0 ? 'Free' : formatPrice(now)}</span>}
      {offerPrice != null && originalPrice != null && (
        <s className="text-small font-medium text-ink-muted">
          <span className="sr-only">Was </span>
          {formatPrice(originalPrice)}
        </s>
      )}
      {discountPercent && <span>{discountPercent}% off</span>}
    </p>
  );
}

export function OfferCard({ item }) {
  return (
    <article className="h-full rounded-card border border-border shadow-card transition-colors group-hover:border-border-strong bg-linear-to-r from-lime-banner via-mint-top to-lime-banner p-4">
      <div className="flex min-h-5 items-center justify-between gap-2">
        {item.sponsored && <Badge caps>Sponsored</Badge>}
        {item.code && (
          <span className="ml-auto font-mono text-caption font-bold text-brand-green-deep">
            Code: {item.code}
          </span>
        )}
      </div>
      <h3 className="mt-2 text-lead font-extrabold text-brand-green-deep">{item.title}</h3>
      <p className="mt-0.5 text-small text-brand-green-dark">{item.subtitle}</p>
      <OfferPrice item={item} />
    </article>
  );
}
