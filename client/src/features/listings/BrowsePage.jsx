import { Link, useSearchParams } from 'react-router-dom';
import { Filters } from '../../components/Filters.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { TypeTabs } from '../../components/TypeTabs.jsx';
import { LISTING_TYPES } from '../../config/listingTypes.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { ListingCard } from '../home/components/cards.jsx';

const FILTERS = ['q', 'locality', 'condition', 'kind', 'minPrice', 'maxPrice', 'sort'];
const RIDE_TABS = { '/bikes': 'Bikes', '/cars': 'Cars' };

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
      {RIDE_TABS[type.path] && <TypeTabs label="Rides" tabs={RIDE_TABS} />}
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
