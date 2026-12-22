import { useQuery } from '@tanstack/react-query';
import { Button } from '../../components/Button.jsx';
import { Chips } from '../../components/Chips.jsx';
import { FeatureHead } from '../../components/FeatureHead.jsx';
import { Filters, ListHead } from '../../components/Filters.jsx';
import { Page } from '../../components/Page.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { PickRail } from '../../components/PickRail.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { TypeTabs } from '../../components/TypeTabs.jsx';
import { CARD_GRID, COMPACT_GRID } from '../../components/surfaces.js';
import { PLACE_TYPES } from '../../config/placeTypes.js';
import { apiGet } from '../../lib/api.js';
import { useFilters, withFilter } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { PlaceCard } from './PlaceCard.jsx';

const FILTERS = ['q', 'locality', 'category', 'amenity', 'minPrice', 'maxPrice', 'sort'];
const FOOD_TABS = { '/street-food': 'Street Food', '/restaurants': 'Restaurants' };
const SORTS = { '': 'Newest first', rating: 'Best rated' };
const PRICED_SORTS = { ...SORTS, price_low: 'Price: low to high', price_high: 'Price: high to low' };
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
      label="Kinds"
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
  const action = { to: `/places/new?type=${typeKey}`, label: type.action };
  const isFiltered = Object.keys(values).length > 0;
  const { category } = values;
  const rated = places.items.filter(({ rating }) => rating);
  return (
    <Page>
      <FeatureHead photo={type.photo} title={type.title} about={type.about} action={action} />
      {FOOD_TABS[type.path] && <TypeTabs label="Food" tabs={FOOD_TABS} />}
      <Filters
        noun={type.noun}
        filters={type.filters}
        values={values}
        onApply={apply}
        hidden={['category']}
        hasPrices={Boolean(type.price)}
      />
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
      <ListHead
        title={category ?? `All ${type.noun}`}
        sorts={type.price ? PRICED_SORTS : SORTS}
        values={values}
        onApply={apply}
      />
      <PagedList
        pages={places}
        className={typeKey === 'street-food' ? COMPACT_GRID : CARD_GRID}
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
                <Button to={action.to} variant="quiet">
                  {type.action}
                </Button>
              )
            }
          />
        }
      >
        {(item) => <PlaceCard item={item} />}
      </PagedList>
    </Page>
  );
}
