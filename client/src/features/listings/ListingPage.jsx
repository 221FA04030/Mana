import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { Author } from '../../components/Author.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { Photo } from '../../components/Photo.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { ShareButton } from '../../components/ShareButton.jsx';
import { LISTING_TYPES } from '../../config/listingTypes.js';
import { apiGet } from '../../lib/api.js';
import { formatPrice, joinParts, timeAgo } from '../../lib/format.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { Contact, OwnerTools, SaveButton } from './ListingActions.jsx';

function Gallery({ listing, type }) {
  const [first, ...rest] = listing.photos;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Photo
        src={first?.url}
        alt={listing.title}
        icon={type.icon}
        iconSize={56}
        tile={type.tile}
        className="aspect-4/3 w-full rounded-2xl"
      />
      {rest.length > 0 && (
        <ul className="no-scrollbar relative flex gap-2 overflow-x-auto">
          {rest.map(({ id, url }, i) => (
            <li key={id} className="shrink-0">
              <a href={url} target="_blank" rel="noreferrer" aria-label={`Open photo ${i + 2}`}>
                <Photo src={url} icon={type.icon} tile={type.tile} className="h-20 w-20 rounded-xl" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const plainLabel = (label) => label.replace(/\?| \(optional\)/g, '');

function Facts({ listing, type }) {
  const rows = type.fields
    .map(({ name, label, options }) => [plainLabel(label), options, listing.details[name]])
    .filter(([, , value]) => value !== undefined)
    .map(([label, options, value]) => [label, options ? options[value] : value]);
  rows.push(['Location', joinParts(listing.address, listing.locality)]);
  return (
    <dl className="divide-y divide-border rounded-2xl border border-border px-4">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 py-2.5 text-[13px]">
          <dt className="text-ink-muted">{label}</dt>
          <dd className="min-w-0 text-right font-bold break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Listing({ listing }) {
  const type = LISTING_TYPES[listing.type];
  const { isMine } = listing;
  return (
    <article className="grid gap-5 md:grid-cols-2">
      <Gallery listing={listing} type={type} />
      <div className="flex min-w-0 flex-col gap-4">
        <div>
          <h1 className="text-[20px] leading-tight font-extrabold break-words">{listing.title}</h1>
          <p className="mt-1 text-[20px] font-extrabold text-brand-green tabular-nums">
            {formatPrice(listing.price)}
            <span className="text-[14px]">{type.per}</span>
          </p>
          <p className="text-[12px] text-ink-muted">Listed: {timeAgo(listing.createdAt)}</p>
        </div>
        {isMine ? <OwnerTools listing={listing} type={type} /> : <Contact listing={listing} />}
        <Facts listing={listing} type={type} />
        {listing.description && (
          <p className="text-[14px] leading-relaxed break-words whitespace-pre-line">{listing.description}</p>
        )}
        <Author person={listing.owner} note={listing.owner.locality} />
        <div className="flex flex-wrap items-center gap-2">
          {!isMine && <SaveButton listing={listing} />}
          <ShareButton title={listing.title} path={`/listings/${listing.id}`} />
          {!isMine && <ReportButton targetType="listing" targetId={listing.id} />}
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
