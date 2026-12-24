import { Button } from '../../components/Button.jsx';
import { FeatureHead } from '../../components/FeatureHead.jsx';
import { Filters, ListHead } from '../../components/Filters.jsx';
import { Page } from '../../components/Page.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { PostButton } from '../../components/PostButton.jsx';
import { GridCardSkeleton } from '../../components/GridCard.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { COMPACT_GRID } from '../../components/surfaces.js';
import { useFilters } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { PromotionTabs } from '../promotions/PromotionTabs.jsx';
import { PromotionCard } from './PromotionCard.jsx';
import { t } from '../../i18n/t.js';

function PromotionList({ placement, photo, about, name, title = name, heading, noun, icon, to, add }) {
  usePageTitle(title);
  const [words, setWords] = useFilters(['q']);
  const list = usePages(['promotions'], '/promotions', { ...placement, ...words });
  return (
    <Page>
      <FeatureHead photo={photo} title={name} about={about} />
      <Filters
        noun={noun}
        values={words}
        onApply={setWords}
        isWordsOnly
        isRound
        action={<PostButton to={to}>{add}</PostButton>}
      />
      <PromotionTabs />
      <ListHead title={words.q ? t('offers.matchingNoun', { noun }) : heading} />
      <PagedList
        pages={list}
        className={COMPACT_GRID}
        Skeleton={GridCardSkeleton}
        errorTitle={t('offers.theNounDidntLoad', { noun })}
        empty={
          <StateCard
            icon={icon}
            title={words.q ? t('offers.noNounMatch', { noun }) : t('offers.noNounRightNow', { noun })}
            action={
              <Button to={to} variant="quiet">
                {add}
              </Button>
            }
          />
        }
      >
        {(item) => <PromotionCard item={item} />}
      </PagedList>
    </Page>
  );
}

export const OffersPage = () => (
  <PromotionList
    photo="bose-road"
    about={t('common.dealsAndDiscountsFromShops')}
    name={t('common.offers')}
    heading={t('offers.onNow')}
    title={t('offers.offersInTenali')}
    noun={t('offers.offers')}
    icon="sell"
    to="/offers/new"
    add={t('offers.addOffer')}
  />
);

export const AdsPage = () => (
  <PromotionList
    placement={{ placement: 'banner' }}
    photo="market"
    about={t('common.whatLocalBusinessesArePromoting')}
    heading={t('offers.beingPromotedNow')}
    name={t('common.advertisements')}
    noun={t('offers.advertisements')}
    icon="campaign"
    to="/ads/new"
    add={t('offers.addAd')}
  />
);
