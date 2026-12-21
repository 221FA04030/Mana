import { Link, useSearchParams } from 'react-router-dom';
import { Filters } from '../../components/Filters.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { TypeTabs } from '../../components/TypeTabs.jsx';
import { PLACE_TYPES } from '../../config/placeTypes.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { PlaceCard } from './PlaceCard.jsx';

const FILTERS = ['q', 'locality'];
const FOOD_TABS = { '/street-food': 'Street Food', '/restaurants': 'Restaurants' };

/** Every approved place of one type, with its filters kept in the address. */
export function PlacesPage({ typeKey }) {
  const type = PLACE_TYPES[typeKey];
  usePageTitle(type.title);
  const [params, setParams] = useSearchParams();
  const values = Object.fromEntries([...params].filter(([name, value]) => FILTERS.includes(name) && value));
  const places = usePages(['places'], '/places', { type: typeKey, ...values });
  const addPath = `/places/new?type=${typeKey}`;
  const isFiltered = Object.keys(values).length > 0;
  const addLink = (
    <Link to={addPath} className="text-[13px] font-bold text-brand-green">
      {type.action}
    </Link>
  );
  return (
    <div className="flex flex-col gap-3 px-4">
      <PageTop title={type.title} action={{ to: addPath, label: type.action }} />
      {FOOD_TABS[type.path] && <TypeTabs label="Food" tabs={FOOD_TABS} />}
      <Filters type={type} values={values} onApply={(next) => setParams(next)} hasPrices={false} />
      <PagedList
        pages={places}
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        errorTitle="Places didn't load"
        empty={
          <StateCard
            icon={type.icon}
            title={isFiltered ? 'Nothing matches these filters' : type.empty}
            action={addLink}
          />
        }
      >
        {(item) => <PlaceCard item={item} />}
      </PagedList>
    </div>
  );
}
