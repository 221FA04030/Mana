import { Link } from 'react-router-dom';
import { Badge } from '../../components/Badge.jsx';
import { NoPhoto } from '../../components/NoPhoto.jsx';
import { Photo } from '../../components/Photo.jsx';
import { CardFact, CardHeart } from '../../components/RowCard.jsx';
import { cardClass } from '../../components/surfaces.js';
import { EVENT_CATEGORIES } from '../../config/events.js';
import { formatEventSpan, formatPrice, joinParts } from '../../lib/format.js';
import { DateBlock } from '../home/components/cards.jsx';

/** An event in the list, under its banner: its day, what kind it is, when, where and what it costs to get in. */
export function EventListCard({ item, savedIds }) {
  const entry = item.price === 0 ? 'Free entry' : item.price && `${formatPrice(item.price)} entry`;
  const isOn = new Date(item.startsAt) <= new Date() && new Date(item.endsAt) > new Date();
  const picture = 'aspect-video w-full';
  return (
    <article className={`group relative flex h-full flex-col overflow-hidden ${cardClass}`}>
      <div className="relative">
        {item.imageUrl ? (
          <Photo src={item.imageUrl} alt="" icon="celebration" tile="amber" className={picture} />
        ) : (
          <NoPhoto icon="celebration" className={picture} />
        )}
        <span className="absolute top-2.5 left-2.5 flex">
          <DateBlock iso={item.startsAt} />
        </span>
        <span className="absolute top-2.5 right-2.5 z-1 flex">
          <CardHeart kind="event" item={item} savedIds={savedIds} />
        </span>
        {isOn && (
          <span className="absolute bottom-2.5 left-2.5 flex">
            <Badge tone="solid">On now</Badge>
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        {EVENT_CATEGORIES[item.category] && (
          <p className="text-caption font-bold text-brand-green">{EVENT_CATEGORIES[item.category]}</p>
        )}
        <h3 className="line-clamp-2 text-lead leading-tight font-bold break-words text-ink">
          <Link
            to={`/events/${item.id}`}
            className="after:absolute after:inset-0 after:rounded-card after:content-['']"
          >
            {item.name}
          </Link>
        </h3>
        <CardFact icon="schedule">{formatEventSpan(item.startsAt, item.endsAt)}</CardFact>
        <CardFact icon="location_on">{joinParts(item.venue, item.locality)}</CardFact>
        {entry && (
          <span className="mt-auto flex pt-1">
            <Badge tone="green">{entry}</Badge>
          </span>
        )}
      </div>
    </article>
  );
}
