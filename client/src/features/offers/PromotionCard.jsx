import { Badge } from '../../components/Badge.jsx';
import { GridCard } from '../../components/GridCard.jsx';
import { formatPrice, formatShortDay } from '../../lib/format.js';
import { t } from '../../i18n/t.js';

const priceOf = (amount) => (amount === 0 ? t('common.free') : formatPrice(amount));

/** An offer or a banner in a list, opening its own page. Without an amount, what is taken off stands in the price's place. */
export function PromotionCard({ item }) {
  const { originalPrice, offerPrice, discountPercent } = item;
  const isAd = item.placement === 'banner';
  const now = offerPrice ?? originalPrice;
  const off = discountPercent && t('common.discountpercentOff', { discountPercent });
  return (
    <GridCard
      to={`/offers/${item.id}`}
      item={item}
      icon={isAd ? 'campaign' : 'percent'}
      corner={item.sponsored && <Badge>{t('common.sponsored')}</Badge>}
      price={now == null ? off : priceOf(now)}
      per={
        offerPrice != null &&
        originalPrice != null && (
          <s>
            <span className="sr-only">{t('common.was')} </span>
            {formatPrice(originalPrice)}
          </s>
        )
      }
      badge={isAd ? t('common.ad') : t('common.offer')}
      about={item.subtitle}
      facts={[
        { icon: 'percent', text: now != null && off },
        { icon: 'confirmation_number', text: item.code },
      ]}
      time={item.endsAt && t('common.untilEndsat', { endsAt: formatShortDay(item.endsAt) })}
    />
  );
}
