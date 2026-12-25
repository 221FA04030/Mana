import { Link } from 'react-router-dom';
import { Badge } from '../../components/Badge.jsx';
import { FactGrid, Highlights, MapCard } from '../../components/DetailCards.jsx';
import { Gallery } from '../../components/Gallery.jsx';
import { SectionHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Notice } from '../../components/Notice.jsx';
import { Description, DetailLayout, Part } from '../../components/Page.jsx';
import { Photo } from '../../components/Photo.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { RoleBadge } from '../../components/RoleBadge.jsx';
import { LeadPrice } from '../../components/SummaryCard.jsx';
import { panelClass } from '../../components/surfaces.js';
import { FURNISHING, LISTING_TYPES } from '../../config/listingTypes.js';
import { postedBy } from '../../config/publicRoles.js';
import { formatPrice, joinParts, timeAgo } from '../../lib/format.js';
import { ModerationTools } from '../moderation/ModerationTools.jsx';
import { OwnerContact } from './OwnerContact.jsx';
import { OwnerTools } from './ListingActions.jsx';
import { t } from '../../i18n/t.js';
import { localityName } from '../../config/localities.js';

const type = LISTING_TYPES.house;
const { options: KINDS, icons: KIND_ICONS } = type.chips;
const { options: SUITS } = type.fields.find(({ name }) => name === 'suits');

/** What is known about the home, for the highlights and the details below them. Nobody's guess fills a gap. */
function factsOf({ kind, bedrooms, furnishing, suits }) {
  return [
    { label: t('common.type'), icon: KIND_ICONS[kind], value: KINDS[kind] },
    { label: t('common.bedrooms'), icon: 'bed', value: bedrooms, short: `${bedrooms} BHK` },
    { label: t('common.furnishing'), icon: 'weekend', value: FURNISHING[furnishing] },
    { label: t('listings.suitableFor'), icon: 'group', value: SUITS[suits] },
  ];
}

const Owner = ({ owner }) => (
  <Link
    to={`/people/${owner.id}`}
    className={`flex items-center gap-3.5 p-4 transition-colors hover:border-border-strong ${panelClass}`}
  >
    <Photo
      src={owner.avatarUrl}
      icon="person"
      iconSize={30}
      tile="green"
      className="h-14 w-14 rounded-full"
    />
    <span className="min-w-0 flex-1">
      <span className="block text-small text-ink-muted">{t('common.owner')}</span>
      <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
        <span className="max-w-full truncate text-lead leading-tight font-bold">{owner.name}</span>
        <RoleBadge person={owner} />
      </span>
      <span className="block text-small text-ink-muted">
        {joinParts(postedBy(owner), localityName(owner.locality))}
      </span>
    </span>
    <Icon name="chevron_right" size={22} className="text-ink-muted" />
  </Link>
);

/** "2 BHK Flat for Rent": what it is, beside the owner's own title at the top of the page. */
const nameOf = ({ bedrooms, kind }) =>
  t('listings.kindForRent', {
    kind: [bedrooms && `${bedrooms} BHK`, KINDS[kind] ?? t('listings.home2')].filter(Boolean).join(' '),
  });

const STATES = {
  active: () => ['green', t('common.available')],
  closed: () => ['gray', type.closed],
};

/** A home for rent on its own page, drawn from Docs/home_rental_refrence.png. */
export function HomeDetails({ listing }) {
  const { isMine, details, status } = listing;
  const isOpen = !isMine && status === 'active';
  const facts = factsOf(details);
  const [tone, state] = STATES[status]?.() ?? [];
  return (
    <DetailLayout media={<Gallery photos={listing.photos} name={listing.title} type={type} hasDots />}>
      {isMine && <OwnerTools listing={listing} type={type} />}
      <ModerationTools kind="listing" item={listing} isHidden={status === 'hidden'} />
      <div className="flex items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <SectionHeading>{nameOf(details)}</SectionHeading>
          <LeadPrice per={t('listings.perMonth')}>{formatPrice(listing.price)}</LeadPrice>
          <p className="text-small text-ink-muted">
            {t('listings.listedCreatedat', { createdAt: timeAgo(listing.createdAt) })}
          </p>
        </div>
        {state && (
          <Badge tone={tone} isLarge>
            {state}
          </Badge>
        )}
      </div>
      <Highlights facts={facts} />
      <MapCard where={[listing.address, listing.locality]} />
      {listing.description && (
        <Part title={t('listings.aboutThisHome')}>
          <Description>{listing.description}</Description>
        </Part>
      )}
      <Part title={t('listings.propertyDetails')}>
        <FactGrid facts={facts} />
      </Part>
      <Owner owner={listing.owner} />
      {isOpen && <OwnerContact listing={listing} />}
      {!isMine && <Notice tone="green">{t('listings.visitTheHomeAndMeet')}</Notice>}
      {isOpen && (
        <div className="flex">
          <ReportButton kind="listing" targetId={listing.id} />
        </div>
      )}
    </DetailLayout>
  );
}
