import { Button } from '../../components/Button.jsx';
import { Chips, toChips } from '../../components/Chips.jsx';
import { FeatureHead } from '../../components/FeatureHead.jsx';
import { Filters, ListHead } from '../../components/Filters.jsx';
import { Page } from '../../components/Page.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { PickRail } from '../../components/PickRail.jsx';
import { WideCardSkeleton } from '../../components/GridCard.jsx';
import { PostButton } from '../../components/PostButton.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { WIDE_GRID } from '../../components/surfaces.js';
import { EVENT_CATEGORIES, EVENTS } from '../../config/events.js';
import { useFilters, withFilter } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { EventCard } from '../home/components/cards.jsx';
import { useSavedIds } from '../listings/useSavedIds.js';
import { PromotionTabs } from '../promotions/PromotionTabs.jsx';
import { EventListCard } from './EventListCard.jsx';
import { t } from '../../i18n/t.js';

const DAYS = toChips(EVENTS.when).slice(1); // without its own "All": any day is one of them

export function EventsPage() {
  usePageTitle(t('common.eventsInTenali'));
  const [values, apply] = useFilters(['q', 'locality', 'when', 'category', 'price']);
  const events = usePages(['events'], '/events', values);
  const isFiltered = Object.keys(values).length > 0;
  const savedIds = useSavedIds();
  const pick = (name) => (value) => apply(withFilter(values, name, value));
  return (
    <Page>
      <FeatureHead
        photo="kuchipudi"
        title={t('common.events')}
        about={t('events.festivalsMusicCampsAndGet')}
      />
      <Filters
        noun={t('events.events')}
        filters={EVENTS.filters}
        values={values}
        onApply={apply}
        hidden={['when', 'category']}
        isSheet
        placeholder={t('events.searchEventsVenues')}
        isRound
        action={<PostButton to="/events/new">{t('common.addEvent')}</PostButton>}
      />
      <PromotionTabs />
      <Chips
        look="compact"
        label={t('common.when')}
        options={DAYS}
        value={values.when}
        onPick={pick('when')}
      />
      <Chips
        label={t('events.kindsOfEvent')}
        look="compact"
        options={toChips(EVENT_CATEGORIES, EVENTS.icons)}
        value={values.category}
        onPick={pick('category')}
      />
      {!isFiltered && (
        <PickRail
          title={t('events.happeningToday')}
          icon="today"
          queryKey={['events']}
          path="/events"
          query={{ when: 'today' }}
        >
          {(item) => <EventCard item={item} />}
        </PickRail>
      )}
      <ListHead title={EVENT_CATEGORIES[values.category] ?? t('events.upcomingEvents')} />
      <PagedList
        pages={events}
        className={WIDE_GRID}
        Skeleton={WideCardSkeleton}
        errorTitle={t('common.eventsDidntLoad')}
        empty={
          <StateCard
            icon="celebration"
            title={isFiltered ? t('common.nothingMatchesTheseFilters') : t('events.noEventsComingUpYet')}
            action={
              isFiltered ? (
                <Button onClick={() => apply({})} variant="quiet">
                  {t('common.showEverything')}
                </Button>
              ) : (
                <Button to="/events/new" variant="quiet">
                  {t('events.addAnEvent')}
                </Button>
              )
            }
          />
        }
      >
        {(item) => <EventListCard item={item} savedIds={savedIds} />}
      </PagedList>
    </Page>
  );
}
