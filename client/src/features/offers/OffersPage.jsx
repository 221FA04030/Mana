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
import { PromotionCard } from './PromotionCard.jsx';

export function OffersPage() {
  usePageTitle('Offers in Tenali');
  const [words, setWords] = useFilters(['q']);
  const offers = usePages(['promotions'], '/promotions', words);
  const add = (
    <Button to="/offers/new" variant="quiet">
      Promote your business
    </Button>
  );
  return (
    <Page>
      <PageTop title="Offers in Tenali" action={{ to: '/offers/new', label: 'Add an offer' }} />
      <SearchedFor words={words.q} onClear={() => setWords({})} />
      <PagedList
        pages={offers}
        className={WIDE_GRID}
        errorTitle="Offers didn't load"
        empty={
          <StateCard
            icon="campaign"
            title={words.q ? 'No offers match' : 'No offers right now'}
            action={add}
          />
        }
      >
        {(item) => <PromotionCard item={item} />}
      </PagedList>
    </Page>
  );
}
