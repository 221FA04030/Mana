import { Button } from '../../components/Button.jsx';
import { Chips, toChips } from '../../components/Chips.jsx';
import { FeatureHead } from '../../components/FeatureHead.jsx';
import { Filters, ListHead } from '../../components/Filters.jsx';
import { Page } from '../../components/Page.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { PickRail } from '../../components/PickRail.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { CARD_GRID } from '../../components/surfaces.js';
import { EVENT_CATEGORIES, EVENTS } from '../../config/events.js';
import { useFilters, withFilter } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { EventCard } from '../home/components/cards.jsx';
import { PromotionTabs } from '../promotions/PromotionTabs.jsx';

const DAYS = Object.entries(EVENTS.when).map(([value, label]) => ({ value, label }));

export function EventsPage() {
  usePageTitle('Events in Tenali');
  const [values, apply] = useFilters(['q', 'locality', 'when', 'category', 'price']);
  const events = usePages(['events'], '/events', values);
  const isFiltered = Object.keys(values).length > 0;
  const action = { to: '/events/new', label: 'Add an event' };
  const pick = (name) => (value) => apply(withFilter(values, name, value));
  return (
    <Page>
      <FeatureHead
        photo="kuchipudi"
        title="Events in Tenali"
        about="Festivals, music, camps and get-togethers, soonest first."
        action={action}
      />
      <PromotionTabs />
      <Filters
        noun="events"
        filters={EVENTS.filters}
        values={values}
        onApply={apply}
        hidden={['when', 'category']}
      />
      <Chips label="When" options={DAYS} value={values.when} onPick={pick('when')} />
      <Chips
        label="Kinds of event"
        look="tile"
        options={toChips(EVENT_CATEGORIES, EVENTS.icons)}
        value={values.category}
        onPick={pick('category')}
      />
      {!isFiltered && (
        <PickRail
          title="Happening today"
          icon="today"
          queryKey={['events']}
          path="/events"
          query={{ when: 'today' }}
        >
          {(item) => <EventCard item={item} />}
        </PickRail>
      )}
      <ListHead title={EVENT_CATEGORIES[values.category] ?? 'Upcoming events'} />
      <PagedList
        pages={events}
        className={CARD_GRID}
        errorTitle="Events didn't load"
        empty={
          <StateCard
            icon="celebration"
            title={isFiltered ? 'Nothing matches these filters' : 'No events coming up yet'}
            action={
              isFiltered ? (
                <Button onClick={() => apply({})} variant="quiet">
                  Show everything
                </Button>
              ) : (
                <Button to={action.to} variant="quiet">
                  {action.label}
                </Button>
              )
            }
          />
        }
      >
        {(item) => <EventCard item={item} />}
      </PagedList>
    </Page>
  );
}
