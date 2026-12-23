import { Button } from '../../components/Button.jsx';
import { Chips, toChips } from '../../components/Chips.jsx';
import { FeatureHead } from '../../components/FeatureHead.jsx';
import { Filters, ListHead, PRICE_SORTS } from '../../components/Filters.jsx';
import { Page } from '../../components/Page.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { CARD_GRID } from '../../components/surfaces.js';
import { LISTING_TYPES } from '../../config/listingTypes.js';
import { useFilters, withFilter } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { ListingCard } from '../home/components/cards.jsx';

const FILTERS = ['q', 'locality', 'kind', 'minBedrooms', 'furnishing', 'minPrice', 'maxPrice', 'sort'];
const type = LISTING_TYPES.house;

/** Homes for rent, with the filters kept in the address. */
export function HousesPage() {
  const { chips } = type;
  usePageTitle(type.title);
  const [values, apply] = useFilters(FILTERS);
  const listings = usePages(['listings'], '/listings', { type: 'house', ...values });
  const action = { to: '/listings/new?type=house', label: type.action };
  const isFiltered = Object.keys(values).length > 0;

  return (
    <Page>
      <FeatureHead photo={type.photo} title={type.title} about={type.about} action={action} />
      <Filters
        noun={type.noun}
        filters={type.filters}
        values={values}
        onApply={apply}
        hidden={[chips.name]}
        hasPrices
      />
      <Chips
        label={chips.label}
        options={toChips(chips.options, chips.icons)}
        value={values[chips.name]}
        onPick={(value) => apply(withFilter(values, chips.name, value))}
      />
      <ListHead
        title={chips.options[values.kind] ?? 'Homes to rent'}
        sorts={PRICE_SORTS}
        values={values}
        onApply={apply}
      />
      <PagedList
        pages={listings}
        className={CARD_GRID}
        errorTitle="Listings didn't load"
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
                  {type.action}
                </Button>
              )
            }
          />
        }
      >
        {(item) => <ListingCard item={item} />}
      </PagedList>
    </Page>
  );
}
