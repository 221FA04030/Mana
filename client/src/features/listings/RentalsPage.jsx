import { useQuery } from '@tanstack/react-query';
import { Navigate, useSearchParams } from 'react-router-dom';
import { TextLink } from '../../components/Button.jsx';
import { Chips, toChips } from '../../components/Chips.jsx';
import { Filters, ListHead, PRICE_SORTS } from '../../components/Filters.jsx';
import { GridCardSkeleton } from '../../components/GridCard.jsx';
import { Page } from '../../components/Page.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { SampleNotice } from '../../components/SampleNotice.jsx';
import { TypeChoice } from '../../components/TypeChoice.jsx';
import { COMPACT_GRID } from '../../components/surfaces.js';
import { DURATIONS, isRental, RENTAL_FILTERS, RENTAL_TYPES, rentalsPath } from '../../config/rentals.js';
import { moduleOf } from '../../lib/access.js';
import { apiGet } from '../../lib/api.js';
import { withFilter } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { useSwitchedOff } from '../auth/useModules.js';
import { RentalCard } from './RentalCard.jsx';
import { Availability, NoVehicles, PostButtons, RentalHero } from './RentalParts.jsx';
import { useSavedIds } from './useSavedIds.js';

const COMMON = [
  'q',
  'locality',
  'duration',
  'minPrice',
  'maxPrice',
  'sort',
  ...RENTAL_FILTERS.map(({ name }) => name),
];
const pick = (values, names) =>
  Object.fromEntries(Object.entries(values).filter(([name]) => names.includes(name)));

/** What still makes sense in the other category. Words and amounts are each category's own. */
const SHARED = ['locality', 'duration', 'available', 'sort'];

/** The kinds of vehicle in the chips: those of the category, or of both, cars first. */
function kindsOf(types) {
  const chips = ['car', 'bike']
    .filter((type) => types.includes(type))
    .map((type) => RENTAL_TYPES[type].chips);
  const options = Object.assign({}, ...chips.map((one) => one.options));
  if (chips.length > 1) options.electric = 'Electric bike'; // the kind is a bike's; electric cars go by their fuel
  return { options, icons: Object.assign({}, ...chips.map((one) => one.icons)) };
}
const ELECTRIC = { value: 'electric', label: 'Electric', icon: 'bolt' };

/** Bikes and cars for rent, one category at a time or both. The category and filters are in the address. */
export function RentalsPage() {
  const [params, setParams] = useSearchParams();
  const off = useSwitchedOff();
  const types = Object.keys(RENTAL_TYPES).filter((key) => !off.includes(moduleOf('listing', key)));
  const asked = params.get('type');
  const typeKey = isRental(asked) ? asked : null;
  const type = RENTAL_TYPES[typeKey];
  const kinds = kindsOf(typeKey ? [typeKey] : types);
  const filters = [
    { name: 'kind', label: 'Vehicle category', options: kinds.options },
    ...(type?.filters ?? []),
    ...RENTAL_FILTERS,
    { name: 'duration', label: 'Rental duration', options: DURATIONS },
  ];
  const names = [...COMMON, ...filters.map(({ name }) => name)];
  const values = pick(Object.fromEntries([...params].filter(([, value]) => value)), names);
  if (values.available !== 'any') delete values.available; // old links say "true", which is what shows anyway
  const { available, ...asking } = values;
  usePageTitle(type?.title ?? 'Bike & Car Rentals');

  const counts = useQuery({
    queryKey: ['listings', 'rental-counts'],
    queryFn: async ({ signal }) => (await apiGet('/listings/rentals/counts', { signal })).data,
  });
  const rentals = usePages(['listings'], '/listings', {
    ...(typeKey ? { type: typeKey } : { group: 'rental' }),
    ...asking,
    ...(!available && { available: 'true' }),
  });
  const savedIds = useSavedIds();
  const total = rentals.data?.pages[0].meta.total ?? (rentals.hasNextPage ? undefined : rentals.items.length);
  const heading = available ? 'All Vehicles' : 'Available Vehicles';

  const apply = (next) => setParams({ ...(typeKey && { type: typeKey }), ...next });
  const choose = (name) => (value) => apply(withFilter(values, name, value));
  /** Changing category keeps the filters both have, and the kind where it belongs to the new one. */
  const linkTo = (next) => {
    const isOther = typeKey && next && next !== typeKey;
    const isKept = values.kind && values.kind in kindsOf(next ? [next] : types).options;
    return rentalsPath(next, pick(values, [...(isOther ? SHARED : COMMON), ...(isKept ? ['kind'] : [])]));
  };
  // A car is electric by its fuel, a bike by its type: the chip looks the same for both.
  const isCar = typeKey === 'car';
  const isElectricCar = isCar && !values.kind && values.fuel === 'electric';
  const pickKind = (kind) => {
    if (isCar && kind === 'electric') return apply({ ...withFilter(values, 'kind', ''), fuel: 'electric' });
    return apply(withFilter(isElectricCar ? withFilter(values, 'fuel', '') : values, 'kind', kind));
  };
  /** The API looks for words in what owners wrote, so the name of a category ("scooters") chooses it instead. */
  const applyFilters = (next) => {
    const word = next.q !== values.q && next.q?.toLowerCase().replace(/s$/, '');
    const rest = withFilter(next, 'q', '');
    if (word === typeKey) return apply(rest);
    if (!typeKey && types.includes(word)) return setParams({ type: word, ...rest });
    if (word === 'electric' && isCar) return apply({ ...rest, fuel: word });
    if (Object.hasOwn(kinds.options, word) && (typeKey || word !== 'electric'))
      return apply({ ...rest, kind: word });
    return apply(next);
  };
  const refresh = () => {
    rentals.refetch();
    counts.refetch();
  };

  return (
    <Page>
      <RentalHero />
      <div className="flex flex-col gap-2.5">
        <PostButtons types={types} />
        <Availability types={types} current={typeKey} counts={counts.data} linkTo={linkTo} />
        <Filters
          key={typeKey}
          noun={type?.noun ?? 'bikes and cars'}
          placeholder={type?.searchHint ?? 'Search bikes, cars, SUVs…'}
          filters={filters}
          values={values}
          onApply={applyFilters}
          hidden={['duration', 'kind', ...(isElectricCar ? ['fuel'] : [])]}
          hasPrices
          isSheet
          isRound
        />
        <Chips
          label="Vehicle types"
          look="compact"
          options={[...toChips(kinds.options, kinds.icons), ...(isCar ? [ELECTRIC] : [])]}
          value={isElectricCar ? 'electric' : values.kind}
          onPick={pickKind}
        />
        <Chips
          label="Rent by"
          look="compact"
          options={Object.entries(DURATIONS).map(([value, label]) => ({ value, label }))}
          value={values.duration}
          onPick={choose('duration')}
        />
        <SampleNotice />
      </div>
      <ListHead
        title={!rentals.data || total === undefined ? heading : `${heading} (${total})`}
        sorts={PRICE_SORTS}
        values={values}
        onApply={apply}
        isRound
      />
      <PagedList
        pages={rentals}
        className={COMPACT_GRID}
        errorTitle="Rentals didn't load"
        Skeleton={GridCardSkeleton}
        empty={
          <NoVehicles
            onRefresh={refresh}
            isRefreshing={rentals.isFetching}
            onClear={Object.keys(values).length > 0 ? () => apply({}) : undefined}
          />
        }
      >
        {(item) => <RentalCard item={item} rentedBy={values.duration} savedIds={savedIds} />}
      </PagedList>
      <p className="text-center text-small text-ink-muted">
        Have a vehicle to rent out?{' '}
        <TextLink to={typeKey ? `/listings/new?type=${typeKey}` : '/rentals/new'}>Add Rental</TextLink>
      </p>
    </Page>
  );
}

/** Add Rental: a bike or a car first, then its form. */
export const NewRentalPage = () => (
  <SignedIn title="Add Rental" icon="car_rental" reason="Sign in to add your rental.">
    {() => (
      <>
        <p className="text-body text-ink-muted">What do you want to rent out?</p>
        <TypeChoice types={RENTAL_TYPES} base="/listings/new" />
      </>
    )}
  </SignedIn>
);

/** /bikes and /cars were pages of their own: old links and bookmarks still work, filters included. */
export function OldRentalPath({ type }) {
  const [params] = useSearchParams();
  return <Navigate to={rentalsPath(type, Object.fromEntries(params))} replace />;
}
