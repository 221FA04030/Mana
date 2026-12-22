import { useParams } from 'react-router-dom';
import { BackButton } from '../../components/BackButton.jsx';
import { Button } from '../../components/Button.jsx';
import { ContactLinks } from '../../components/ContactLinks.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { Facts } from '../../components/Facts.jsx';
import { Gallery } from '../../components/Gallery.jsx';
import { PageHeading } from '../../components/Heading.jsx';
import { Notice } from '../../components/Notice.jsx';
import { Description, DetailLayout, Page, Part } from '../../components/Page.jsx';
import { PickRail } from '../../components/PickRail.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { SaveButton } from '../../components/SaveButton.jsx';
import { ShareButton } from '../../components/ShareButton.jsx';
import { SpecTiles } from '../../components/SpecTiles.jsx';
import { EVENT_CATEGORIES, EVENTS } from '../../config/events.js';
import { formatEventSpan, formatPrice, joinParts } from '../../lib/format.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { DateBlock, EventCard } from '../home/components/cards.jsx';
import { isLive, KINDS } from '../review/kinds.js';
import { ReviewTools } from '../review/ReviewTools.jsx';
import { useReviewed } from '../review/useReviewed.js';

const entry = (price) => (price === 0 ? 'Free' : price && formatPrice(price));

function Event({ event }) {
  const hasEnded = new Date(event.endsAt) <= new Date();
  const rows = [
    ['Organizer', event.organizer],
    ['Phone', event.phone],
    ['Venue', joinParts(event.venue, event.locality)],
  ];
  return (
    <DetailLayout media={<Gallery photos={event.photos} name={event.name} type={EVENTS} />}>
      <div className="flex items-start gap-3">
        <DateBlock iso={event.startsAt} />
        <div className="min-w-0">
          {EVENT_CATEGORIES[event.category] && (
            <p className="text-small font-bold text-brand-green">{EVENT_CATEGORIES[event.category]}</p>
          )}
          <PageHeading>{event.name}</PageHeading>
          <p className="mt-1 text-body">{formatEventSpan(event.startsAt, event.endsAt)}</p>
        </div>
      </div>
      {hasEnded && <Notice>This event has ended.</Notice>}
      <ReviewTools
        item={event}
        kind={KINDS.event}
        warning={hasEnded && 'It has ended, so it is no longer listed.'}
      />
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
      <SpecTiles
        specs={[
          { icon: 'location_on', label: 'Venue', value: event.venue },
          { icon: 'confirmation_number', label: 'Entry', value: entry(event.price) },
        ]}
      />
      {event.description && (
        <Part title="About">
          <Description>{event.description}</Description>
        </Part>
      )}
      <Part title="Details">
        <Facts rows={rows} />
      </Part>
      <div className="flex flex-wrap items-center gap-2">
        {!event.isMine && isLive(event) && <SaveButton kind="event" item={event} />}
        <ShareButton title={event.name} path={`/events/${event.id}`} />
        {!event.isMine && isLive(event) && <ReportButton kind="event" targetId={event.id} />}
      </div>
    </DetailLayout>
  );
}

export function EventPage() {
  const { id } = useParams();
  const event = useReviewed(KINDS.event, id);
  usePageTitle(event.data?.name ?? 'Event');
  return (
    <Page>
      <BackButton to="/events" />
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
