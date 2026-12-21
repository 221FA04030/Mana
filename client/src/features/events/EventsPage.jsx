import { Link } from 'react-router-dom';
import { Filters } from '../../components/Filters.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { EVENTS } from '../../config/events.js';
import { useFilters } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { EventCard } from '../home/components/cards.jsx';

export function EventsPage() {
  usePageTitle('Events in Tenali');
  const [values, apply] = useFilters(['q', 'locality', 'when', 'price']);
  const events = usePages(['events'], '/events', values);
  const isFiltered = Object.keys(values).length > 0;
  const add = (
    <Link to="/events/new" className="text-[13px] font-bold text-brand-green">
      Add an event
    </Link>
  );
  return (
    <div className="flex flex-col gap-3 px-4">
      <PageTop title="Events in Tenali" action={{ to: '/events/new', label: 'Add an event' }} />
      <Filters type={EVENTS} values={values} onApply={apply} hasPrices={false} />
      <PagedList
        pages={events}
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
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
    </div>
  );
}
