import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { Author } from '../../components/Author.jsx';
import { Button } from '../../components/Button.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { Facts } from '../../components/Facts.jsx';
import { Gallery } from '../../components/Gallery.jsx';
import { PageHeading } from '../../components/Heading.jsx';
import { Description, DetailLayout, Page } from '../../components/Page.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { SaveButton } from '../../components/SaveButton.jsx';
import { ShareButton } from '../../components/ShareButton.jsx';
import { LISTING_TYPES } from '../../config/listingTypes.js';
import { apiGet } from '../../lib/api.js';
import { formatPrice, joinParts, timeAgo } from '../../lib/format.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { KINDS } from '../review/kinds.js';
import { AdminTools } from '../review/ReviewTools.jsx';
import { ModerationTools } from '../moderation/ModerationTools.jsx';
import { useMe } from '../auth/useAuth.js';
import { Contact, DeleteListing, OwnerTools } from './ListingActions.jsx';

const plainLabel = (label) => label.replace(/\?| \(optional\)/g, '');

/** The type's own details in words, then where it is. */
const factRows = (listing, type) => [
  ...type.fields.map(({ name, label, fact, options, isPrice }) => {
    const value = listing.details[name];
    const words = isPrice && value ? formatPrice(value) : value;
    return [fact ?? plainLabel(label), options ? options[value] : words];
  }),
  ['Location', joinParts(listing.address, listing.locality)],
];

/** For admins, on a rental: decide about it, correct it or remove it. */
function RentalAdminTools({ listing }) {
  return (
    <>
      <AdminTools key={listing.review.version} item={listing} kind={KINDS.listing} />
      {!listing.isMine && (
        <div className="flex flex-wrap items-center gap-2">
          <Button to={`/listings/${listing.id}/edit`} variant="quiet">
            Edit
          </Button>
          <DeleteListing listing={listing} next="/rentals/manage" />
        </div>
      )}
    </>
  );
}

function Listing({ listing }) {
  const { user } = useMe();
  const type = LISTING_TYPES[listing.type];
  const { isMine } = listing;
  return (
    <DetailLayout media={<Gallery photos={listing.photos} name={listing.title} type={type} />}>
      <div>
        <PageHeading>{listing.title}</PageHeading>
        <p className="mt-1 text-headline font-extrabold text-brand-green tabular-nums">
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
      {listing.review ? (
        user?.role === 'admin' && <RentalAdminTools listing={listing} />
      ) : (
        <ModerationTools kind="listing" item={listing} isHidden={listing.status === 'hidden'} />
      )}
      <Facts rows={factRows(listing, type)} />
      <Description>{listing.description}</Description>
      <Author person={listing.owner} note={listing.owner.locality} />
      <div className="flex flex-wrap items-center gap-2">
        {!isMine && listing.status === 'active' && <SaveButton kind="listing" item={listing} />}
        <ShareButton title={listing.title} path={`/listings/${listing.id}`} />
        {!isMine && listing.status === 'active' && <ReportButton kind="listing" targetId={listing.id} />}
      </div>
      {!isMine && (
        <p className="text-small text-ink-muted">
          Meet in person and check before you pay. Never send money in advance.
        </p>
      )}
    </DetailLayout>
  );
}

export function ListingPage() {
  const { id } = useParams();
  const listing = useQuery({
    queryKey: ['listing', id],
    queryFn: async ({ signal }) => (await apiGet(`/listings/${id}`, { signal })).data,
  });
  usePageTitle(listing.data?.title ?? 'Listing');
  return (
    <Page>
      <DetailState
        query={listing}
        icon="sell"
        missing="This listing is no longer here"
        back={{ to: '/explore', label: 'Explore Tenali' }}
      >
        {(data) => <Listing key={data.id} listing={data} />}
      </DetailState>
    </Page>
  );
}
