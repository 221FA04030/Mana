import { Button } from '../../components/Button.jsx';
import { Chips, toChips } from '../../components/Chips.jsx';
import { FeatureHead } from '../../components/FeatureHead.jsx';
import { Filters, ListHead, PRICE_SORTS } from '../../components/Filters.jsx';
import { GridCardSkeleton } from '../../components/GridCard.jsx';
import { Page } from '../../components/Page.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { PickRail } from '../../components/PickRail.jsx';
import { PostButton } from '../../components/PostButton.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { COMPACT_GRID } from '../../components/surfaces.js';
import { useLocality } from '../../app/LocalityContext.jsx';
import { ALL_TENALI, localityName } from '../../config/localities.js';
import { FOOD_CATEGORIES, FOOD_FILTERS, FOOD_ICONS, STALL } from '../../config/streetFood.js';
import { useFilters, withFilter } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { useSavedIds } from '../listings/useSavedIds.js';
import { StallCard } from './StallCard.jsx';
import { t } from '../../i18n/t.js';

const FILTERS = ['q', 'locality', 'category', 'maxPrice', 'sort'];

/** Every approved stall: what people open most, what is near, then all of them, newest first. */
export function StreetFoodPage() {
  usePageTitle(t('options.streetFoodInTenali'));
  const [values, apply] = useFilters(FILTERS);
  const stalls = usePages(['stalls'], '/street-food', values);
  const savedIds = useSavedIds();
  const { locality } = useLocality();
  const isFiltered = Object.keys(values).some((name) => name !== 'sort');
  const isNewest = !isFiltered && !values.sort;
  return (
    <Page>
      <FeatureHead
        photo="pani-puri"
        title={t('streetfood.discoverStreetFoodInTenali')}
        about={t('options.punuguluChaatAndLocalFavourites')}
      />
      <Filters
        noun={t('options.streetFood')}
        placeholder={t('options.searchFoodStalls')}
        filters={FOOD_FILTERS}
        values={values}
        onApply={apply}
        hidden={['category']}
        isSheet
        isRound
        action={<PostButton to="/street-food/new">{t('options.addStall')}</PostButton>}
      />
      <Chips
        label={t('places.kinds')}
        look="compact"
        options={toChips(FOOD_CATEGORIES, FOOD_ICONS)}
        value={values.category}
        onPick={(value) => apply(withFilter(values, 'category', value))}
      />
      {isNewest && (
        <PickRail
          title={t('options.popularStreetFood')}
          icon="trending_up"
          queryKey={['stalls', 'popular']}
          path="/street-food/popular"
        >
          {(item) => <StallCard item={item} savedIds={savedIds} />}
        </PickRail>
      )}
      {isNewest && locality !== ALL_TENALI && (
        <PickRail
          title={t('streetfood.nearbyInPlace', { place: localityName(locality) })}
          icon="location_on"
          queryKey={['stalls']}
          path="/street-food"
          query={{ locality }}
        >
          {(item) => <StallCard item={item} savedIds={savedIds} />}
        </PickRail>
      )}
      <ListHead
        title={
          FOOD_CATEGORIES[values.category] ??
          (isNewest ? t('streetfood.recentlyAdded') : t('options.allStreetFood'))
        }
        sorts={PRICE_SORTS}
        values={values}
        onApply={apply}
        isRound
      />
      <PagedList
        pages={stalls}
        className={COMPACT_GRID}
        Skeleton={GridCardSkeleton}
        errorTitle={t('streetfood.streetFoodDidntLoad')}
        empty={
          <StateCard
            icon={STALL.icon}
            title={isFiltered ? t('common.nothingMatchesTheseFilters') : t('options.noStreetFoodHereYet')}
            action={
              isFiltered ? (
                <Button onClick={() => apply({})} variant="quiet">
                  {t('common.showEverything')}
                </Button>
              ) : (
                <Button to="/street-food/new" variant="quiet">
                  {t('options.addAFoodStall')}
                </Button>
              )
            }
          />
        }
      >
        {(item) => <StallCard item={item} savedIds={savedIds} />}
      </PagedList>
    </Page>
  );
}
