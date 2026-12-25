import { Badge } from '../../components/Badge.jsx';
import { GridCard } from '../../components/GridCard.jsx';
import { EVENT_CATEGORIES } from '../../config/events.js';
import { formatEventSpan, formatPrice, joinParts } from '../../lib/format.js';
import { DateBlock } from '../home/components/cards.jsx';
import { t } from '../../i18n/t.js';
import { localityName } from '../../config/localities.js';

/** An event in the list: its day on its photo, what it costs to get in, when, where and what kind it is. */
export function EventListCard({ item, savedIds, isWide = true }) {
  const isOn = new Date(item.startsAt) <= new Date() && new Date(item.endsAt) > new Date();
  return (
    <GridCard
      isWide={isWide}
      to={`/events/${item.id}`}
      kind="event"
      item={item}
      savedIds={savedIds}
      icon="celebration"
      corner={<DateBlock iso={item.startsAt} />}
      sign={isOn && <Badge tone="solid">{t('common.onNow')}</Badge>}
      price={item.price === 0 ? t('common.free') : item.price && formatPrice(item.price)}
      per={t('events.entry')}
      badge={EVENT_CATEGORIES[item.category]}
      about={formatEventSpan(item.startsAt, item.endsAt)}
      place={joinParts(item.venue, localityName(item.locality))}
    />
  );
}
