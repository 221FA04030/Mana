import { Link } from 'react-router-dom';
import { Photo } from '../../../components/Photo.jsx';
import { SitePhoto } from '../../../components/SitePhoto.jsx';
import { dateParts, formatPrice, joinParts } from '../../../lib/format.js';
import { Empty, Loading, Section } from './Section.jsx';

const entry = (price) => (price === 0 ? 'Free' : price && formatPrice(price));

function EventRow({ event }) {
  const { day, month, weekday, time } = dateParts(event.startsAt);
  return (
    <Link to={`/events/${event.id}`} className="group flex items-center gap-4 border-t border-border py-3.5">
      <time dateTime={event.startsAt} className="w-14 shrink-0 text-center">
        <span className="block font-display text-[30px] leading-none font-bold text-brand-green">{day}</span>
        <span className="text-[13px] font-semibold">{month}</span>
      </time>
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] leading-snug font-bold group-hover:underline">{event.name}</span>
        <span className="block text-[14px] text-ink-muted">
          {joinParts(`${weekday}, ${time}`, event.venue, entry(event.price))}
        </span>
      </span>
      {event.imageUrl && (
        <Photo src={event.imageUrl} icon="celebration" tile="amber" className="h-18 w-24 rounded-lg" />
      )}
    </Link>
  );
}

export const Events = ({ events }) => (
  <Section id="sec-events" title="What's happening" more={{ to: '/events', label: 'All events' }}>
    <div className="grid gap-6 md:grid-cols-[5fr_7fr] md:gap-10">
      <figure>
        <SitePhoto
          name="kuchipudi"
          sizes="(min-width: 75rem) 460px, (min-width: 48rem) 40vw, 100vw"
          className="aspect-16/9 h-auto w-full rounded-xl md:aspect-4/3"
        />
        <figcaption className="mt-2 text-[12px] text-ink-muted">
          Pictured: Kuchipudi, the classical dance of Andhra
        </figcaption>
      </figure>
      <div>
        {!events && <Loading className="h-72" />}
        {events?.length === 0 && (
          <Empty to="/events/new" action="Add an event">
            Nothing is coming up yet.
          </Empty>
        )}
        <ul>
          {events?.map((event) => (
            <li key={event.id}>
              <EventRow event={event} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  </Section>
);
