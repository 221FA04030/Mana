import { Badge } from '../../components/Badge.jsx';
import { GridCard } from '../../components/GridCard.jsx';
import { formatShortDay } from '../../lib/format.js';
import { OfferPrice } from '../home/components/cards.jsx';

/** An offer or a banner in a list, opening its own page. */
export function PromotionCard({ item }) {
  const isAd = item.placement === 'banner';
  return (
    <GridCard
      to={`/offers/${item.id}`}
      item={item}
      icon={isAd ? 'campaign' : 'percent'}
      corner={item.sponsored && <Badge>Sponsored</Badge>}
      badge={isAd ? 'Ad' : 'Offer'}
      about={item.subtitle}
      time={item.endsAt && `Until ${formatShortDay(item.endsAt)}`}
    >
      <OfferPrice item={item} />
      {item.code && (
        <span className="max-w-full self-start rounded-control border border-dashed border-brand-green bg-tile-green px-2 py-0.5 font-mono text-caption font-bold break-all text-brand-green-deep">
          {item.code}
        </span>
      )}
    </GridCard>
  );
}
