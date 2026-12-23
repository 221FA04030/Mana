import { Badge } from '../../components/Badge.jsx';
import { PosterCard } from '../../components/PosterCard.jsx';
import { CardFact } from '../../components/RowCard.jsx';
import { EVENT_CATEGORIES } from '../../config/events.js';
import { formatEventSpan, formatPrice, joinParts } from '../../lib/format.js';
import { DateBlock } from '../home/components/cards.jsx';

/** An event in the list, under its banner: its day, what kind it is, when, where and what it costs to get in. */
export function EventListCard({ item, savedIds }) {
  const entry = item.price === 0 ? 'Free entry' : item.price && `${formatPrice(item.price)} entry`;
  const isOn = new Date(item.startsAt) <= new Date() && new Date(item.endsAt) > new Date();
  return (
    <PosterCard
      to={`/events/${item.id}`}
      kind="event"
      item={item}
      savedIds={savedIds}
      icon="celebration"
      corner={<DateBlock iso={item.startsAt} />}
      foot={isOn && <Badge tone="solid">On now</Badge>}
      eyebrow={EVENT_CATEGORIES[item.category]}
      open="View Event"
      aside={entry && <Badge tone="green">{entry}</Badge>}
    >
      <CardFact icon="schedule">{formatEventSpan(item.startsAt, item.endsAt)}</CardFact>
      <CardFact icon="location_on">{joinParts(item.venue, item.locality)}</CardFact>
    </PosterCard>
  );
}
