import { useState } from 'react';
import { useLocality } from '../../app/LocalityContext.jsx';
import { BackButton } from '../../components/BackButton.jsx';
import { Button } from '../../components/Button.jsx';
import { Chips, toChips } from '../../components/Chips.jsx';
import { Filters, ListHead, PRICE_SORTS } from '../../components/Filters.jsx';
import { GridCardSkeleton } from '../../components/GridCard.jsx';
import { PageHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Page } from '../../components/Page.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { COMPACT_GRID } from '../../components/surfaces.js';
import { LISTING_TYPES, PRODUCT_CATEGORIES } from '../../config/listingTypes.js';
import { ALL_TENALI, LOCALITIES, localityName } from '../../config/localities.js';
import { useFilters, withFilter } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { useMe } from '../auth/useAuth.js';
import { BagArt } from './ItemArt.jsx';
import { ItemCard } from './ItemCard.jsx';
import { useSavedIds } from './useSavedIds.js';
import { t, words } from '../../i18n/t.js';

const type = LISTING_TYPES.product;
const NEW_ITEM = '/listings/new?type=product';
const FILTERS = ['view', 'q', 'locality', 'category', 'condition', 'minPrice', 'maxPrice', 'sort'];
const VIEWS = words({ '': 'listings.allListings', nearby: 'listings.nearby', latest: 'common.latest' });

const ALL_CHIPS = toChips(PRODUCT_CATEGORIES);
/** The categories most people look for; "More" shows the rest. */
const FIRST = ['mobiles', 'electronics', 'vehicles', 'furniture', 'appliances'];
const FIRST_CHIPS = [
  ...ALL_CHIPS.filter(({ value }) => !value || FIRST.includes(value)),
  {
    value: 'more',
    get label() {
      return t('common.more');
    },
  },
];

function Views({ current, onPick }) {
  return (
    <div role="group" aria-label={t('common.listings')} className="grid grid-cols-3 border-b border-border">
      {Object.entries(VIEWS).map(([view, label]) => {
        const isOn = view === current;
        return (
          <button
            key={view}
            type="button"
            aria-pressed={isOn}
            onClick={() => onPick(view)}
            className={`-mb-px h-control border-b-2 text-body font-bold transition-colors ${isOn ? 'border-brand-green text-brand-green' : 'border-transparent text-ink hover:text-brand-green'}`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

/** Buy & Sell: search, categories and what is for sale, with everything chosen kept in the address. */
export function MarketPage() {
  usePageTitle(type.title);
  const [values, apply] = useFilters(FILTERS);
  const [hasMore, setMore] = useState(false);
  const { locality, choose } = useLocality();
  const { user } = useMe();
  const savedIds = useSavedIds();
  const { view = '', ...chosen } = values;

  // Nearby is the place chosen for the site, or the one in the person's profile.
  const place = locality === ALL_TENALI ? user?.locality : locality;
  const query = { type: 'product', ...chosen };
  if (view === 'nearby') query.locality = place;
  if (view === 'latest') delete query.sort; // the API's own order is the newest first
  const needsPlace = view === 'nearby' && !place;
  const listings = usePages(['listings'], '/listings', query, { enabled: !needsPlace });

  const isFiltered = Object.keys(chosen).some((name) => name !== 'sort');
  const showsAll = hasMore || (chosen.category && !FIRST.includes(chosen.category));
  const pickCategory = (key) => (key === 'more' ? setMore(true) : apply(withFilter(values, 'category', key)));
  const what = PRODUCT_CATEGORIES[chosen.category] ?? VIEWS[view];

  return (
    <Page>
      <header className="flex items-center gap-1">
        <BackButton />
        <div className="min-w-0 flex-1">
          <PageHeading>{t('common.buyAndSell')}</PageHeading>
          <p className="text-body text-ink-muted">{t('listings.buyAndSellAnythingIn')}</p>
        </div>
        <BagArt />
      </header>
      <Filters
        noun={type.noun}
        placeholder={t('listings.searchItemsBrandsCategories')}
        filters={type.filters}
        values={values}
        onApply={apply}
        hidden={['view', 'category']}
        hasPrices
        isSheet
        isRound
        action={
          <Button to={NEW_ITEM} size="lg" className="shrink-0 whitespace-nowrap shadow-card">
            <Icon name="add" size={20} />
            {t('listings.postItem2')}
          </Button>
        }
      />
      <Chips
        label={type.chips.label}
        look="compact"
        options={showsAll ? ALL_CHIPS : FIRST_CHIPS}
        value={chosen.category}
        onPick={pickCategory}
      />
      <Views current={view} onPick={(next) => apply(withFilter(values, 'view', next))} />
      {needsPlace ? (
        <div className="flex flex-col gap-3">
          <p className="text-body font-bold">{t('listings.chooseYourLocalityToSee')}</p>
          <Chips
            label={t('listings.localities')}
            options={LOCALITIES.filter((name) => name !== ALL_TENALI).map((name) => ({
              value: name,
              label: localityName(name),
            }))}
            onPick={choose}
          />
        </div>
      ) : (
        <>
          <ListHead
            title={
              view === 'nearby'
                ? t('listings.whatInPlace', {
                    what: what === VIEWS.nearby ? t('common.listings') : what,
                    place: localityName(place),
                  })
                : what
            }
            sorts={view === 'latest' ? undefined : PRICE_SORTS}
            values={values}
            onApply={apply}
            isRound
          />
          <PagedList
            pages={listings}
            className={COMPACT_GRID}
            errorTitle={t('common.listingsDidntLoad')}
            Skeleton={GridCardSkeleton}
            empty={
              <StateCard
                icon={type.icon}
                title={isFiltered ? t('common.nothingMatchesTheseFilters') : type.empty}
                action={
                  isFiltered ? (
                    <Button onClick={() => apply(view ? { view } : {})} variant="quiet">
                      {t('common.showEverything')}
                    </Button>
                  ) : (
                    <Button to={NEW_ITEM} variant="quiet">
                      {type.action}
                    </Button>
                  )
                }
              />
            }
          >
            {(item) => <ItemCard item={item} savedIds={savedIds} />}
          </PagedList>
        </>
      )}
    </Page>
  );
}
