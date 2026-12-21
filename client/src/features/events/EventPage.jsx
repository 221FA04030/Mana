import { useParams } from 'react-router-dom';
import { ContactLinks } from '../../components/ContactLinks.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { Facts } from '../../components/Facts.jsx';
import { Gallery } from '../../components/Gallery.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { SaveButton } from '../../components/SaveButton.jsx';
import { ShareButton } from '../../components/ShareButton.jsx';
import { pillButton } from '../../components/StateCard.jsx';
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
    ['Phone', event.phone],
    ['Venue', joinParts(event.venue, event.locality)],
  ];
  return (
    <article className="grid gap-5 md:grid-cols-2">
      <Gallery photos={event.photos} name={event.name} type={EVENTS} />
      <div className="flex min-w-0 flex-col gap-4">
        <h1 className="text-[20px] leading-tight font-extrabold break-words">{event.name}</h1>
        {hasEnded && (
          <p role="note" className="rounded-xl bg-tile-gray px-3 py-2 text-[13px] font-bold">
            This event has ended.
          </p>
        )}
        <ReviewTools
          item={event}
          kind={KINDS.event}
          warning={hasEnded && 'It has ended, so it is no longer listed.'}
        />
        {event.registrationUrl && !hasEnded && (
          <div>
            <a
              href={event.registrationUrl}
              target="_blank"
              rel="noreferrer nofollow"
              className={`${pillButton} flex h-11 items-center justify-center`}
            >
              Register
            </a>
            <p className="mt-1 text-center text-[12px] text-ink-muted">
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
        {event.description && (
          <p className="text-[14px] leading-relaxed break-words whitespace-pre-line">{event.description}</p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {!event.isMine && isLive(event) && <SaveButton kind="event" item={event} />}
          <ShareButton title={event.name} path={`/events/${event.id}`} />
          {!event.isMine && isLive(event) && <ReportButton kind="event" targetId={event.id} />}
        </div>
      </div>
    </article>
  );
}

export function EventPage() {
  const { id } = useParams();
  const event = useReviewed(KINDS.event, id);
  usePageTitle(event.data?.name ?? 'Event');
  return (
    <div className="px-4">
      <DetailState
        query={event}
        icon="celebration"
        missing="This event is no longer here"
        back={{ to: '/events', label: 'See all events' }}
      >
        {(data) => <Event key={data.id} event={data} />}
      </DetailState>
    </div>
  );
}
