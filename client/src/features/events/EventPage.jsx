import { useParams } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { ContactLinks } from '../../components/ContactLinks.jsx';
import { FactGrid, Highlights, ItemActions, MapCard } from '../../components/DetailCards.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { Gallery } from '../../components/Gallery.jsx';
import { Notice } from '../../components/Notice.jsx';
import { Description, DetailLayout, Page, Part } from '../../components/Page.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { PickRail } from '../../components/PickRail.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { EVENT_CATEGORIES, EVENTS } from '../../config/events.js';
import { formatEventSpan, formatPhone, formatPrice } from '../../lib/format.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { DateBlock, EventCard } from '../home/components/cards.jsx';
import { LeafyTop } from '../providers/ProviderBackdrop.jsx';
import { isLive, KINDS } from '../review/kinds.js';
import { ReviewTools } from '../review/ReviewTools.jsx';
import { useReviewed } from '../review/useReviewed.js';

const entry = (price) => (price === 0 ? 'Free' : price && formatPrice(price));

const canSave = (event) => !event.isMine && isLive(event);

function Event({ event }) {
  const hasEnded = new Date(event.endsAt) <= new Date();
  const facts = [
    { icon: 'confirmation_number', label: 'Entry', value: entry(event.price) },
    { icon: 'group', label: 'Organizer', value: event.organizer },
    { icon: 'call', label: 'Phone', value: event.phone && formatPhone(event.phone) },
  ];
  return (
    <DetailLayout media={<Gallery photos={event.photos} name={event.name} type={EVENTS} hasDots />}>
      {hasEnded && <Notice>This event has ended.</Notice>}
      <ReviewTools
        item={event}
        kind={KINDS.event}
        warning={hasEnded && 'It has ended, so it is no longer listed.'}
      />
      <div className="flex items-center gap-3">
        <DateBlock iso={event.startsAt} />
        <p className="min-w-0 text-title leading-snug font-extrabold">
          {formatEventSpan(event.startsAt, event.endsAt)}
        </p>
      </div>
      <Highlights
        facts={[
          {
            icon: EVENTS.icons[event.category] ?? EVENTS.icon,
            label: 'Kind',
            value: EVENT_CATEGORIES[event.category],
          },
          ...facts.slice(0, 2),
        ]}
      />
      <MapCard where={[event.venue, event.locality]} />
      {event.description && (
        <Part title="About this event">
          <Description>{event.description}</Description>
        </Part>
      )}
      {facts.some(({ value }) => value) && (
        <Part title="Details">
          <FactGrid facts={facts} />
        </Part>
      )}
      {event.registrationUrl && !hasEnded && (
        <div>
          <Button
            href={event.registrationUrl}
            target="_blank"
            rel="noreferrer nofollow"
            size="lg"
            className="w-full"
          >
            Register
          </Button>
          <p className="mt-1 text-center text-small text-ink-muted">
            Opens {new URL(event.registrationUrl).hostname}
          </p>
        </div>
      )}
      <ContactLinks
        phone={!hasEnded && event.phone}
        where={[event.venue, event.locality]}
        isMain={!event.registrationUrl}
      />
      {canSave(event) && (
        <div className="flex">
          <ReportButton kind="event" targetId={event.id} />
        </div>
      )}
    </DetailLayout>
  );
}

export function EventPage() {
  const { id } = useParams();
  const event = useReviewed(KINDS.event, id);
  usePageTitle(event.data?.name ?? 'Event');
  return (
    <Page>
      <LeafyTop />
      <PageTop
        title={event.isPending ? '' : (event.data?.name ?? 'Event')}
        actions={
          event.data && (
            <ItemActions
              kind={canSave(event.data) ? 'event' : undefined}
              item={event.data}
              path={`/events/${id}`}
            />
          )
        }
      />
      <DetailState
        query={event}
        icon="celebration"
        missing="This event is no longer here"
        back={{ to: '/events', label: 'See all events' }}
      >
        {(data) => (
          <>
            <Event key={data.id} event={data} />
            <PickRail
              title="More events"
              icon="celebration"
              queryKey={['events']}
              path="/events"
              query={{}}
              keep={(item) => item.id !== data.id}
            >
              {(item) => <EventCard item={item} />}
            </PickRail>
          </>
        )}
      </DetailState>
    </Page>
  );
}
