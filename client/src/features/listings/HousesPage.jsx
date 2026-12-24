import house from '../../assets/homes/house.svg';
import { Button } from '../../components/Button.jsx';
import { Chips, toChips } from '../../components/Chips.jsx';
import { FeatureHead } from '../../components/FeatureHead.jsx';
import { Filters, ListHead, PRICE_SORTS } from '../../components/Filters.jsx';
import { Page } from '../../components/Page.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { PostButton } from '../../components/PostButton.jsx';
import { GridCardSkeleton } from '../../components/GridCard.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { COMPACT_GRID } from '../../components/surfaces.js';
import { LISTING_TYPES } from '../../config/listingTypes.js';
import { useFilters, withFilter } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { HomeCard } from './HomeCard.jsx';
import { useSavedIds } from './useSavedIds.js';
import { t } from '../../i18n/t.js';

const FILTERS = [
  ...['q', 'locality', 'kind', 'minBedrooms', 'furnishing', 'suits'],
  ...['minPrice', 'maxPrice', 'sort'],
];
const type = LISTING_TYPES.house;
const NEW_HOME = '/listings/new?type=house';

/** Homes for rent, with the filters kept in the address. */
export function HousesPage() {
  const { chips } = type;
  usePageTitle(type.title);
  const [values, apply] = useFilters(FILTERS);
  const listings = usePages(['listings'], '/listings', { type: 'house', ...values });
  const savedIds = useSavedIds();
  const isFiltered = Object.keys(values).length > 0;

  return (
    <Page>
      <FeatureHead picture={house} title={type.title} about={type.about} />
      <Filters
        noun={type.noun}
        placeholder={type.searchHint}
        filters={type.filters}
        values={values}
        onApply={apply}
        hidden={[chips.name]}
        hasPrices
        isSheet
        isRound
        action={<PostButton to={NEW_HOME}>{type.add}</PostButton>}
      />
      <Chips
        label={chips.label}
        look="compact"
        options={toChips(chips.options, chips.icons)}
        value={values[chips.name]}
        onPick={(value) => apply(withFilter(values, chips.name, value))}
      />
      <ListHead
        title={chips.options[values.kind] ?? t('listings.homesToRent')}
        sorts={PRICE_SORTS}
        isRound
        values={values}
        onApply={apply}
      />
      <PagedList
        pages={listings}
        className={COMPACT_GRID}
        Skeleton={GridCardSkeleton}
        errorTitle={t('common.listingsDidntLoad')}
        empty={
          <StateCard
            icon={type.icon}
            title={isFiltered ? t('common.nothingMatchesTheseFilters') : type.empty}
            action={
              isFiltered ? (
                <Button onClick={() => apply({})} variant="quiet">
                  {t('common.showEverything')}
                </Button>
              ) : (
                <Button to={NEW_HOME} variant="quiet">
                  {type.action}
                </Button>
              )
            }
          />
        }
      >
        {(item) => <HomeCard item={item} savedIds={savedIds} />}
      </PagedList>
    </Page>
  );
}
