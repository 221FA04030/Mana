import { useParams } from 'react-router-dom';
import { ContactLinks } from '../../components/ContactLinks.jsx';
import { FactGrid, Highlights, ItemActions, MapCard } from '../../components/DetailCards.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { Gallery } from '../../components/Gallery.jsx';
import { SectionHeading } from '../../components/Heading.jsx';
import { Description, DetailLayout, Page, Part } from '../../components/Page.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { PickRail } from '../../components/PickRail.jsx';
import { Rating } from '../../components/Rating.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { LeadPrice } from '../../components/SummaryCard.jsx';
import { panelClass } from '../../components/surfaces.js';
import { localityName } from '../../config/localities.js';
import { FOOD_CATEGORIES, FOOD_ICONS, STALL } from '../../config/streetFood.js';
import { formatPhone, formatPrice } from '../../lib/format.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { LeafyTop } from '../providers/ProviderBackdrop.jsx';
import { isLive, KINDS } from '../review/kinds.js';
import { ReviewTools } from '../review/ReviewTools.jsx';
import { useReviewed } from '../review/useReviewed.js';
import { StallCard } from './StallCard.jsx';
import { counted, t } from '../../i18n/t.js';

const canSave = (stall) => !stall.isMine && isLive(stall);

function Stall({ stall }) {
  const { name, category, address, locality, items } = stall;
  const prices = [...new Set([stall.priceFrom, stall.priceTo].filter(Boolean))].map(formatPrice);
  const facts = [
    { icon: 'schedule', label: t('common.open'), value: stall.hours },
    { icon: 'person', label: t('streetfood.vendor'), value: stall.vendorName },
    { icon: 'call', label: t('common.phone'), value: stall.phone && formatPhone(stall.phone) },
  ];
  return (
    <DetailLayout media={<Gallery photos={stall.photos} name={name} type={STALL} hasDots />}>
      <ReviewTools item={stall} kind={KINDS.stall} />
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
        <div className="flex min-w-0 flex-col gap-1">
          <SectionHeading>
            {t('listings.whatInPlace', { what: FOOD_CATEGORIES[category], place: localityName(locality) })}
          </SectionHeading>
          {prices.length > 0 && (
            <LeadPrice>
              {prices.length > 1
                ? t('common.fromTo', { from: prices[0], to: prices[1] })
                : stall.priceTo
                  ? prices[0]
                  : t('places.fromPrices', { prices: prices[0] })}
            </LeadPrice>
          )}
        </div>
        {stall.rating && (
          <p className="flex items-center gap-1 rounded-full bg-tile-green px-4 py-2 text-small">
            <Rating value={stall.rating} />
            <span className="text-brand-green-dark">({counted(stall.ratingCount, 'rating', 'ratings')})</span>
          </p>
        )}
      </div>
      <Highlights
        facts={[
          { icon: FOOD_ICONS[category], label: t('common.kind'), value: FOOD_CATEGORIES[category] },
          { icon: 'star', label: t('streetfood.firstOnTheMenu'), value: items[0]?.name },
          {
            icon: 'menu_book',
            label: t('navigation.menu'),
            value: items.length > 0 && counted(items.length, 'dish', 'dishes'),
          },
        ]}
      />
      <MapCard name={name} where={[address, locality]} />
      <ContactLinks
        phone={stall.phone}
        where={[name, address, locality]}
        call={t('streetfood.callVendor')}
        directions={t('streetfood.getDirections')}
      />
      {stall.description && (
        <Part title={t('common.about')}>
          <Description>{stall.description}</Description>
        </Part>
      )}
      {items.length > 0 && (
        <Part title={t('navigation.menu')}>
          <ul className={`divide-y divide-border px-4 py-1 text-body ${panelClass}`}>
            {items.map((item, i) => (
              <li key={i} className="flex items-baseline justify-between gap-3 py-2.5">
                <span className="min-w-0 break-words">{item.name}</span>
                {item.price && (
                  <span className="font-bold text-brand-green tabular-nums">{formatPrice(item.price)}</span>
                )}
              </li>
            ))}
          </ul>
        </Part>
      )}
      {facts.some(({ value }) => value) && (
        <Part title={t('common.details')}>
          <FactGrid facts={facts} />
        </Part>
      )}
      {canSave(stall) && (
        <div className="flex">
          <ReportButton kind="stall" targetId={stall.id} />
        </div>
      )}
    </DetailLayout>
  );
}

export function StallPage() {
  const { id } = useParams();
  const stall = useReviewed(KINDS.stall, id);
  usePageTitle(stall.data?.name ?? t('common.streetFood'));
  return (
    <Page>
      <LeafyTop />
      <PageTop
        title={stall.isPending ? '' : (stall.data?.name ?? t('common.streetFood'))}
        actions={
          stall.data && (
            <ItemActions
              kind={canSave(stall.data) ? 'stall' : undefined}
              item={stall.data}
              path={`/street-food/${id}`}
            />
          )
        }
      />
      <DetailState
        query={stall}
        icon={STALL.icon}
        missing={t('streetfood.thisStallIsNoLonger')}
        back={{ to: '/street-food', label: t('streetfood.seeAllStreetFood') }}
      >
        {(data) => (
          <>
            <Stall key={data.id} stall={data} />
            <PickRail
              title={t('common.moreNoun', { noun: t('options.streetFood') })}
              icon="grid_view"
              queryKey={['stalls']}
              path="/street-food"
              query={{}}
              keep={(item) => item.id !== data.id}
            >
              {(item) => <StallCard item={item} />}
            </PickRail>
          </>
        )}
      </DetailState>
    </Page>
  );
}
