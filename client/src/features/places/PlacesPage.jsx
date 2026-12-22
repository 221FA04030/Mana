import { Button } from '../../components/Button.jsx';
import { Filters } from '../../components/Filters.jsx';
import { Page } from '../../components/Page.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { TypeTabs } from '../../components/TypeTabs.jsx';
import { CARD_GRID } from '../../components/surfaces.js';
import { PLACE_TYPES } from '../../config/placeTypes.js';
import { useFilters } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { PlaceCard } from './PlaceCard.jsx';

const FILTERS = ['q', 'locality'];
const FOOD_TABS = { '/street-food': 'Street Food', '/restaurants': 'Restaurants' };

/** Every approved place of one type, with its filters kept in the address. */
export function PlacesPage({ typeKey }) {
  const type = PLACE_TYPES[typeKey];
  usePageTitle(type.title);
  const [values, apply] = useFilters(FILTERS);
  const places = usePages(['places'], '/places', { type: typeKey, ...values });
  const addPath = `/places/new?type=${typeKey}`;
  const isFiltered = Object.keys(values).length > 0;
  const addLink = (
    <Button to={addPath} variant="quiet">
      {type.action}
    </Button>
  );
  return (
    <Page>
      <PageTop title={type.title} action={{ to: addPath, label: type.action }} />
      {FOOD_TABS[type.path] && <TypeTabs label="Food" tabs={FOOD_TABS} />}
      <Filters type={type} values={values} onApply={apply} hasPrices={false} />
      <PagedList
        pages={places}
        className={CARD_GRID}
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
    </Page>
  );
}
