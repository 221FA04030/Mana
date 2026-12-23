import { Badge } from '../../components/Badge.jsx';
import { CardFact, RowCard } from '../../components/RowCard.jsx';
import { EVENT_CATEGORIES } from '../../config/events.js';
import { formatEventSpan, formatPrice, joinParts } from '../../lib/format.js';
import { DateBlock } from '../home/components/cards.jsx';

/** An event in the list: its day on its photo, what it costs to get in, when, where and what kind it is. */
export function EventListCard({ item, savedIds }) {
  const isOn = new Date(item.startsAt) <= new Date() && new Date(item.endsAt) > new Date();
  const kind = EVENT_CATEGORIES[item.category];
  return (
    <RowCard
      to={`/events/${item.id}`}
      kind="event"
      item={item}
      savedIds={savedIds}
      icon="celebration"
      corner={<DateBlock iso={item.startsAt} />}
      price={item.price === 0 ? 'Free' : item.price && formatPrice(item.price)}
      per="entry"
      foot={
        (isOn || kind) && (
          <>
            {isOn && <Badge tone="solid">On now</Badge>}
            {kind && <Badge tone="green">{kind}</Badge>}
          </>
        )
      }
    >
      <p className="text-small text-ink-muted">{formatEventSpan(item.startsAt, item.endsAt)}</p>
      <CardFact icon="location_on">{joinParts(item.venue, item.locality)}</CardFact>
    </RowCard>
  );
}
