import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { Author } from '../../components/Author.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { Facts } from '../../components/Facts.jsx';
import { Gallery } from '../../components/Gallery.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { SaveButton } from '../../components/SaveButton.jsx';
import { ShareButton } from '../../components/ShareButton.jsx';
import { LISTING_TYPES } from '../../config/listingTypes.js';
import { apiGet } from '../../lib/api.js';
import { formatPrice, joinParts, timeAgo } from '../../lib/format.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { ModerationTools } from '../moderation/ModerationTools.jsx';
import { Contact, OwnerTools } from './ListingActions.jsx';

const plainLabel = (label) => label.replace(/\?| \(optional\)/g, '');

/** The type's own details in words, then where it is. */
const factRows = (listing, type) => [
  ...type.fields.map(({ name, label, options }) => {
    const value = listing.details[name];
    return [plainLabel(label), options ? options[value] : value];
  }),
  ['Location', joinParts(listing.address, listing.locality)],
];

function Listing({ listing }) {
  const type = LISTING_TYPES[listing.type];
  const { isMine } = listing;
  return (
    <article className="grid gap-5 md:grid-cols-2">
      <Gallery photos={listing.photos} name={listing.title} type={type} />
      <div className="flex min-w-0 flex-col gap-4">
        <div>
          <h1 className="text-[20px] leading-tight font-extrabold break-words">{listing.title}</h1>
          <p className="mt-1 text-[20px] font-extrabold text-brand-green tabular-nums">
            {formatPrice(listing.price)}
            <span className="text-[14px]">{type.per}</span>
          </p>
          <p className="text-[12px] text-ink-muted">Listed: {timeAgo(listing.createdAt)}</p>
        </div>
        {isMine ? (
          <OwnerTools listing={listing} type={type} />
        ) : (
          listing.status === 'active' && <Contact listing={listing} />
        )}
        <ModerationTools kind="listing" item={listing} isHidden={listing.status === 'hidden'} />
        <Facts rows={factRows(listing, type)} />
        {listing.description && (
          <p className="text-[14px] leading-relaxed break-words whitespace-pre-line">{listing.description}</p>
        )}
        <Author person={listing.owner} note={listing.owner.locality} />
        <div className="flex flex-wrap items-center gap-2">
          {!isMine && listing.status === 'active' && <SaveButton kind="listing" item={listing} />}
          <ShareButton title={listing.title} path={`/listings/${listing.id}`} />
          {!isMine && listing.status === 'active' && <ReportButton kind="listing" targetId={listing.id} />}
        </div>
        {!isMine && (
          <p className="text-[12px] text-ink-muted">
            Meet in person and check before you pay. Never send money in advance.
          </p>
        )}
      </div>
    </article>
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
    <div className="px-4">
      <DetailState
        query={listing}
        icon="sell"
        missing="This listing is no longer here"
        back={{ to: '/explore', label: 'Explore Tenali' }}
      >
        {(data) => <Listing key={data.id} listing={data} />}
      </DetailState>
    </div>
  );
}
