import { Navigate, useSearchParams } from 'react-router-dom';
import { Filters, ListHead, PRICE_SORTS } from '../../components/Filters.jsx';
import { GridCardSkeleton } from '../../components/GridCard.jsx';
import { Page } from '../../components/Page.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { SampleNotice } from '../../components/SampleNotice.jsx';
import { TypeChoice } from '../../components/TypeChoice.jsx';
import { COMPACT_GRID } from '../../components/surfaces.js';
import { DURATIONS, isRental, RENTAL_FILTERS, RENTAL_TYPES, rentalsPath } from '../../config/rentals.js';
import { moduleOf } from '../../lib/access.js';
import { withFilter } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { useSwitchedOff } from '../auth/useModules.js';
import { RentalCard } from './RentalCard.jsx';
import { Categories, NoVehicles, PostVehicle, RentalHero } from './RentalParts.jsx';
import { useSavedIds } from './useSavedIds.js';
import { t } from '../../i18n/t.js';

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

/** The kinds of vehicle in the filters: those of the category, or of both, cars first. */
function kindsOf(types) {
  const chips = ['car', 'bike']
    .filter((type) => types.includes(type))
    .map((type) => RENTAL_TYPES[type].chips);
  const options = Object.assign({}, ...chips.map((one) => one.options));
  if (chips.length > 1) options.electric = t('listings.electricBike'); // the kind is a bike's; electric cars go by their fuel
  return options;
}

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
    { name: 'kind', label: t('listings.vehicleCategory'), options: kinds },
    ...(type?.filters ?? []),
    ...RENTAL_FILTERS,
    { name: 'duration', label: t('listings.rentalDuration'), options: DURATIONS },
  ];
  const names = [...COMMON, ...filters.map(({ name }) => name)];
  const values = pick(Object.fromEntries([...params].filter(([, value]) => value)), names);
  if (values.available !== 'any') delete values.available; // old links say "true", which is what shows anyway
  const { available, ...asking } = values;
  usePageTitle(type?.title ?? t('common.bikeAndCarRentals'));

  const rentals = usePages(['listings'], '/listings', {
    ...(typeKey ? { type: typeKey } : { group: 'rental' }),
    ...asking,
    ...(!available && { available: 'true' }),
  });
  const savedIds = useSavedIds();

  const apply = (next) => setParams({ ...(typeKey && { type: typeKey }), ...next });
  /** Changing category keeps the filters both have, and the kind where it belongs to the new one. */
  const linkTo = (next) => {
    const isOther = typeKey && next && next !== typeKey;
    const isKept = values.kind && values.kind in kindsOf(next ? [next] : types);
    return rentalsPath(next, pick(values, [...(isOther ? SHARED : COMMON), ...(isKept ? ['kind'] : [])]));
  };
  /** The API looks for words in what owners wrote, so the name of a category ("scooters") chooses it instead. */
  const applyFilters = (next) => {
    const word = next.q !== values.q && next.q?.toLowerCase().replace(/s$/, '');
    const rest = withFilter(next, 'q', '');
    if (word === typeKey) return apply(rest);
    if (!typeKey && types.includes(word)) return setParams({ type: word, ...rest });
    if (word === 'electric' && typeKey === 'car') return apply({ ...rest, fuel: word });
    if (Object.hasOwn(kinds, word) && (typeKey || word !== 'electric')) return apply({ ...rest, kind: word });
    return apply(next);
  };

  return (
    <Page>
      <RentalHero />
      <Filters
        key={typeKey}
        noun={type?.noun ?? t('listings.bikesAndCars')}
        placeholder={t('listings.searchVehiclesBrands')}
        filters={filters}
        values={values}
        onApply={applyFilters}
        hasPrices
        isSheet
        isRound
        hasSmallHint
        action={<PostVehicle to={typeKey ? `/listings/new?type=${typeKey}` : '/rentals/new'} />}
      />
      <Categories types={types} current={typeKey} linkTo={linkTo} />
      <SampleNotice />
      <ListHead
        title={t('listings.vehiclesForRent')}
        sorts={PRICE_SORTS}
        values={values}
        onApply={apply}
        isRound
      />
      <PagedList
        pages={rentals}
        className={COMPACT_GRID}
        errorTitle={t('listings.rentalsDidntLoad')}
        Skeleton={GridCardSkeleton}
        empty={
          <NoVehicles
            onRefresh={() => rentals.refetch()}
            isRefreshing={rentals.isFetching}
            onClear={Object.keys(values).length > 0 ? () => apply({}) : undefined}
          />
        }
      >
        {(item) => <RentalCard item={item} rentedBy={values.duration} savedIds={savedIds} />}
      </PagedList>
    </Page>
  );
}

/** Add Rental: a bike or a car first, then its form. */
export const NewRentalPage = () => (
  <SignedIn title={t('listings.addRental')} icon="car_rental" reason={t('listings.signInToAddYour2')}>
    {() => (
      <>
        <p className="text-body text-ink-muted">{t('listings.whatDoYouWantTo')}</p>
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
