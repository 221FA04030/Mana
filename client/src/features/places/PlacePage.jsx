import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { DetailState } from '../../components/DetailState.jsx';
import { Facts } from '../../components/Facts.jsx';
import { Gallery } from '../../components/Gallery.jsx';
import { quietButton } from '../../components/PagedList.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { ShareButton } from '../../components/ShareButton.jsx';
import { pillButton } from '../../components/StateCard.jsx';
import { PLACE_TYPES } from '../../config/placeTypes.js';
import { apiGet } from '../../lib/api.js';
import { formatPrice, joinParts } from '../../lib/format.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { useMe } from '../auth/useAuth.js';
import { OwnerTools, ReviewTools } from './PlaceTools.jsx';

function directionsTo({ name, address, locality }) {
  const destination = [name, address, locality, 'Tenali, Andhra Pradesh'].filter(Boolean).join(', ');
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

function Place({ place }) {
  const { user } = useMe();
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
        {place.isMine && <OwnerTools place={place} />}
        {user?.role === 'admin' && place.review && <ReviewTools key={place.review.version} place={place} />}
        <div className="flex gap-2">
          {place.phone && (
            <a
              href={`tel:${place.phone}`}
              className={`${pillButton} inline-flex h-11 flex-1 items-center justify-center`}
            >
              Call
            </a>
          )}
          {place.address && (
            <a
              href={directionsTo(place)}
              target="_blank"
              rel="noreferrer"
              className={`${quietButton} inline-flex h-11 flex-1 items-center justify-center`}
            >
              Directions
            </a>
          )}
        </div>
        <Facts rows={rows} />
        {place.description && (
          <p className="text-[14px] leading-relaxed break-words whitespace-pre-line">{place.description}</p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <ShareButton title={place.name} path={`/places/${place.id}`} />
          {!place.isMine && <ReportButton targetType="place" targetId={place.id} />}
        </div>
      </div>
    </article>
  );
}

export function usePlace(id) {
  return useQuery({
    queryKey: ['place', id],
    queryFn: async ({ signal }) => (await apiGet(`/places/${id}`, { signal })).data,
  });
}

export function PlacePage() {
  const { id } = useParams();
  const place = usePlace(id);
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
