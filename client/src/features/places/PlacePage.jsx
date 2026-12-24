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
import { counted, fromServer, t } from '../../i18n/t.js';
import { localityName } from '../../config/localities.js';

const countOf = (n, one, many) => n > 0 && counted(n, one, many);

/** Somewhere to eat, stay or shop on its own page, laid out like a home for rent. */
function Place({ place }) {
  const { name, category, address, locality, rating } = place;
  const type = PLACE_TYPES[place.type];
  const prices = [place.priceFrom, place.priceTo].filter(Boolean).map(formatPrice);
  const menu = (place.menu ?? '').split('\n').filter((dish) => dish.trim());
  const amenities = (place.amenities ?? []).filter((key) => AMENITIES[key]).map((key) => AMENITIES[key]);
  const facts = [
    { icon: 'schedule', label: t('common.open'), value: place.hours },
    { icon: 'call', label: t('common.phone'), value: place.phone && formatPhone(place.phone) },
  ];
  return (
    <DetailLayout media={<Gallery photos={place.photos} name={name} type={type} hasDots />}>
      <ReviewTools item={place} kind={KINDS.place} />
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
        <div className="flex min-w-0 flex-col gap-1">
          <SectionHeading>
            {category && locality
              ? t('listings.whatInPlace', { what: fromServer(category), place: localityName(locality) })
              : fromServer(category) || localityName(locality)}
          </SectionHeading>
          {prices.length > 0 && (
            <LeadPrice per={type.price}>
              {place.priceTo
                ? prices.length > 1
                  ? t('common.fromTo', { from: prices[0], to: prices[1] })
                  : prices[0]
                : t('places.fromPrices', { prices: prices[0] })}
            </LeadPrice>
          )}
        </div>
        {rating && (
          <p className="flex items-center gap-1 rounded-full bg-tile-green px-4 py-2 text-small">
            <Rating value={rating} />
            <span className="text-brand-green-dark">({counted(place.ratingCount, 'rating', 'ratings')})</span>
          </p>
        )}
      </div>
      <Highlights
        facts={[
          { icon: type.icon, label: t('common.kind'), value: fromServer(category) },
          { icon: 'star', label: t('places.knownFor'), value: place.knownFor },
          { icon: 'menu_book', label: t('navigation.menu'), value: countOf(menu.length, 'dish', 'dishes') },
          {
            icon: 'verified',
            label: t('places.amenities'),
            value: countOf(amenities.length, 'amenity', 'amenities'),
          },
        ]}
      />
      <MapCard name={name} where={[address, locality]} />
      {place.description && (
        <Part title={t('common.about')}>
          <Description>{place.description}</Description>
        </Part>
      )}
      {facts.some(({ value }) => value) && (
        <Part title={t('common.details')}>
          <FactGrid facts={facts} />
        </Part>
      )}
      {amenities.length > 0 && (
        <Part title={t('places.amenities')}>
          <IconGrid items={amenities} />
        </Part>
      )}
      {menu.length > 0 && (
        <Part title={t('navigation.menu')}>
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
      {place.type === 'hotel' && <Notice tone="green">{t('places.youBookDirectlyWithThe')}</Notice>}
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
  usePageTitle(place.data?.name ?? t('common.place2'));
  if (place.data?.type === 'service') return <ProviderProfile key={id} provider={place.data} />;
  if (place.isPending && state?.isProvider) return <ProviderSkeleton />;
  return (
    <Page>
      <LeafyTop />
      <PageTop
        title={place.isPending ? '' : (place.data?.name ?? t('common.place2'))}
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
        missing={t('places.thisPlaceIsNoLonger')}
        back={{ to: '/explore', label: t('common.exploreTenali') }}
      >
        {(data) => (
          <>
            <Place key={data.id} place={data} />
            <PickRail
              title={t('common.moreNoun', { noun: PLACE_TYPES[data.type].noun })}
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
