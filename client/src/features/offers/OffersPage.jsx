import { Link } from 'react-router-dom';
import { PagedList } from '../../components/PagedList.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { SearchedFor } from '../../components/SearchedFor.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { useFilters } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { PromotionCard } from './PromotionCard.jsx';

export function OffersPage() {
  usePageTitle('Offers in Tenali');
  const [words, setWords] = useFilters(['q']);
  const offers = usePages(['promotions'], '/promotions', words);
  const add = (
    <Link to="/offers/new" className="text-[13px] font-bold text-brand-green">
      Promote your business
    </Link>
  );
  return (
    <div className="flex flex-col gap-3 px-4">
      <PageTop title="Offers in Tenali" action={{ to: '/offers/new', label: 'Add an offer' }} />
      <SearchedFor words={words.q} onClear={() => setWords({})} />
      <PagedList
        pages={offers}
        className="grid gap-3 md:grid-cols-2"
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
    </div>
  );
}
