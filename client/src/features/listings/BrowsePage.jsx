import { Button } from '../../components/Button.jsx';
import { Filters } from '../../components/Filters.jsx';
import { Page } from '../../components/Page.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { TypeTabs } from '../../components/TypeTabs.jsx';
import { COMPACT_GRID, WIDE_GRID } from '../../components/surfaces.js';
import { LISTING_TYPES } from '../../config/listingTypes.js';
import { useFilters } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { ListingCard } from '../home/components/cards.jsx';

const FILTERS = ['q', 'locality', 'condition', 'kind', 'minPrice', 'maxPrice', 'sort'];
const RIDE_TABS = { '/bikes': 'Bikes', '/cars': 'Cars' };

/** Everything of one type, with its filters kept in the address. */
export function BrowsePage({ typeKey }) {
  const type = LISTING_TYPES[typeKey];
  usePageTitle(type.title);
  const [values, apply] = useFilters(FILTERS);
  const listings = usePages(['listings'], '/listings', { type: typeKey, ...values });
  const addPath = `/listings/new?type=${typeKey}`;
  const columns = typeKey === 'house' ? WIDE_GRID : COMPACT_GRID;
  const addLink = (
    <Button to={addPath} variant="quiet">
      {type.action}
    </Button>
  );

  return (
    <Page>
      <PageTop title={type.title} action={{ to: addPath, label: type.action }} />
      {RIDE_TABS[type.path] && <TypeTabs label="Rides" tabs={RIDE_TABS} />}
      <Filters type={type} values={values} onApply={apply} />
      <PagedList
        pages={listings}
        className={columns}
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
    </Page>
  );
}
