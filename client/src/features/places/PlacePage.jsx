import { useParams } from 'react-router-dom';
import { BackButton } from '../../components/BackButton.jsx';
import { ContactLinks } from '../../components/ContactLinks.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { Facts } from '../../components/Facts.jsx';
import { Gallery } from '../../components/Gallery.jsx';
import { PageHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Notice } from '../../components/Notice.jsx';
import { Description, DetailLayout, Page, Part } from '../../components/Page.jsx';
import { PickRail } from '../../components/PickRail.jsx';
import { Rating } from '../../components/Rating.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { SaveButton } from '../../components/SaveButton.jsx';
import { ShareButton } from '../../components/ShareButton.jsx';
import { SpecTiles } from '../../components/SpecTiles.jsx';
import { AMENITIES, PLACE_TYPES } from '../../config/placeTypes.js';
import { formatPrice, joinParts } from '../../lib/format.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { isLive, KINDS } from '../review/kinds.js';
import { ReviewTools } from '../review/ReviewTools.jsx';
import { useReviewed } from '../review/useReviewed.js';
import { PlaceCard } from './PlaceCard.jsx';

function Place({ place }) {
  const type = PLACE_TYPES[place.type];
  const prices = [place.priceFrom, place.priceTo].filter(Boolean).map(formatPrice).join(' to ');
  const menu = (place.menu ?? '').split('\n').filter((dish) => dish.trim());
  const isHotel = place.type === 'hotel';
  const specs = [
    {
      icon: 'currency_rupee',
      label: isHotel ? 'Rooms per night' : 'Cost for one',
      value: prices && (place.priceTo ? prices : `From ${prices}`),
    },
    { icon: 'schedule', label: 'Open', value: place.hours },
    { icon: 'star_fill', label: 'Known for', value: place.knownFor },
  ];
  const rows = [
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
      {isHotel && (
        <Notice tone="green">
          You book directly with the hotel: call to ask for a room. Nothing is booked or paid here.
        </Notice>
      )}
      <SpecTiles specs={specs} />
      {place.amenities?.length > 0 && (
        <Part title="What it has">
          <ul className="grid grid-cols-2 gap-x-3 gap-y-2.5 sm:grid-cols-3">
            {place.amenities
              .filter((key) => AMENITIES[key])
              .map((key) => (
                <li key={key} className="flex items-center gap-2 text-body font-semibold">
                  <Icon name={AMENITIES[key].icon} size={20} className="text-brand-green" />
                  {AMENITIES[key].label}
                </li>
              ))}
          </ul>
        </Part>
      )}
      {menu.length > 0 && (
        <Part title="Menu">
          <ul className="divide-y divide-border rounded-card border border-border bg-surface px-4 text-body">
            {menu.map((dish, i) => (
              <li key={i} className="py-2.5 break-words">
                {dish}
              </li>
            ))}
          </ul>
        </Part>
      )}
      {place.description && (
        <Part title="About">
          <Description>{place.description}</Description>
        </Part>
      )}
      <Part title="Where to find it">
        <Facts rows={rows} />
      </Part>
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
      <BackButton to={PLACE_TYPES[place.data?.type]?.path ?? '/explore'} />
      <DetailState
        query={place}
        icon="storefront"
        missing="This place is no longer here"
        back={{ to: '/explore', label: 'Explore Tenali' }}
      >
        {(data) => (
          <>
            <Place key={data.id} place={data} />
            <PickRail
              title={`More ${PLACE_TYPES[data.type].noun}`}
              icon="grid_view"
              queryKey={['places']}
              path="/places"
              query={{ type: data.type }}
              keep={(item) => item.id !== data.id}
            >
              {(item) => <PlaceCard item={item} />}
            </PickRail>
          </>
        )}
      </DetailState>
    </Page>
  );
}
