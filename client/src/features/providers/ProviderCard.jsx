import { Link } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Photo } from '../../components/Photo.jsx';
import { pulseClass } from '../../components/Skeleton.jsx';
import { HalfStars } from '../../components/Stars.jsx';
import { ProviderLikeButton } from './ProviderLikeButton.jsx';
import { tradeIcon } from './useProvider.js';
import { counted, fromServer, t } from '../../i18n/t.js';
import { localityName } from '../../config/localities.js';

const frame = 'relative rounded-card border border-meadow bg-surface p-3 shadow-card';

const inTenali = (locality) =>
  /tenali/i.test(locality) ? locality : t('localities.placeInTenali', { place: localityName(locality) });
const messageTo = ({ name, phone }) =>
  `https://wa.me/${phone.slice(1)}?text=${encodeURIComponent(t('providers.hiNameIFoundYou', { name }))}`;

/** The pale green hills along the foot of the card. */
const Hills = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 792 92"
    preserveAspectRatio="none"
    className="pointer-events-none absolute inset-x-0 bottom-0 h-12 w-full rounded-b-card"
  >
    <path d="M0 10C180 0 300 22 460 12S700 -6 792 4V92H0Z" className="fill-mint-top/50" />
    <path d="M0 4C90 10 130 70 240 92H0Z" className="fill-meadow-soft/60" />
  </svg>
);

const Portrait = ({ item }) => (
  <div className="relative self-start">
    <Photo
      src={item.imageUrl}
      icon="person_fill"
      iconSize={40}
      tile="green"
      className="h-19 w-19 rounded-control"
    />
    {item.status === 'approved' && (
      <span
        role="img"
        aria-label={t('providers.checkedByManatenali')}
        title={t('providers.checkedByManatenali')}
        className="absolute -right-1 -bottom-1 inline-flex rounded-full bg-surface text-brand-green"
      >
        <Icon name="verified_fill" size={22} />
      </span>
    )}
  </div>
);

/** The score, its stars and how many gave one; an invitation while nobody has. Both take the same room. */
const Score = ({ rating, count }) => (
  <p className="flex min-h-5 flex-wrap items-center gap-x-1.5 gap-y-1 text-caption text-ink-muted tabular-nums">
    {rating ? (
      <>
        <span className="rounded-full bg-meadow-soft px-2 py-0.5 text-small leading-none font-bold text-ink">
          <span className="sr-only">{t('common.rated')} </span>
          {rating.toFixed(1)}
        </span>
        <HalfStars value={rating} />
        <span className="whitespace-nowrap">({counted(count, 'review', 'reviews')})</span>
      </>
    ) : (
      <span className="font-semibold text-brand-green-dark">{t('providers.beTheFirstToReview')}</span>
    )}
  </p>
);

/** What is known in a provider's favour, each only when the API says so. */
const Trust = ({ item }) => {
  const signs = [
    { label: t('common.verified'), icon: 'verified_user', isTrue: item.status === 'approved' },
    { label: t('providers.topRated'), icon: 'trophy', isTrue: item.isTopRated },
  ].filter(({ isTrue }) => isTrue);
  if (!signs.length) return null;
  return (
    <ul aria-label={t('providers.trust')} className="relative flex flex-wrap items-center gap-2.5 xs:pl-2">
      {signs.map(({ label, icon }) => (
        <li key={label} className="group/sign flex items-center gap-2.5">
          <span aria-hidden="true" className="h-4 border-l border-border-strong group-first/sign:hidden" />
          <span className="inline-flex min-h-6 items-center gap-1.5 rounded-full bg-tile-green px-2.5 text-caption font-bold text-brand-green-dark">
            <Icon name={icon} size={16} className="text-brand-green" />
            {label}
          </span>
        </li>
      ))}
    </ul>
  );
};

/**
 * A provider on the Local Services list, drawn from Docs/local_service_card_reference.png. The name's link covers the
 * card; the heart and the two buttons sit above it. What the API does not send is left out.
 */
export function ProviderCard({ item }) {
  const { id, name, trade, locality, phone, rating, ratingCount, likeCount } = item;
  return (
    <article className={`${frame} flex h-full flex-col gap-2.5`}>
      <Hills />
      <div className="relative flex gap-4">
        <Portrait item={item} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex pr-10">
            <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-meadow-soft px-2.5 py-1 text-caption leading-none font-bold text-brand-green-dark">
              <Icon name={tradeIcon(trade)} size={14} />
              <span className="truncate leading-tight">{fromServer(trade)}</span>
            </span>
          </div>
          <h3 className="line-clamp-2 pr-8 text-title leading-tight font-extrabold break-words text-ink">
            {name}
          </h3>
          {locality && (
            <p className="flex min-w-0 items-center gap-1.5 text-small text-ink">
              <Icon name="location_on" size={16} className="text-brand-green-dark" />
              <span className="truncate">{inTenali(locality)}</span>
            </p>
          )}
          <Score rating={rating} count={ratingCount} />
        </div>
      </div>
      <Trust item={item} />
      <Link
        to={`/places/${id}`}
        state={{ isProvider: true }}
        aria-label={name}
        className="absolute inset-0 rounded-card"
      />
      {likeCount !== undefined && (
        <div className="absolute top-1.5 right-1.5 z-1">
          <ProviderLikeButton provider={item} isIconOnly />
        </div>
      )}
      {phone && (
        <div className="relative z-1 mt-auto grid grid-cols-2 gap-3 xs:pl-10">
          <Button
            href={messageTo(item)}
            target="_blank"
            rel="noreferrer"
            aria-label={t('providers.messageNameOnWhatsapp', { name })}
            variant="outline"
            className="min-h-10"
          >
            <Icon name="chat" size={18} />
            {t('common.message')}
          </Button>
          <Button href={`tel:${phone}`} aria-label={t('common.callName', { name })} className="min-h-10">
            <Icon name="call_fill" size={18} />
            {t('common.call')}
          </Button>
        </div>
      )}
    </article>
  );
}

/** The same card while the list loads. */
export const ProviderCardSkeleton = () => (
  <div className={`${frame} flex flex-col gap-3`}>
    <div className="flex gap-4">
      <div className={`h-19 w-19 shrink-0 ${pulseClass}`} />
      <div className="flex flex-1 flex-col gap-2">
        <div className={`h-5 w-1/3 ${pulseClass}`} />
        <div className={`h-5 w-2/3 ${pulseClass}`} />
        <div className={`h-4 w-1/2 ${pulseClass}`} />
      </div>
    </div>
    <div className={`h-10 ${pulseClass}`} />
  </div>
);
