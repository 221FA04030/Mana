import { useLocation, useParams } from 'react-router-dom';
import { ContactLinks } from '../../components/ContactLinks.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { FeatureHead } from '../../components/FeatureHead.jsx';
import { Gallery } from '../../components/Gallery.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Notice } from '../../components/Notice.jsx';
import { Description, DetailLayout, Page } from '../../components/Page.jsx';
import { PickRail } from '../../components/PickRail.jsx';
import { Rating } from '../../components/Rating.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { SaveButton } from '../../components/SaveButton.jsx';
import { ShareButton } from '../../components/ShareButton.jsx';
import { LeadPrice, SummaryCard } from '../../components/SummaryCard.jsx';
import { AMENITIES, PLACE_TYPES } from '../../config/placeTypes.js';
import { formatPrice, joinParts } from '../../lib/format.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { StepCard } from '../listings/StepParts.jsx';
import { ProviderProfile, ProviderSkeleton } from '../providers/ProviderProfile.jsx';
import { isLive, KINDS } from '../review/kinds.js';
import { ReviewTools } from '../review/ReviewTools.jsx';
import { useReviewed } from '../review/useReviewed.js';
import { PlaceCard } from './PlaceCard.jsx';

function Place({ place }) {
  const type = PLACE_TYPES[place.type];
  const prices = [place.priceFrom, place.priceTo].filter(Boolean).map(formatPrice).join(' to ');
  const menu = (place.menu ?? '').split('\n').filter((dish) => dish.trim());
  const isHotel = place.type === 'hotel';
  const facts = [
    { icon: 'star', label: 'Known for', value: place.knownFor },
    { icon: 'schedule', label: 'Open', value: place.hours },
    { icon: 'location_on', label: 'Location', value: joinParts(place.address, place.locality) },
    { icon: 'call', label: 'Phone', value: place.phone },
  ];
  return (
    <DetailLayout media={<Gallery photos={place.photos} name={place.name} type={type} />}>
      <ReviewTools item={place} kind={KINDS.place} />
      <SummaryCard
        lead={
          (prices || place.rating) && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              {prices && <LeadPrice per={type.price}>{place.priceTo ? prices : `From ${prices}`}</LeadPrice>}
              {place.rating && (
                <p className="flex items-center gap-1 text-body">
                  <Rating value={place.rating} />
                  <span className="text-ink-muted">({place.ratingCount} ratings)</span>
                </p>
              )}
            </div>
          )
        }
        facts={facts}
      >
        <ContactLinks
          phone={place.phone}
          where={place.address ? [place.name, place.address, place.locality] : []}
        />
      </SummaryCard>
      {isHotel && (
        <Notice tone="green">
          You book directly with the hotel: call to ask for a room. Nothing is booked or paid here.
        </Notice>
      )}
      {place.amenities?.some((key) => AMENITIES[key]) && (
        <StepCard icon="verified" title="What it has">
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
        </StepCard>
      )}
      {menu.length > 0 && (
        <StepCard icon="menu_book" title="Menu">
          <ul className="-my-2.5 divide-y divide-border text-body">
            {menu.map((dish, i) => (
              <li key={i} className="py-2.5 break-words">
                {dish}
              </li>
            ))}
          </ul>
        </StepCard>
      )}
      {place.description && (
        <StepCard icon="description" title="About">
          <Description>{place.description}</Description>
        </StepCard>
      )}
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
  const { state } = useLocation();
  usePageTitle(place.data?.name ?? 'Place');
  if (place.data?.type === 'service') return <ProviderProfile key={id} provider={place.data} />;
  if (place.isPending && state?.isProvider) return <ProviderSkeleton />;
  return (
    <Page>
      <FeatureHead
        title={place.isPending ? '' : (place.data?.name ?? 'Place')}
        about={place.data?.category}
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
