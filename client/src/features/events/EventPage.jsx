import { useParams } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { ContactLinks } from '../../components/ContactLinks.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { FeatureHead } from '../../components/FeatureHead.jsx';
import { Gallery } from '../../components/Gallery.jsx';
import { Notice } from '../../components/Notice.jsx';
import { Description, DetailLayout, Page } from '../../components/Page.jsx';
import { PickRail } from '../../components/PickRail.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { SaveButton } from '../../components/SaveButton.jsx';
import { ShareButton } from '../../components/ShareButton.jsx';
import { SummaryCard } from '../../components/SummaryCard.jsx';
import { EVENT_CATEGORIES, EVENTS } from '../../config/events.js';
import { formatEventSpan, formatPrice, joinParts } from '../../lib/format.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { DateBlock, EventCard } from '../home/components/cards.jsx';
import { StepCard } from '../listings/StepParts.jsx';
import { isLive, KINDS } from '../review/kinds.js';
import { ReviewTools } from '../review/ReviewTools.jsx';
import { useReviewed } from '../review/useReviewed.js';

const entry = (price) => (price === 0 ? 'Free' : price && formatPrice(price));

function Event({ event }) {
  const hasEnded = new Date(event.endsAt) <= new Date();
  return (
    <DetailLayout media={<Gallery photos={event.photos} name={event.name} type={EVENTS} />}>
      {hasEnded && <Notice>This event has ended.</Notice>}
      <ReviewTools
        item={event}
        kind={KINDS.event}
        warning={hasEnded && 'It has ended, so it is no longer listed.'}
      />
      <SummaryCard
        lead={
          <div className="flex items-center gap-3">
            <DateBlock iso={event.startsAt} />
            <p className="min-w-0 text-reading leading-snug font-bold">
              {formatEventSpan(event.startsAt, event.endsAt)}
            </p>
          </div>
        }
        facts={[
          { icon: 'location_on', label: 'Venue', value: joinParts(event.venue, event.locality) },
          { icon: 'confirmation_number', label: 'Entry', value: entry(event.price) },
          { icon: 'group', label: 'Organizer', value: event.organizer },
          { icon: 'call', label: 'Phone', value: event.phone },
        ]}
      >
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
      </SummaryCard>
      {event.description && (
        <StepCard icon="description" title="About">
          <Description>{event.description}</Description>
        </StepCard>
      )}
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
      <FeatureHead
        title={event.isPending ? '' : (event.data?.name ?? 'Event')}
        about={EVENT_CATEGORIES[event.data?.category]}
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
