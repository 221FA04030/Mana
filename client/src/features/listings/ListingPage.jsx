import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { Author } from '../../components/Author.jsx';
import { ContactLinks } from '../../components/ContactLinks.jsx';
import { ItemActions } from '../../components/DetailCards.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { Facts } from '../../components/Facts.jsx';
import { Gallery } from '../../components/Gallery.jsx';
import { Notice } from '../../components/Notice.jsx';
import { Description, DetailLayout, Page, Part } from '../../components/Page.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { PickRail } from '../../components/PickRail.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { SaveButton } from '../../components/SaveButton.jsx';
import { ShareButton } from '../../components/ShareButton.jsx';
import { SpecTiles } from '../../components/SpecTiles.jsx';
import { LISTING_TYPES } from '../../config/listingTypes.js';
import { isRental } from '../../config/rentals.js';
import { apiGet } from '../../lib/api.js';
import { formatPrice, joinParts, timeAgo } from '../../lib/format.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { ListingCard } from '../home/components/cards.jsx';
import { ModerationTools } from '../moderation/ModerationTools.jsx';
import { LeafyTop } from '../providers/ProviderBackdrop.jsx';
import { HomeDetails } from './HomeDetails.jsx';
import { Contact, OwnerTools } from './ListingActions.jsx';

const plainLabel = (label) => label.replace(/\?| \(optional\)/g, '');

/** One of the type's own details in words. */
const wordsOf = ({ name, options, isPrice }, { details }) => {
  const value = details[name];
  if (options) return options[value];
  return isPrice && value ? formatPrice(value) : value;
};
/** The first things people ask, as tiles; then what is left, then where it is. */
const specsOf = (listing, type) =>
  Object.entries(type.specs).map(([name, icon]) => {
    const field = type.fields.find((one) => one.name === name);
    return { icon, label: plainLabel(field.label), value: wordsOf(field, listing) };
  });
const factRows = (listing, type) => [
  ...type.fields
    .filter(({ name, isLong }) => !isLong && !(name in type.specs))
    .map((field) => [field.fact ?? plainLabel(field.label), wordsOf(field, listing)]),
  ['Location', joinParts(listing.address, listing.locality)],
];

const DEAL = {
  product: 'Meet in person and check before you pay. Never send money in advance.',
  rental:
    'You book directly with the owner: call to agree on the time, price and papers. Nothing is booked or paid here.',
};

function Listing({ listing }) {
  const type = LISTING_TYPES[listing.type];
  const { isMine } = listing;
  return (
    <DetailLayout media={<Gallery photos={listing.photos} name={listing.title} type={type} />}>
      <div>
        <p className="text-headline font-extrabold text-brand-green tabular-nums">
          {formatPrice(listing.price)}
          <span className="text-reading">{type.per}</span>
        </p>
        <p className="text-small text-ink-muted">Listed: {timeAgo(listing.createdAt)}</p>
      </div>
      {isMine ? (
        <OwnerTools listing={listing} type={type} />
      ) : (
        listing.status === 'active' && <Contact listing={listing} />
      )}
      <ModerationTools kind="listing" item={listing} isHidden={listing.status === 'hidden'} />
      <SpecTiles specs={specsOf(listing, type)} />
      {listing.description && (
        <Part title="About">
          <Description>{listing.description}</Description>
        </Part>
      )}
      {listing.details.terms && (
        <Part title="Rental conditions">
          <Description>{listing.details.terms}</Description>
        </Part>
      )}
      <Part title="Details">
        <Facts rows={factRows(listing, type)} />
        {listing.address && <ContactLinks where={[listing.address, listing.locality]} />}
      </Part>
      <Part title={listing.type === 'product' ? 'Seller' : 'Owner'}>
        <div className="rounded-card border border-border bg-surface p-3">
          <Author person={listing.owner} note={listing.owner.locality ?? 'See their other listings'} />
        </div>
      </Part>
      <div className="flex flex-wrap items-center gap-2">
        {!isMine && listing.status === 'active' && <SaveButton kind="listing" item={listing} />}
        <ShareButton title={listing.title} path={`/listings/${listing.id}`} />
        {!isMine && listing.status === 'active' && <ReportButton kind="listing" targetId={listing.id} />}
      </div>
      {!isMine && <Notice tone="green">{DEAL[isRental(listing.type) ? 'rental' : listing.type]}</Notice>}
    </DetailLayout>
  );
}

function MoreLikeThis({ listing: { id, type, details } }) {
  const { category } = details;
  return (
    <PickRail
      title="More like this"
      icon="grid_view"
      queryKey={['listings']}
      path="/listings"
      query={{ type, ...(category && { category }) }}
      keep={(item) => item.id !== id}
    >
      {(item) => <ListingCard item={item} />}
    </PickRail>
  );
}

export function ListingPage() {
  const { id } = useParams();
  const listing = useQuery({
    queryKey: ['listing', id],
    queryFn: async ({ signal }) => (await apiGet(`/listings/${id}`, { signal })).data,
  });
  usePageTitle(listing.data?.title ?? 'Listing');
  const isHome = listing.data?.type === 'house';
  return (
    <Page>
      {isHome && <LeafyTop />}
      <PageTop
        title={listing.isPending ? '' : (listing.data?.title ?? 'Listing')}
        actions={
          isHome && (
            <ItemActions
              kind={!listing.data.isMine && listing.data.status === 'active' ? 'listing' : undefined}
              item={listing.data}
              path={`/listings/${id}`}
            />
          )
        }
      />
      <DetailState
        query={listing}
        icon="sell"
        missing="This listing is no longer here"
        back={{ to: '/explore', label: 'Explore Tenali' }}
      >
        {(data) => (
          <>
            {data.type === 'house' ? (
              <HomeDetails key={data.id} listing={data} />
            ) : (
              <Listing key={data.id} listing={data} />
            )}
            <MoreLikeThis listing={data} />
          </>
        )}
      </DetailState>
    </Page>
  );
}
