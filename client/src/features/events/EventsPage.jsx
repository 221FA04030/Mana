import { Button } from '../../components/Button.jsx';
import { Filters } from '../../components/Filters.jsx';
import { Page } from '../../components/Page.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { CARD_GRID } from '../../components/surfaces.js';
import { EVENTS } from '../../config/events.js';
import { useFilters } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { EventCard } from '../home/components/cards.jsx';
import { PromotionTabs } from '../promotions/PromotionTabs.jsx';

export function EventsPage() {
  usePageTitle('Events in Tenali');
  const [values, apply] = useFilters(['q', 'locality', 'when', 'price']);
  const events = usePages(['events'], '/events', values);
  const isFiltered = Object.keys(values).length > 0;
  const add = (
    <Button to="/events/new" variant="quiet">
      Add an event
    </Button>
  );
  return (
    <Page>
      <PageTop title="Events in Tenali" action={{ to: '/events/new', label: 'Add an event' }} />
      <PromotionTabs />
      <Filters type={EVENTS} values={values} onApply={apply} hasPrices={false} />
      <PagedList
        pages={events}
        className={CARD_GRID}
        errorTitle="Events didn't load"
        empty={
          <StateCard
            icon="celebration"
            title={isFiltered ? 'Nothing matches these filters' : 'No events coming up yet'}
            action={add}
          />
        }
      >
        {(item) => <EventCard item={item} />}
      </PagedList>
    </Page>
  );
}
