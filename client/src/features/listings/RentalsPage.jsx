import { useQuery } from '@tanstack/react-query';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { Chips, toChips } from '../../components/Chips.jsx';
import { FeatureHead } from '../../components/FeatureHead.jsx';
import { Filters, ListHead, PRICE_SORTS } from '../../components/Filters.jsx';
import { IconTile } from '../../components/IconTile.jsx';
import { Page } from '../../components/Page.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { TypeChoice } from '../../components/TypeChoice.jsx';
import { cardClass, chosenCardClass, CARD_GRID, COMPACT_GRID } from '../../components/surfaces.js';
import { DURATIONS, isRental, RENTAL_FILTERS, RENTAL_TYPES, rentalsPath } from '../../config/rentals.js';
import { moduleOf } from '../../lib/access.js';
import { apiGet } from '../../lib/api.js';
import { withFilter } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { useAuthOptions } from '../auth/useAuth.js';
import { ListingCard } from '../home/components/cards.jsx';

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
              <span className="block text-small text-ink">
                {counts ? `${counts[key]} available` : '\u00a0'}
              </span>
            </span>
          </Link>
        ))}
    </nav>
  );
}

const BOTH = {
  title: 'Rentals',
  about: 'Find bikes and cars available for rent in Tenali.',
  photo: 'motorcycle',
  noun: 'bikes and cars',
  icon: 'car_rental',
  empty: 'Nothing for rent here yet',
};

/** Bikes and cars for rent, one category at a time or both. The category and filters are in the address. */
export function RentalsPage() {
  const [params, setParams] = useSearchParams();
  const asked = params.get('type');
  const typeKey = isRental(asked) ? asked : null;
  const type = RENTAL_TYPES[typeKey] ?? BOTH;
  const { chips } = type;
  const filters = [...RENTAL_FILTERS, ...(type.filters ?? [])];
  const names = [...COMMON, ...filters.map(({ name }) => name), ...(chips ? [chips.name] : [])];
  const values = pick(Object.fromEntries([...params].filter(([, value]) => value)), names);
  usePageTitle(type.title);
  const rentals = usePages(['listings'], '/listings', {
    ...(typeKey ? { type: typeKey } : { group: 'rental' }),
    ...values,
  });
  const isFiltered = Object.keys(values).length > 0;
  const apply = (next) => setParams({ ...(typeKey && { type: typeKey }), ...next });
  const choose = (name) => (value) => apply(withFilter(values, name, value));
  const action = typeKey
    ? { to: `/listings/new?type=${typeKey}`, label: type.action }
    : { to: '/rentals/new', label: 'Add Rental' };

  return (
    <Page>
      <FeatureHead photo={type.photo} title={type.title} about={type.about} action={action} />
      <Categories current={typeKey} values={values} />
      <Filters
        noun={type.noun}
        filters={filters}
        values={values}
        onApply={apply}
        hidden={['duration', chips?.name]}
        hasPrices
      />
      {chips && (
        <Chips
          label={chips.label}
          look={chips.icons ? 'tile' : 'pill'}
          options={toChips(chips.options, chips.icons)}
          value={values[chips.name]}
          onPick={choose(chips.name)}
        />
      )}
      <Chips
        label="Rent by"
        options={Object.entries(DURATIONS).map(([value, label]) => ({ value, label }))}
        value={values.duration}
        onPick={choose('duration')}
      />
      <ListHead title="Ready to rent" sorts={PRICE_SORTS} values={values} onApply={apply} />
      <PagedList
        pages={rentals}
        className={typeKey === 'car' ? CARD_GRID : COMPACT_GRID}
        errorTitle="Rentals didn't load"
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
                  {action.label}
                </Button>
              )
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
