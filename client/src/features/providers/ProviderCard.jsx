import { Link } from 'react-router-dom';
import { Badge } from '../../components/Badge.jsx';
import { Button } from '../../components/Button.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Photo } from '../../components/Photo.jsx';
import { pulseClass } from '../../components/Skeleton.jsx';
import { RatingCount } from '../../components/Stars.jsx';
import { ProviderLikeButton } from './ProviderLikeButton.jsx';
import { skillIcon, tradeIcon } from './useProvider.js';

const frame = 'relative rounded-card border border-meadow bg-surface p-3 shadow-card';
const MOST_SKILLS = 3;

const inTenali = (locality) => (/tenali/i.test(locality) ? locality : `${locality}, Tenali`);
const messageTo = ({ name, phone }) =>
  `https://wa.me/${phone.slice(1)}?text=${encodeURIComponent(`Hi ${name}, I found you on ManaTenali. Are you available?`)}`;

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
        aria-label="Checked by ManaTenali"
        title="Checked by ManaTenali"
        className="absolute -right-1 -bottom-1 inline-flex rounded-full bg-surface text-brand-green"
      >
        <Icon name="verified_fill" size={22} />
      </span>
    )}
  </div>
);

/** Rating | experience. Each fact brings the line before it; the one that starts a row has its line cut off. */
const Facts = ({ item: { rating, ratingCount, experienceYears } }) => (
  <div className="overflow-hidden">
    <ul
      aria-label="At a glance"
      className="-ml-2 flex flex-wrap gap-y-1 text-caption tracking-tight text-ink-muted *:border-l *:border-border-strong *:px-2"
    >
      <li className="inline-flex items-center">
        {rating ? <RatingCount rating={rating} count={ratingCount} isLong isSmall /> : 'No reviews yet'}
      </li>
      {experienceYears > 0 && (
        <li className="inline-flex items-center gap-1 whitespace-nowrap">
          <Icon name="work" size={14} className="text-brand-green-dark" />
          {experienceYears}+ {experienceYears === 1 ? 'year' : 'years'} experience
        </li>
      )}
    </ul>
  </div>
);

const Skills = ({ skills }) => (
  <ul aria-label="Specializations" className="flex flex-wrap gap-2">
    {skills.slice(0, MOST_SKILLS).map((skill) => {
      const { icon, tone } = skillIcon(skill);
      return (
        <li
          key={skill}
          className="inline-flex min-h-8 max-w-full min-w-0 flex-auto items-center justify-center gap-1.5 rounded-full bg-surface-soft px-2.5 text-caption font-medium text-ink"
        >
          <Icon name={icon} size={16} className={tone} />
          <span className="truncate">{skill}</span>
        </li>
      );
    })}
  </ul>
);

/**
 * A provider on the Local Services list, drawn from Docs/local_service_card_refernce.png. The name's link covers the
 * card; the heart and the two buttons sit above it. What the API does not send is left out.
 */
export function ProviderCard({ item }) {
  const { id, name, trade, locality, phone, isTopRated, likeCount, specializations = [] } = item;
  return (
    <article className={`${frame} flex h-full flex-col gap-3`}>
      <Hills />
      <div className="relative flex gap-2.5">
        <Portrait item={item} />
        <div className="flex min-w-0 flex-1 flex-col gap-1 border-l border-meadow pl-2.5">
          <div className="flex min-h-6 flex-wrap items-center gap-1.5 pr-10">
            <span className="inline-flex max-w-full items-center gap-1.5 rounded-control bg-meadow-soft px-2 py-1 text-caption leading-none font-bold text-brand-green-dark">
              <Icon name={tradeIcon(trade)} size={14} />
              <span className="truncate leading-tight">{trade}</span>
            </span>
            {isTopRated && <Badge tone="amber">Top rated</Badge>}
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
          <div className="mt-auto pt-1">
            <Facts item={item} />
          </div>
        </div>
      </div>
      {specializations.length > 0 && (
        <div className="relative">
          <Skills skills={specializations} />
        </div>
      )}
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
        <div className="relative z-1 mt-auto grid grid-cols-2 gap-3 xs:pl-16">
          <Button
            href={messageTo(item)}
            target="_blank"
            rel="noreferrer"
            aria-label={`Message ${name} on WhatsApp`}
            variant="outline"
            className="min-h-10"
          >
            <Icon name="chat" size={18} />
            Message
          </Button>
          <Button href={`tel:${phone}`} aria-label={`Call ${name}`} className="min-h-10">
            <Icon name="call_fill" size={18} />
            Call
          </Button>
        </div>
      )}
    </article>
  );
}

/** The same card while the list loads. */
export const ProviderCardSkeleton = () => (
  <div className={`${frame} flex flex-col gap-3`}>
    <div className="flex gap-2.5">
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
