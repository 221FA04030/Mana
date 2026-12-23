import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { Chips, toChips } from '../../components/Chips.jsx';
import { Filters, ListHead, PRICE_SORTS } from '../../components/Filters.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Page } from '../../components/Page.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { SitePhoto } from '../../components/SitePhoto.jsx';
import { TypeChoice } from '../../components/TypeChoice.jsx';
import { cardClass, CARD_GRID } from '../../components/surfaces.js';
import { DURATIONS, isRental, RENTAL_FILTERS, RENTAL_TYPES, rentalsPath } from '../../config/rentals.js';
import { moduleOf } from '../../lib/access.js';
import { apiGet } from '../../lib/api.js';
import { withFilter } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { useSwitchedOff } from '../auth/useModules.js';
import { RentalCard } from './RentalCard.jsx';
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
/** What still makes sense in the other category. Words and amounts are each category's own. */
const SHARED = ['locality', 'duration', 'available', 'sort'];
const pick = (values, names) =>
  Object.fromEntries(Object.entries(values).filter(([name]) => names.includes(name)));

const LAST = 'mana.rentals';
/** The category for an address that names none: the one last looked at, unless it is switched off. */
function usualType(types) {
  let last = null;
  try {
    last = localStorage.getItem(LAST);
  } catch {
    // Storage can be blocked; Bikes come first then.
  }
  return types.includes(last) ? last : (types[0] ?? 'bike');
}

/** Bikes | Cars, each with how many can be rented now. */
const Categories = ({ types, current, values, counts }) => (
  <nav
    aria-label="Rental categories"
    className="grid auto-cols-fr grid-flow-col gap-1 rounded-full border border-border bg-tile-green p-1 shadow-card"
  >
    {types.map((key) => {
      const { label, icon } = RENTAL_TYPES[key];
      const isOn = key === current;
      return (
        <Link
          key={key}
          to={rentalsPath(key, pick(values, SHARED))}
          aria-current={isOn ? 'page' : undefined}
          className={`flex min-h-12 items-center justify-center gap-2 rounded-full px-3 transition-colors ${isOn ? 'bg-brand-green text-surface' : 'text-brand-green-dark hover:bg-mint-hero'}`}
        >
          <Icon name={icon} size={22} />
          <span className="leading-tight">
            <span className="block text-reading font-extrabold">{label}</span>
            <span className="block text-caption font-semibold tabular-nums">
              {counts ? `${counts[key] ?? 0} available` : '\u00a0'}
            </span>
          </span>
        </Link>
      );
    })}
  </nav>
);

const Banner = ({ type, action }) => (
  <section
    aria-label={type.title}
    className="relative isolate flex min-h-36 flex-col items-start justify-center gap-3 overflow-hidden rounded-panel bg-forest p-5 text-surface shadow-card md:min-h-44 md:p-8"
  >
    <span aria-hidden="true" className="absolute inset-y-0 right-0 -z-1 w-4/5 md:w-3/5">
      <SitePhoto
        key={type.photo}
        name={type.photo}
        alt=""
        isMain
        sizes="(min-width: 64rem) 38rem, 80vw"
        className="h-full w-full"
      />
      <span className="absolute inset-0 bg-linear-to-r from-forest via-forest/60 via-40% to-transparent to-90%" />
    </span>
    <p className="max-w-3/5 text-headline leading-tight font-extrabold text-balance">{type.banner}</p>
    <Button to={action.to} variant="bright" size="sm">
      <Icon name="add" size={16} />
      {action.label}
    </Button>
  </section>
);

/** Nothing to show: because of the filters, or because nobody rents one out yet. */
function Empty({ type, isFiltered, onClear, other, action }) {
  return (
    <div className={`flex flex-col items-center gap-3 px-6 py-8 text-center ${cardClass}`}>
      <span className="inline-flex h-24 w-24 items-center justify-center rounded-full bg-tile-green text-brand-green">
        <Icon name={type.icon} size={52} />
      </span>
      <p className="text-reading font-bold text-ink">
        {isFiltered ? 'Nothing matches these filters' : type.empty}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {isFiltered ? (
          <Button onClick={onClear}>Clear filters</Button>
        ) : (
          <Button to={action.to}>{action.label}</Button>
        )}
        {other && (
          <Button to={other.to} variant="quiet">
            See {other.label}
          </Button>
        )}
      </div>
    </div>
  );
}

const ELECTRIC = { value: 'electric', label: 'Electric', icon: 'bolt' };

/** Bikes and cars for rent, one category at a time on one page. The category and filters are in the address. */
export function RentalsPage() {
  const [params, setParams] = useSearchParams();
  const off = useSwitchedOff();
  const types = Object.keys(RENTAL_TYPES).filter((key) => !off.includes(moduleOf('listing', key)));
  const asked = params.get('type');
  const typeKey = isRental(asked) ? asked : usualType(types);
  useEffect(() => {
    if (!isRental(asked)) return;
    try {
      localStorage.setItem(LAST, asked);
    } catch {
      // Only a convenience.
    }
  }, [asked]);

  const type = RENTAL_TYPES[typeKey];
  const { chips } = type;
  const filters = [
    { name: chips.name, label: 'Vehicle category', options: chips.options },
    ...type.filters,
    ...RENTAL_FILTERS,
    { name: 'duration', label: 'Rental duration', options: DURATIONS },
  ];
  const names = [...COMMON, ...filters.map(({ name }) => name)];
  const values = pick(Object.fromEntries([...params].filter(([, value]) => value)), names);
  usePageTitle(type.title);
  const { data: counts } = useQuery({
    queryKey: ['listings', 'rental-counts'],
    queryFn: async ({ signal }) => (await apiGet('/listings/rentals/counts', { signal })).data,
  });
  const rentals = usePages(['listings'], '/listings', { type: typeKey, ...values });
  const savedIds = useSavedIds();
  const apply = (next) => setParams({ type: typeKey, ...next });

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
    if (Object.hasOwn(chips.options, word)) return apply({ ...rest, kind: word });
    if (isCar && word === 'electric') return apply({ ...rest, fuel: word });
    return apply(next);
  };
  const action = { to: `/listings/new?type=${typeKey}`, label: type.action };
  const otherKey = types.find((key) => key !== typeKey);

  return (
    <Page>
      <div className="flex flex-col">
        <PageTop title="Bike & Car Rentals" />
        <p className="text-body text-ink-muted">Rent reliable vehicles in Tenali</p>
      </div>
      <Banner type={type} action={action} />
      <Categories types={types} current={typeKey} values={values} counts={counts} />
      <Filters
        key={typeKey}
        noun={type.noun}
        placeholder={type.searchHint}
        filters={filters}
        values={values}
        onApply={applyFilters}
        hidden={['duration', chips.name, ...(isElectricCar ? ['fuel'] : [])]}
        hasPrices
        isSheet
      />
      <Chips
        label={chips.label}
        look="soft"
        options={[...toChips(chips.options, chips.icons), ...(isCar ? [ELECTRIC] : [])]}
        value={isElectricCar ? 'electric' : values.kind}
        onPick={pickKind}
      />
      <Chips
        label="Rent by"
        options={Object.entries(DURATIONS).map(([value, label]) => ({ value, label }))}
        value={values.duration}
        onPick={(value) => apply(withFilter(values, 'duration', value))}
      />
      <ListHead title="Available Vehicles" sorts={PRICE_SORTS} values={values} onApply={apply} />
      <PagedList
        pages={rentals}
        className={CARD_GRID}
        errorTitle="Rentals didn't load"
        empty={
          <Empty
            type={type}
            isFiltered={Object.keys(values).some((name) => name !== 'sort')}
            onClear={() => apply({})}
            other={otherKey && { to: rentalsPath(otherKey), label: RENTAL_TYPES[otherKey].label }}
            action={action}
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
