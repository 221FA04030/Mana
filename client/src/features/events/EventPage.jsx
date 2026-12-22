import { useParams } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { ContactLinks } from '../../components/ContactLinks.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { Facts } from '../../components/Facts.jsx';
import { Gallery } from '../../components/Gallery.jsx';
import { PageHeading } from '../../components/Heading.jsx';
import { Notice } from '../../components/Notice.jsx';
import { Description, DetailLayout, Page } from '../../components/Page.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { SaveButton } from '../../components/SaveButton.jsx';
import { ShareButton } from '../../components/ShareButton.jsx';
import { EVENTS } from '../../config/events.js';
import { formatEventSpan, formatPrice, joinParts } from '../../lib/format.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { isLive, KINDS } from '../review/kinds.js';
import { ReviewTools } from '../review/ReviewTools.jsx';
import { useReviewed } from '../review/useReviewed.js';

const entry = (price) => (price === 0 ? 'Free' : price && formatPrice(price));

function Event({ event }) {
  const hasEnded = new Date(event.endsAt) <= new Date();
  const rows = [
    ['When', formatEventSpan(event.startsAt, event.endsAt)],
    ['Entry', entry(event.price)],
    ['Organizer', event.organizer],
    ['Phone', event.phone],
    ['Venue', joinParts(event.venue, event.locality)],
  ];
  return (
    <DetailLayout media={<Gallery photos={event.photos} name={event.name} type={EVENTS} />}>
      <PageHeading>{event.name}</PageHeading>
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
      <Facts rows={rows} />
      <Description>{event.description}</Description>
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
      <DetailState
        query={event}
        icon="celebration"
        missing="This event is no longer here"
        back={{ to: '/events', label: 'See all events' }}
      >
        {(data) => <Event key={data.id} event={data} />}
      </DetailState>
    </Page>
  );
}
