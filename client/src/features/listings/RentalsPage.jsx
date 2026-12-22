import { useQuery } from '@tanstack/react-query';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { Filters } from '../../components/Filters.jsx';
import { IconTile } from '../../components/IconTile.jsx';
import { Page } from '../../components/Page.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { TypeChoice } from '../../components/TypeChoice.jsx';
import { cardClass, chosenCardClass, COMPACT_GRID } from '../../components/surfaces.js';
import { isRental, RENTAL_FILTERS, RENTAL_TYPES, rentalsPath } from '../../config/rentals.js';
import { moduleOf } from '../../lib/access.js';
import { apiGet } from '../../lib/api.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { useAuthOptions } from '../auth/useAuth.js';
import { ListingCard } from '../home/components/cards.jsx';

const COMMON = ['q', 'locality', 'minPrice', 'maxPrice', 'sort', ...RENTAL_FILTERS.map(({ name }) => name)];
const pick = (values, names) =>
  Object.fromEntries(Object.entries(values).filter(([name]) => names.includes(name)));

/** Bikes and Cars, each with how many can be rented now. Changing category keeps the filters both have. */
function Categories({ current, values }) {
  const off = useAuthOptions()?.switchedOff ?? [];
  const { data: counts } = useQuery({
    queryKey: ['listings', 'rental-counts'],
    queryFn: async ({ signal }) => (await apiGet('/listings/rentals/counts', { signal })).data,
  });
  return (
    <nav aria-label="Rental categories" className="grid grid-cols-2 gap-3">
      {Object.entries(RENTAL_TYPES)
        .filter(([key]) => !off.includes(moduleOf('listing', key)))
        .map(([key, { label, icon, tile }]) => (
          <Link
            key={key}
            to={rentalsPath(key, pick(values, COMMON))}
            aria-current={key === current ? 'page' : undefined}
            className={`group flex items-center gap-3 p-3 ${key === current ? chosenCardClass : cardClass}`}
          >
            <IconTile icon={icon} tile={tile} />
            <span className="min-w-0">
              <span className="block text-lead font-extrabold">{label}</span>
              <span className="block text-small text-ink-muted">
                {counts ? `${counts[key]} available` : '\u00a0'}
              </span>
            </span>
          </Link>
        ))}
    </nav>
  );
}

/** Bikes and cars for rent, one category at a time or both. The category and filters are in the address. */
export function RentalsPage() {
  const [params, setParams] = useSearchParams();
  const asked = params.get('type');
  const typeKey = isRental(asked) ? asked : null;
  const type = RENTAL_TYPES[typeKey];
  const filters = [...RENTAL_FILTERS, ...(type?.filters ?? [])];
  const names = [...COMMON, ...filters.map(({ name }) => name)];
  const values = pick(Object.fromEntries([...params].filter(([, value]) => value)), names);
  usePageTitle(type?.title ?? 'Rentals');
  const rentals = usePages(['listings'], '/listings', {
    ...(typeKey ? { type: typeKey } : { group: 'rental' }),
    ...values,
  });
  const isFiltered = Object.keys(values).length > 0;

  return (
    <Page>
      <div className="flex flex-col gap-1">
        <PageTop title="Rentals" action={{ to: '/rentals/new', label: 'Add Rental' }} />
        <p className="text-body text-ink-muted">Find bikes and cars available for rent in Tenali.</p>
      </div>
      <Categories current={typeKey} values={values} />
      <Filters
        type={{ filters }}
        values={values}
        onApply={(next) => setParams({ ...(typeKey && { type: typeKey }), ...next })}
      />
      <PagedList
        pages={rentals}
        className={COMPACT_GRID}
        errorTitle="Rentals didn't load"
        empty={
          <StateCard
            icon={type?.icon ?? 'car_rental'}
            title={
              isFiltered ? 'Nothing matches these filters' : (type?.empty ?? 'Nothing for rent here yet')
            }
            action={
              <Button to="/rentals/new" variant="quiet">
                Add Rental
              </Button>
            }
          />
        }
      >
        {(item) => <ListingCard item={item} rentedBy={values.duration} />}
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
