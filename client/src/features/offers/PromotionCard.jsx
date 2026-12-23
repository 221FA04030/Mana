import { Badge } from '../../components/Badge.jsx';
import { CardFact, RowCard } from '../../components/RowCard.jsx';
import { formatShortDay } from '../../lib/format.js';
import { OfferPrice } from '../home/components/cards.jsx';

/** An offer or a banner in a list, opening its own page. */
export function PromotionCard({ item }) {
  const isAd = item.placement === 'banner';
  return (
    <RowCard
      to={`/offers/${item.id}`}
      item={item}
      icon={isAd ? 'campaign' : 'percent'}
      eyebrow={
        <>
          <Badge tone="green">{isAd ? 'Ad' : 'Offer'}</Badge>
          {item.sponsored && <Badge>Sponsored</Badge>}
        </>
      }
      open={isAd ? 'View Ad' : 'View Offer'}
      aside={
        item.code && (
          <span className="rounded-control border border-dashed border-brand-green bg-tile-green px-2 py-1 font-mono text-caption font-bold break-all text-brand-green-deep">
            {item.code}
          </span>
        )
      }
    >
      {item.subtitle && <p className="line-clamp-2 text-small text-ink-muted">{item.subtitle}</p>}
      <OfferPrice item={item} />
      {item.endsAt && <CardFact icon="schedule">Until {formatShortDay(item.endsAt)}</CardFact>}
    </RowCard>
  );
}
