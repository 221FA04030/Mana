import { useParams } from 'react-router-dom';
import { ContactLinks } from '../../components/ContactLinks.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { Facts } from '../../components/Facts.jsx';
import { Gallery } from '../../components/Gallery.jsx';
import { PageHeading } from '../../components/Heading.jsx';
import { Description, DetailLayout, Page } from '../../components/Page.jsx';
import { Rating } from '../../components/Rating.jsx';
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
    <DetailLayout media={<Gallery photos={place.photos} name={place.name} type={type} />}>
      <div>
        <p className="text-small font-bold text-brand-green">{place.category}</p>
        <PageHeading>{place.name}</PageHeading>
        {place.rating && (
          <p className="mt-1 flex items-center gap-1 text-body">
            <Rating value={place.rating} />
            <span className="text-ink-muted">({place.ratingCount} ratings)</span>
          </p>
        )}
      </div>
      <ReviewTools item={place} kind={KINDS.place} />
      <ContactLinks
        phone={place.phone}
        where={place.address ? [place.name, place.address, place.locality] : []}
      />
      <Facts rows={rows} />
      <Description>{place.description}</Description>
      <div className="flex flex-wrap items-center gap-2">
        {!place.isMine && isLive(place) && <SaveButton kind="place" item={place} />}
        <ShareButton title={place.name} path={`/places/${place.id}`} />
        {!place.isMine && isLive(place) && <ReportButton kind="place" targetId={place.id} />}
      </div>
    </DetailLayout>
  );
}

export function PlacePage() {
  const { id } = useParams();
  const place = useReviewed(KINDS.place, id);
  usePageTitle(place.data?.name ?? 'Place');
  return (
    <Page>
      <DetailState
        query={place}
        icon="storefront"
        missing="This place is no longer here"
        back={{ to: '/explore', label: 'Explore Tenali' }}
      >
        {(data) => <Place key={data.id} place={data} />}
      </DetailState>
    </Page>
  );
}
