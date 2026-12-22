import { Button } from '../../components/Button.jsx';
import { FeatureHead } from '../../components/FeatureHead.jsx';
import { Filters, ListHead } from '../../components/Filters.jsx';
import { Page } from '../../components/Page.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { WIDE_GRID } from '../../components/surfaces.js';
import { useFilters } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { PromotionTabs } from '../promotions/PromotionTabs.jsx';
import { PromotionCard } from './PromotionCard.jsx';

function PromotionList({ placement, photo, about, title, heading, noun, icon, to, add }) {
  usePageTitle(title);
  const [words, setWords] = useFilters(['q']);
  const list = usePages(['promotions'], '/promotions', { ...placement, ...words });
  return (
    <Page>
      <FeatureHead photo={photo} title={title} about={about} action={{ to, label: add }} />
      <PromotionTabs />
      <Filters noun={noun} values={words} onApply={setWords} isWordsOnly />
      <ListHead title={words.q ? `Matching ${noun}` : heading} />
      <PagedList
        pages={list}
        className={WIDE_GRID}
        errorTitle={`The ${noun} didn't load`}
        empty={
          <StateCard
            icon={icon}
            title={words.q ? `No ${noun} match` : `No ${noun} right now`}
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
    about="Deals and discounts from shops in town, ending soonest first."
    heading="On now"
    title="Offers in Tenali"
    noun="offers"
    icon="sell"
    to="/offers/new"
    add="Add an offer"
  />
);

export const AdsPage = () => (
  <PromotionList
    placement={{ placement: 'banner' }}
    photo="market"
    about="What local businesses are promoting right now."
    heading="Being promoted now"
    title="Advertisements"
    noun="advertisements"
    icon="campaign"
    to="/ads/new"
    add="Add an ad"
  />
);
