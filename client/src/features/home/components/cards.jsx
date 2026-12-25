import { Link } from 'react-router-dom';
import { Badge } from '../../../components/Badge.jsx';
import { Button } from '../../../components/Button.jsx';
import { Icon } from '../../../components/Icon.jsx';
import { NoPhoto } from '../../../components/NoPhoto.jsx';
import { Photo } from '../../../components/Photo.jsx';
import { RatingCount } from '../../../components/Stars.jsx';
import { RoleBadge } from '../../../components/RoleBadge.jsx';
import { cardClass } from '../../../components/surfaces.js';
import { dayAndMonth, formatPrice, formatShortDay, joinParts, timeAgo } from '../../../lib/format.js';
import { LikeButton } from '../../community/LikeButton.jsx';
import { ProviderLikeButton } from '../../providers/ProviderLikeButton.jsx';
import { postedBy } from '../../../config/publicRoles.js';
import { fromServer, t } from '../../../i18n/t.js';
import { localityName } from '../../../config/localities.js';

const card = `overflow-hidden ${cardClass}`;
const eyebrow = 'block text-micro font-bold uppercase';
const heading = 'text-body font-bold text-ink';
const small = 'text-caption text-ink-muted';

/** A small fact with its icon, on one line. */
const Meta = ({ icon, children }) => (
  <p className={`${small} flex min-w-0 items-center gap-1`}>
    <Icon name={icon} size={14} className="text-brand-green" />
    <span className="truncate">{children}</span>
  </p>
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
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <h3 className="max-w-full truncate text-body leading-tight font-bold text-ink">
                {post.author.name}
              </h3>
              <RoleBadge person={post.author} />
            </div>
            <p className={`${small} mt-0.5 line-clamp-2`}>
              {joinParts(postedBy(post.author), localityName(post.locality), timeAgo(post.createdAt))}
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
