import { Button } from '../../components/Button.jsx';
import { Page } from '../../components/Page.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { SearchedFor } from '../../components/SearchedFor.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { WIDE_GRID } from '../../components/surfaces.js';
import { useFilters } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { PromotionTabs } from '../promotions/PromotionTabs.jsx';
import { PromotionCard } from './PromotionCard.jsx';

function PromotionList({ placement, title, noun, icon, to, add }) {
  usePageTitle(title);
  const [words, setWords] = useFilters(['q']);
  const list = usePages(['promotions'], '/promotions', { ...placement, ...words });
  return (
    <Page>
      <PageTop title={title} action={{ to, label: add }} />
      <PromotionTabs />
      <SearchedFor words={words.q} onClear={() => setWords({})} />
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
  <PromotionList title="Offers in Tenali" noun="offers" icon="sell" to="/offers/new" add="Add an offer" />
);

export const AdsPage = () => (
  <PromotionList
    placement={{ placement: 'banner' }}
    title="Advertisements"
    noun="advertisements"
    icon="campaign"
    to="/ads/new"
    add="Add an ad"
  />
);
