import { Badge } from '../../components/Badge.jsx';
import { GridCard } from '../../components/GridCard.jsx';
import { formatPrice, formatShortDay } from '../../lib/format.js';

const priceOf = (amount) => (amount === 0 ? 'Free' : formatPrice(amount));

/** An offer or a banner in a list, opening its own page. Without an amount, what is taken off stands in the price's place. */
export function PromotionCard({ item }) {
  const { originalPrice, offerPrice, discountPercent } = item;
  const isAd = item.placement === 'banner';
  const now = offerPrice ?? originalPrice;
  const off = discountPercent && `${discountPercent}% off`;
  return (
    <GridCard
      to={`/offers/${item.id}`}
      item={item}
      icon={isAd ? 'campaign' : 'percent'}
      corner={item.sponsored && <Badge>Sponsored</Badge>}
      price={now == null ? off : priceOf(now)}
      per={
        offerPrice != null &&
        originalPrice != null && (
          <s>
            <span className="sr-only">Was </span>
            {formatPrice(originalPrice)}
          </s>
        )
      }
      badge={isAd ? 'Ad' : 'Offer'}
      about={item.subtitle}
      facts={[
        { icon: 'percent', text: now != null && off },
        { icon: 'confirmation_number', text: item.code },
      ]}
      time={item.endsAt && `Until ${formatShortDay(item.endsAt)}`}
    />
  );
}
