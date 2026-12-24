import { useQuery } from '@tanstack/react-query';
import { Button } from '../../components/Button.jsx';
import { Chips } from '../../components/Chips.jsx';
import { FeatureHead } from '../../components/FeatureHead.jsx';
import { Filters, ListHead } from '../../components/Filters.jsx';
import { Page } from '../../components/Page.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { LineTabs } from '../../components/LineTabs.jsx';
import { PostButton } from '../../components/PostButton.jsx';
import { GridCardSkeleton } from '../../components/GridCard.jsx';
import { PickRail } from '../../components/PickRail.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { COMPACT_GRID, WIDE_GRID } from '../../components/surfaces.js';
import { PLACE_TYPES } from '../../config/placeTypes.js';
import { apiGet } from '../../lib/api.js';
import { useFilters, withFilter } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { useSavedIds } from '../listings/useSavedIds.js';
import { PlaceCard } from './PlaceCard.jsx';
import { PlaceListCard } from './PlaceListCard.jsx';
import { ProviderCardSkeleton } from '../providers/ProviderCard.jsx';
import { fromServer, t, withWords, words } from '../../i18n/t.js';

const FILTERS = [
  'q',
  'locality',
  'category',
  'amenity',
  'minPrice',
  'maxPrice',
  'minRating',
  'newOnly',
  'sort',
];
const FOOD_TABS = words({ '/street-food': 'common.streetFood', '/restaurants': 'common.restaurants' });
const SORTS = words({ '': 'common.newestFirst', rating: 'places.bestRated' });
const PRICED_SORTS = withWords(
  SORTS,
  words({ price_low: 'common.priceLowToHigh', price_high: 'common.priceHighToLow' }),
);
const ENOUGH_RATED = 2;
/** The kinds people have really added, so a chip never leads to an empty list. */
function CategoryChips({ typeKey, value, onPick }) {
  const { data = [] } = useQuery({
    queryKey: ['places', 'categories', typeKey],
    queryFn: async ({ signal }) =>
      (await apiGet('/places/categories', { query: { type: typeKey }, signal })).data,
    retry: false,
  });
  if (data.length < 2 && !value) return null;
  const names = data.map(({ name }) => name);
  if (value && !names.includes(value)) names.push(value);
  return (
    <Chips
      label={t('places.kinds')}
      look="compact"
      options={[
        { value: '', label: t('common.all') },
        ...names.map((name) => ({ value: name, label: fromServer(name) })),
      ]}
      value={value}
      onPick={onPick}
    />
  );
}

/** Every approved place of one type, with its filters kept in the address. */
export function PlacesPage({ typeKey }) {
  const type = PLACE_TYPES[typeKey];
  usePageTitle(type.title);
  const [values, apply] = useFilters(FILTERS);
  const places = usePages(['places'], '/places', { type: typeKey, ...values });
  const savedIds = useSavedIds();
  const newPlace = `/places/new?type=${typeKey}`;
  const isFiltered = Object.keys(values).length > 0;
  const { category } = values;
  const rated = places.items.filter(({ rating }) => rating);
  return (
    <Page>
      <FeatureHead photo={type.photo} title={type.name} about={type.about} />
      <Filters
        noun={type.noun}
        placeholder={type.placeholder}
        filters={type.filters}
        values={values}
        onApply={apply}
        hidden={['category']}
        hasPrices={Boolean(type.price)}
        isSheet
        isRound
        action={<PostButton to={newPlace}>{type.add}</PostButton>}
      />
      {FOOD_TABS[type.path] && <LineTabs label={t('places.food')} tabs={FOOD_TABS} />}
      <CategoryChips
        key={typeKey}
        typeKey={typeKey}
        value={category}
        onPick={(value) => apply(withFilter(values, 'category', value))}
      />
      {!isFiltered && typeKey !== 'service' && rated.length >= ENOUGH_RATED && (
        <PickRail
          title={type.popular}
          icon="star_fill"
          queryKey={['places']}
          path="/places"
          query={{ type: typeKey, sort: 'rating' }}
          keep={({ rating }) => rating}
        >
          {(item) => <PlaceCard item={item} />}
        </PickRail>
      )}
      {!isFiltered && typeKey === 'service' && rated.length > 0 && (
        <PickRail
          title={t('common.newProviders')}
          icon="person_add"
          queryKey={['places']}
          path="/places"
          query={{ type: typeKey, newOnly: 'true', sort: 'newest' }}
        >
          {(item) => <PlaceCard item={item} />}
        </PickRail>
      )}
      <ListHead
        title={fromServer(category) ?? type.all ?? t('places.allNoun', { noun: type.noun })}
        sorts={type.sorts ?? (type.price ? PRICED_SORTS : SORTS)}
        values={values}
        onApply={apply}
        isRound
      />
      <PagedList
        pages={places}
        className={typeKey === 'service' ? WIDE_GRID : COMPACT_GRID}
        Skeleton={typeKey === 'service' ? ProviderCardSkeleton : GridCardSkeleton}
        errorTitle={t('places.placesDidntLoad')}
        empty={
          <StateCard
            icon={type.icon}
            title={isFiltered ? t('common.nothingMatchesTheseFilters') : type.empty}
            action={
              isFiltered ? (
                <Button onClick={() => apply({})} variant="quiet">
                  {t('common.showEverything')}
                </Button>
              ) : (
                <Button to={newPlace} variant="quiet">
                  {type.action}
                </Button>
              )
            }
          />
        }
      >
        {(item) => <PlaceListCard item={item} savedIds={savedIds} />}
      </PagedList>
    </Page>
  );
}
