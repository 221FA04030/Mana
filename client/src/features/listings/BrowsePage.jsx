import { Link, NavLink, useSearchParams } from 'react-router-dom';
import { PagedList } from '../../components/PagedList.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { LISTING_TYPES } from '../../config/listingTypes.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { ListingCard } from '../home/components/cards.jsx';
import { Filters } from './Filters.jsx';

const FILTERS = ['q', 'locality', 'condition', 'kind', 'minPrice', 'maxPrice', 'sort'];
const RIDES = { bike: 'Bikes', car: 'Cars' };
const tab = ({ isActive }) =>
  `rounded-full px-4 py-2 text-[13px] font-bold ${isActive ? 'bg-tile-green text-brand-green-dark' : 'bg-tile-gray text-ink'}`;

function RideTabs() {
  return (
    <nav aria-label="Rides" className="flex gap-2">
      {Object.entries(RIDES).map(([key, label]) => (
        <NavLink key={key} to={LISTING_TYPES[key].path} className={tab}>
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

/** Everything of one type, with its filters kept in the address. */
export function BrowsePage({ typeKey }) {
  const type = LISTING_TYPES[typeKey];
  usePageTitle(type.title);
  const [params, setParams] = useSearchParams();
  const values = Object.fromEntries([...params].filter(([name, value]) => FILTERS.includes(name) && value));
  const listings = usePages(['listings'], '/listings', { type: typeKey, ...values });
  const addPath = `/listings/new?type=${typeKey}`;
  const columns = typeKey === 'house' ? 'md:grid-cols-2' : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4';
  const addLink = (
    <Link to={addPath} className="text-[13px] font-bold text-brand-green">
      {type.action}
    </Link>
  );

  return (
    <div className="flex flex-col gap-3 px-4">
      <PageTop title={type.title} action={{ to: addPath, label: type.action }} />
      {RIDES[typeKey] && <RideTabs />}
      <Filters type={type} values={values} onApply={(next) => setParams(next)} />
      <PagedList
        pages={listings}
        className={`grid gap-3 ${columns}`}
        errorTitle="Listings didn't load"
        empty={
          <StateCard
            icon={type.icon}
            title={Object.keys(values).length ? 'Nothing matches these filters' : type.empty}
            action={addLink}
          />
        }
      >
        {(item) => <ListingCard item={item} />}
      </PagedList>
    </div>
  );
}
