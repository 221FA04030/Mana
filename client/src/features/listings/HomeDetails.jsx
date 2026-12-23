import { Link } from 'react-router-dom';
import { Badge } from '../../components/Badge.jsx';
import { Gallery } from '../../components/Gallery.jsx';
import { SectionHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Notice } from '../../components/Notice.jsx';
import { Description, DetailLayout, Part } from '../../components/Page.jsx';
import { Photo } from '../../components/Photo.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { SaveButton } from '../../components/SaveButton.jsx';
import { ShareButton } from '../../components/ShareButton.jsx';
import { LeadPrice } from '../../components/SummaryCard.jsx';
import { FURNISHING, LISTING_TYPES } from '../../config/listingTypes.js';
import { formatPrice, timeAgo } from '../../lib/format.js';
import { ModerationTools } from '../moderation/ModerationTools.jsx';
import { HomeContact } from './HomeContact.jsx';
import { OwnerTools } from './ListingActions.jsx';

const type = LISTING_TYPES.house;
const { options: KINDS, icons: KIND_ICONS } = type.chips;
const { options: SUITS } = type.fields.find(({ name }) => name === 'suits');
const box = 'rounded-panel border border-border bg-surface shadow-card';

/** What is known about the home, for the highlights and the details below them. Nobody's guess fills a gap. */
function factsOf({ kind, bedrooms, furnishing, suits }) {
  return [
    { label: 'Type', icon: KIND_ICONS[kind], value: KINDS[kind] },
    { label: 'Bedrooms', icon: 'bed', value: bedrooms, short: `${bedrooms} BHK` },
    { label: 'Furnishing', icon: 'weekend', value: FURNISHING[furnishing] },
    { label: 'Suitable for', icon: 'group', value: SUITS[suits] },
  ].filter(({ value }) => value);
}

const FactIcon = ({ name, isLarge = false }) => (
  <span
    className={`inline-flex shrink-0 items-center justify-center rounded-control bg-tile-green text-brand-green ${isLarge ? 'h-12 w-12' : 'h-10 w-10'}`}
  >
    <Icon name={name} size={isLarge ? 26 : 22} />
  </span>
);

const Highlights = ({ facts }) => (
  <ul aria-label="Highlights" className={`flex justify-around gap-2 px-2 py-4 ${box}`}>
    {facts.map(({ label, icon, value, short = value }) => (
      <li
        key={label}
        className="flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center text-small leading-tight font-bold"
      >
        <FactIcon name={icon} isLarge />
        {short}
      </li>
    ))}
  </ul>
);

const mapOf = (place) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place}, Andhra Pradesh`)}`;

function Place({ listing: { address, locality } }) {
  const place = [address, locality].filter(Boolean).join(', ');
  const full = /tenali/i.test(place) ? place : `${place}, Tenali`;
  return (
    <div className={`flex min-h-14 flex-wrap items-center gap-x-3 px-4 py-1 ${box}`}>
      <p className="flex min-w-0 flex-1 basis-40 items-center gap-2 text-body break-words">
        <Icon name="location_on" size={22} className="text-brand-green" />
        <span className="min-w-0">{full}</span>
      </p>
      <a
        href={mapOf(full)}
        target="_blank"
        rel="noreferrer"
        className="inline-flex min-h-control items-center gap-1 text-body font-bold whitespace-nowrap text-brand-green hover:underline"
      >
        View on Map
        <Icon name="arrow_forward" size={20} />
      </a>
    </div>
  );
}

const Details = ({ facts }) => (
  <dl className={`grid grid-cols-2 gap-x-3 gap-y-4 p-4 ${box}`}>
    {facts.map(({ label, icon, value }) => (
      <div key={label} className="flex min-w-0 items-center gap-2.5">
        <FactIcon name={icon} />
        <div className="min-w-0">
          <dt className="text-caption text-ink-muted">{label}</dt>
          <dd className="text-body leading-tight font-bold break-words">{value}</dd>
        </div>
      </div>
    ))}
  </dl>
);

const Owner = ({ owner }) => (
  <Link
    to={`/people/${owner.id}`}
    className={`flex items-center gap-3.5 p-4 transition-colors hover:border-border-strong ${box}`}
  >
    <Photo
      src={owner.avatarUrl}
      icon="person"
      iconSize={30}
      tile="green"
      className="h-14 w-14 rounded-full"
    />
    <span className="min-w-0 flex-1">
      <span className="block text-small text-ink-muted">Owner</span>
      <span className="block truncate text-lead leading-tight font-bold">{owner.name}</span>
      {owner.locality && <span className="block truncate text-small text-ink-muted">{owner.locality}</span>}
    </span>
    <Icon name="chevron_right" size={22} className="text-ink-muted" />
  </Link>
);

/** "2 BHK Flat for Rent": what it is, beside the owner's own title at the top of the page. */
const nameOf = ({ bedrooms, kind }) =>
  [bedrooms && `${bedrooms} BHK`, KINDS[kind] ?? 'Home', 'for Rent'].filter(Boolean).join(' ');

const STATES = { active: ['green', 'Available'], closed: ['gray', type.closed] };

/** Saving and sharing, at the top of a home's page. */
export const HomeActions = ({ listing }) => (
  <>
    {!listing.isMine && listing.status === 'active' && <SaveButton kind="listing" item={listing} isIcon />}
    <ShareButton title={listing.title} path={`/listings/${listing.id}`} isFloating />
  </>
);

/** A home for rent on its own page, drawn from Docs/home_rental_refrence.png. */
export function HomeDetails({ listing }) {
  const { isMine, details, status } = listing;
  const isOpen = !isMine && status === 'active';
  const facts = factsOf(details);
  const [tone, state] = STATES[status] ?? [];
  return (
    <DetailLayout media={<Gallery photos={listing.photos} name={listing.title} type={type} hasDots />}>
      {isMine && <OwnerTools listing={listing} type={type} />}
      <ModerationTools kind="listing" item={listing} isHidden={status === 'hidden'} />
      <div className="flex items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <SectionHeading>{nameOf(details)}</SectionHeading>
          <LeadPrice per="/ month">{formatPrice(listing.price)}</LeadPrice>
          <p className="text-small text-ink-muted">Listed: {timeAgo(listing.createdAt)}</p>
        </div>
        {state && (
          <Badge tone={tone} isLarge>
            {state}
          </Badge>
        )}
      </div>
      <Highlights facts={facts} />
      <Place listing={listing} />
      {listing.description && (
        <Part title="About this home">
          <Description>{listing.description}</Description>
        </Part>
      )}
      <Part title="Property details">
        <Details facts={facts} />
      </Part>
      <Owner owner={listing.owner} />
      {isOpen && <HomeContact listing={listing} />}
      {!isMine && (
        <Notice tone="green">
          Visit the home and meet the owner before you pay. Never send money in advance.
        </Notice>
      )}
      {isOpen && (
        <div className="flex">
          <ReportButton kind="listing" targetId={listing.id} />
        </div>
      )}
    </DetailLayout>
  );
}
