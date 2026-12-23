import { useQuery } from '@tanstack/react-query';
import { Button } from '../../components/Button.jsx';
import { Chips } from '../../components/Chips.jsx';
import { FeatureHead } from '../../components/FeatureHead.jsx';
import { Filters, ListHead } from '../../components/Filters.jsx';
import { Page } from '../../components/Page.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { LineTabs } from '../../components/LineTabs.jsx';
import { PostButton } from '../../components/PostButton.jsx';
import { PosterCardSkeleton } from '../../components/PosterCard.jsx';
import { RowCardSkeleton } from '../../components/RowCard.jsx';
import { PickRail } from '../../components/PickRail.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { CARD_GRID, WIDE_GRID } from '../../components/surfaces.js';
import { PLACE_TYPES } from '../../config/placeTypes.js';
import { apiGet } from '../../lib/api.js';
import { useFilters, withFilter } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { useSavedIds } from '../listings/useSavedIds.js';
import { LeafyTop } from '../providers/ProviderBackdrop.jsx';
import { PlaceCard } from './PlaceCard.jsx';
import { PlaceListCard } from './PlaceListCard.jsx';
import { ProviderCardSkeleton } from '../providers/ProviderCard.jsx';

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
const FOOD_TABS = { '/street-food': 'Street Food', '/restaurants': 'Restaurants' };
const SORTS = { '': 'Newest first', rating: 'Best rated' };
const PRICED_SORTS = { ...SORTS, price_low: 'Price: low to high', price_high: 'Price: high to low' };
const ENOUGH_RATED = 2;
/** Pictures large enough for a card's whole width lie on top; shops and people have small square ones. */
const SKELETONS = { service: ProviderCardSkeleton, business: RowCardSkeleton };
const GRIDS = { service: WIDE_GRID, business: WIDE_GRID };

/** The kinds people have really added, so a chip never leads to an empty list. */
function CategoryChips({ typeKey, look, value, onPick }) {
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
      label="Kinds"
      look={look}
      options={[{ value: '', label: 'All' }, ...names.map((name) => ({ value: name, label: name }))]}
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
  const isService = typeKey === 'service';
  return (
    <Page>
      <LeafyTop />
      <FeatureHead photo={type.photo} title={type.name} about={type.about} isFloating={isService} />
      {FOOD_TABS[type.path] && <LineTabs label="Food" tabs={FOOD_TABS} />}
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
        isStacked={!isService}
        action={<PostButton to={newPlace}>{type.add}</PostButton>}
      />
      <CategoryChips
        key={typeKey}
        typeKey={typeKey}
        look={isService ? 'compact' : 'pill'}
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
          title="New providers"
          icon="person_add"
          queryKey={['places']}
          path="/places"
          query={{ type: typeKey, newOnly: 'true', sort: 'newest' }}
        >
          {(item) => <PlaceCard item={item} />}
        </PickRail>
      )}
      <ListHead
        title={category ?? type.all ?? `All ${type.noun}`}
        sorts={type.sorts ?? (type.price ? PRICED_SORTS : SORTS)}
        values={values}
        onApply={apply}
        isRound
      />
      <PagedList
        pages={places}
        className={GRIDS[typeKey] ?? CARD_GRID}
        Skeleton={SKELETONS[typeKey] ?? PosterCardSkeleton}
        errorTitle="Places didn't load"
        empty={
          <StateCard
            icon={type.icon}
            title={isFiltered ? 'Nothing matches these filters' : type.empty}
            action={
              isFiltered ? (
                <Button onClick={() => apply({})} variant="quiet">
                  Show everything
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
