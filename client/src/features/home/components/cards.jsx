import { Link } from 'react-router-dom';
import { Icon } from '../../../components/Icon.jsx';
import { Photo } from '../../../components/Photo.jsx';
import { formatDay, formatEventTime, formatPrice, joinParts, timeAgo } from '../../../lib/format.js';

const card = 'overflow-hidden rounded-xl border border-border bg-surface';
const topPhoto = 'h-28 w-full';
const eyebrow = 'text-[12px] font-semibold';
const heading = 'text-[15px] font-bold text-ink';
const small = 'text-[13px] text-ink-muted';

const CONDITIONS = {
  new: { label: 'New', className: 'bg-tile-green text-brand-green-dark' },
  like_new: { label: 'Like New', className: 'bg-tile-green text-brand-green-dark' },
  good: { label: 'Good', className: 'bg-tile-blue text-ink' },
  fair: { label: 'Fair', className: 'bg-tile-amber text-gold-ink' },
};

function Count({ icon, value, label }) {
  return (
    <span className="inline-flex items-center gap-1">
      <Icon name={icon} size={15} />
      {value}
      <span className="sr-only"> {label}</span>
    </span>
  );
}

/** The compact post in Home's carousel; the whole card opens the post. */
export function PostCard({ post }) {
  return (
    <Link to={`/posts/${post.id}`} className="block h-full rounded-xl">
      <article className={`${card} flex h-full flex-col`}>
        <div className="flex items-center gap-2.5 p-3">
          <Photo
            src={post.author.avatarUrl}
            icon="person_fill"
            iconSize={20}
            tile="green"
            className="h-8 w-8 rounded-full"
          />
          <div className="min-w-0">
            <h3 className="truncate text-[13px] leading-tight font-bold text-ink">{post.author.name}</h3>
            <p className={small}>{joinParts(post.locality, timeAgo(post.createdAt))}</p>
          </div>
        </div>
        <Photo src={post.imageUrl} icon="forum_fill" tile="blue" className={topPhoto} />
        <div className="flex flex-1 flex-col justify-between gap-2 p-3">
          <p className="line-clamp-3 text-[12px] leading-snug break-words text-ink">{post.text}</p>
          <p className="flex items-center gap-4 border-t border-border pt-1 text-[11px] font-semibold text-ink-muted tabular-nums">
            <Count icon="favorite" value={post.likeCount} label="likes" />
            <Count icon="chat_bubble" value={post.commentCount} label="comments" />
          </p>
        </div>
      </article>
    </Link>
  );
}

const LISTING_CARDS = { product: ProductCard, bike: RideCard, car: RideCard, house: HomeRentalCard };

/** Any marketplace or rental listing, opening its page. */
export function ListingCard({ item }) {
  const Card = LISTING_CARDS[item.type];
  return (
    <Link to={`/listings/${item.id}`} className="block h-full rounded-xl">
      <Card item={item} />
    </Link>
  );
}

function ProductCard({ item }) {
  const condition = CONDITIONS[item.condition];
  return (
    <article className={`${card} h-full`}>
      <Photo src={item.imageUrl} alt={item.title} icon="sell" tile="green" className={topPhoto} />
      <div className="p-2.5">
        {condition && (
          <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${condition.className}`}>
            {condition.label}
          </span>
        )}
        <h3 className={`${heading} mt-1 line-clamp-2 leading-tight`}>{item.title}</h3>
        <p className="mt-0.5 text-[13px] font-extrabold text-brand-green tabular-nums">
          {formatPrice(item.price)}
        </p>
        <p className={`${small} mt-0.5`}>{item.locality}</p>
      </div>
    </article>
  );
}

function RideCard({ item }) {
  const icon = item.type === 'car' ? 'directions_car' : 'two_wheeler';
  return (
    <article className={`${card} h-full`}>
      <Photo src={item.imageUrl} alt={item.name} icon={icon} tile="green" className={topPhoto} />
      <div className="p-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className={`${eyebrow} truncate text-brand-green`}>{item.label}</span>
          <span className="shrink-0 text-[12px] font-extrabold text-ink tabular-nums">
            {formatPrice(item.pricePerDay)}/day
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
        className="h-24 w-24 rounded-xl"
      />
      <div className="min-w-0 flex-1">
        {item.tag && (
          <span className="rounded bg-tile-green px-2 py-0.5 text-[10px] font-bold text-brand-green-dark">
            {item.tag}
          </span>
        )}
        <h3 className="mt-1 truncate text-[14px] font-bold text-ink">{item.title}</h3>
        <p className="truncate text-[12px] text-ink-muted">{item.address}</p>
        <p className="mt-1 text-[14px] font-extrabold text-brand-green tabular-nums">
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
            <span className="shrink-0 text-[11px] font-bold text-ink">
              <span aria-hidden="true">★ </span>
              <span className="sr-only">Rated </span>
              {item.rating.toFixed(1)}
            </span>
          )}
        </div>
        <h3 className={`${heading} mt-0.5`}>{item.name}</h3>
        <p className={small}>{item.detail}</p>
      </div>
    </article>
  );
}

function PhotoCard({ item, icon, tile, label, detail }) {
  return (
    <article className={`${card} h-full`}>
      <Photo src={item.imageUrl} alt={item.name} icon={icon} tile={tile} className={topPhoto} />
      <div className="p-2.5">
        {label}
        <h3 className={`${heading} mt-0.5`}>{item.name}</h3>
        <p className={small}>{detail}</p>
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
    <Link to={`/events/${item.id}`} className="block h-full rounded-xl">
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
    </Link>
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
        <p className={small}>{joinParts(item.locality, item.rating && `★ ${item.rating.toFixed(1)}`)}</p>
      </div>
      {item.phone && (
        <a
          href={`tel:${item.phone}`}
          aria-label={`Call ${item.name}`}
          className="relative z-1 rounded-full bg-tile-green px-3 py-1.5 text-[11px] font-bold text-brand-green-dark hover:bg-mint-hero"
        >
          Call
        </a>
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
        className="h-16 w-16 rounded-xl"
      />
      <div className="min-w-0 flex-1">
        <span className={`${eyebrow} text-ink-muted`}>{item.category}</span>
        <h3 className={`${heading} truncate`}>{item.name}</h3>
        <p className={small}>{item.address}</p>
      </div>
    </article>
  );
}

export function OfferCard({ item }) {
  return (
    <article className={`${card} flex h-full flex-col`}>
      {item.imageUrl && <Photo src={item.imageUrl} alt="" icon="campaign" className={topPhoto} />}
      <div className="flex flex-1 flex-col p-4">
        {item.sponsored && <p className="text-[12px] font-semibold text-ink-muted">Sponsored</p>}
        <h3 className="mt-0.5 font-display text-[20px] leading-tight font-bold text-brand-green">
          {item.title}
        </h3>
        <p className="mt-1 mb-3 text-[14px] text-ink-muted">{item.subtitle}</p>
        <p className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-dashed border-border pt-3 text-[13px]">
          {item.endsAt && <span>Until {formatDay(item.endsAt)}</span>}
          {item.code && (
            <span>
              Code <span className="font-mono font-bold">{item.code}</span>
            </span>
          )}
        </p>
      </div>
    </article>
  );
}
