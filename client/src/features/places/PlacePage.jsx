import { useParams } from 'react-router-dom';
import { ContactLinks } from '../../components/ContactLinks.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { Facts } from '../../components/Facts.jsx';
import { Gallery } from '../../components/Gallery.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { SaveButton } from '../../components/SaveButton.jsx';
import { ShareButton } from '../../components/ShareButton.jsx';
import { PLACE_TYPES } from '../../config/placeTypes.js';
import { formatPrice, joinParts } from '../../lib/format.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { isLive, KINDS } from '../review/kinds.js';
import { ReviewTools } from '../review/ReviewTools.jsx';
import { useReviewed } from '../review/useReviewed.js';

function Place({ place }) {
  const type = PLACE_TYPES[place.type];
  const prices = [place.priceFrom, place.priceTo].filter(Boolean).map(formatPrice).join(' to ');
  const rows = [
    ['Known for', place.knownFor],
    ['Rooms per night', prices && (place.priceTo ? prices : `From ${prices}`)],
    ['Open', place.hours],
    ['Phone', place.phone],
    ['Location', joinParts(place.address, place.locality)],
  ];
  return (
    <article className="grid gap-5 md:grid-cols-2">
      <Gallery photos={place.photos} name={place.name} type={type} />
      <div className="flex min-w-0 flex-col gap-4">
        <div>
          <p className="text-[12px] font-bold text-brand-green">{place.category}</p>
          <h1 className="text-[20px] leading-tight font-extrabold break-words">{place.name}</h1>
          {place.rating && (
            <p className="mt-1 text-[13px] font-bold">
              <span aria-hidden="true">★ </span>
              <span className="sr-only">Rated </span>
              {place.rating.toFixed(1)}{' '}
              <span className="font-normal text-ink-muted">({place.ratingCount} ratings)</span>
            </p>
          )}
        </div>
        <ReviewTools item={place} kind={KINDS.place} />
        <ContactLinks
          phone={place.phone}
          where={place.address ? [place.name, place.address, place.locality] : []}
        />
        <Facts rows={rows} />
        {place.description && (
          <p className="text-[14px] leading-relaxed break-words whitespace-pre-line">{place.description}</p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {!place.isMine && isLive(place) && <SaveButton kind="place" item={place} />}
          <ShareButton title={place.name} path={`/places/${place.id}`} />
          {!place.isMine && isLive(place) && <ReportButton kind="place" targetId={place.id} />}
        </div>
      </div>
    </article>
  );
}

export function PlacePage() {
  const { id } = useParams();
  const place = useReviewed(KINDS.place, id);
  usePageTitle(place.data?.name ?? 'Place');
  return (
    <div className="px-4">
      <DetailState
        query={place}
        icon="storefront"
        missing="This place is no longer here"
        back={{ to: '/explore', label: 'Explore Tenali' }}
      >
        {(data) => <Place key={data.id} place={data} />}
      </DetailState>
    </div>
  );
}
