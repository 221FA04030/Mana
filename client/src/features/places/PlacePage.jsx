import { useLocation, useParams } from 'react-router-dom';
import { ContactLinks } from '../../components/ContactLinks.jsx';
import { FactGrid, Highlights, IconGrid, ItemActions, MapCard } from '../../components/DetailCards.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { Gallery } from '../../components/Gallery.jsx';
import { SectionHeading } from '../../components/Heading.jsx';
import { Notice } from '../../components/Notice.jsx';
import { Description, DetailLayout, Page, Part } from '../../components/Page.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { PickRail } from '../../components/PickRail.jsx';
import { Rating } from '../../components/Rating.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { LeadPrice } from '../../components/SummaryCard.jsx';
import { panelClass } from '../../components/surfaces.js';
import { AMENITIES, PLACE_TYPES } from '../../config/placeTypes.js';
import { formatPhone, formatPrice } from '../../lib/format.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { LeafyTop } from '../providers/ProviderBackdrop.jsx';
import { ProviderProfile, ProviderSkeleton } from '../providers/ProviderProfile.jsx';
import { isLive, KINDS } from '../review/kinds.js';
import { ReviewTools } from '../review/ReviewTools.jsx';
import { useReviewed } from '../review/useReviewed.js';
import { PlaceCard } from './PlaceCard.jsx';

const countOf = (n, one, many) => n > 0 && `${n} ${n === 1 ? one : many}`;

/** Somewhere to eat, stay or shop on its own page, laid out like a home for rent. */
function Place({ place }) {
  const { name, category, address, locality, rating } = place;
  const type = PLACE_TYPES[place.type];
  const prices = [place.priceFrom, place.priceTo].filter(Boolean).map(formatPrice).join(' to ');
  const menu = (place.menu ?? '').split('\n').filter((dish) => dish.trim());
  const amenities = (place.amenities ?? []).filter((key) => AMENITIES[key]).map((key) => AMENITIES[key]);
  const facts = [
    { icon: 'schedule', label: 'Open', value: place.hours },
    { icon: 'call', label: 'Phone', value: place.phone && formatPhone(place.phone) },
  ];
  return (
    <DetailLayout media={<Gallery photos={place.photos} name={name} type={type} hasDots />}>
      <ReviewTools item={place} kind={KINDS.place} />
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
        <div className="flex min-w-0 flex-col gap-1">
          <SectionHeading>{[category, locality].filter(Boolean).join(' in ')}</SectionHeading>
          {prices && <LeadPrice per={type.price}>{place.priceTo ? prices : `From ${prices}`}</LeadPrice>}
        </div>
        {rating && (
          <p className="flex items-center gap-1 rounded-full bg-tile-green px-4 py-2 text-small">
            <Rating value={rating} />
            <span className="text-brand-green-dark">
              ({place.ratingCount} {place.ratingCount === 1 ? 'rating' : 'ratings'})
            </span>
          </p>
        )}
      </div>
      <Highlights
        facts={[
          { icon: type.icon, label: 'Kind', value: category },
          { icon: 'star', label: 'Known for', value: place.knownFor },
          { icon: 'menu_book', label: 'Menu', value: countOf(menu.length, 'dish', 'dishes') },
          { icon: 'verified', label: 'Amenities', value: countOf(amenities.length, 'amenity', 'amenities') },
        ]}
      />
      <MapCard name={name} where={[address, locality]} />
      {place.description && (
        <Part title="About">
          <Description>{place.description}</Description>
        </Part>
      )}
      {facts.some(({ value }) => value) && (
        <Part title="Details">
          <FactGrid facts={facts} />
        </Part>
      )}
      {amenities.length > 0 && (
        <Part title="Amenities">
          <IconGrid items={amenities} />
        </Part>
      )}
      {menu.length > 0 && (
        <Part title="Menu">
          <ul className={`divide-y divide-border px-4 py-1 text-body ${panelClass}`}>
            {menu.map((dish, i) => (
              <li key={i} className="py-2.5 break-words">
                {dish}
              </li>
            ))}
          </ul>
        </Part>
      )}
      <ContactLinks phone={place.phone} where={address ? [name, address, locality] : []} />
      {place.type === 'hotel' && (
        <Notice tone="green">
          You book directly with the hotel: call to ask for a room. Nothing is booked or paid here.
        </Notice>
      )}
      {canSave(place) && (
        <div className="flex">
          <ReportButton kind="place" targetId={place.id} />
        </div>
      )}
    </DetailLayout>
  );
}

const canSave = (place) => !place.isMine && isLive(place);

export function PlacePage() {
  const { id } = useParams();
  const place = useReviewed(KINDS.place, id);
  const { state } = useLocation();
  usePageTitle(place.data?.name ?? 'Place');
  if (place.data?.type === 'service') return <ProviderProfile key={id} provider={place.data} />;
  if (place.isPending && state?.isProvider) return <ProviderSkeleton />;
  return (
    <Page>
      <LeafyTop />
      <PageTop
        title={place.isPending ? '' : (place.data?.name ?? 'Place')}
        actions={
          place.data && (
            <ItemActions
              kind={canSave(place.data) ? 'place' : undefined}
              item={place.data}
              path={`/places/${id}`}
            />
          )
        }
      />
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
