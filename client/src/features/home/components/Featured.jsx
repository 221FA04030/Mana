import { CardLink } from '../../../components/CardLink.jsx';
import { Badge } from '../../../components/Badge.jsx';
import { MODULES, moduleOf } from '../../../config/modules.js';
import { formatEventTime, formatPrice, joinParts } from '../../../lib/format.js';
import { targetPath } from '../../offers/targets.js';
import { useHero } from '../useHero.js';
import { PhotoCard } from './cards.jsx';
import { Rail, Section } from './Section.jsx';

/** How many of each kind. All of them are in their own sections too; advertisements are not, so all of those show. */
const OF_EACH = 3;

const fromAd = (ad) => {
  const { icon, tile } = moduleOf(ad.module) ?? MODULES[0];
  const to = targetPath(ad) ?? `/offers/${ad.id}`;
  return { to, icon, tile, kind: ad.tag, name: ad.title, detail: ad.subtitle, imageUrl: ad.imageUrl };
};
const fromBusiness = ({ id, name, category, address, imageUrl }) => ({
  to: `/places/${id}`,
  icon: 'storefront',
  tile: 'green',
  kind: 'Business',
  name,
  detail: joinParts(category, address),
  imageUrl,
});
const fromRide = ({ id, type, name, pricePerDay, note, imageUrl }) => ({
  to: `/listings/${id}`,
  icon: type === 'car' ? 'directions_car' : 'two_wheeler',
  tile: 'green',
  kind: 'Rental',
  name,
  detail: joinParts(`${formatPrice(pricePerDay)}/day`, note),
  imageUrl,
});
const fromEvent = ({ id, name, startsAt, venue, imageUrl }) => ({
  to: `/events/${id}`,
  icon: 'celebration',
  tile: 'amber',
  kind: 'Event',
  name,
  detail: joinParts(formatEventTime(startsAt), venue),
  imageUrl,
});
const fromOffer = ({ id, title, subtitle, sponsored, imageUrl }) => ({
  to: `/offers/${id}`,
  icon: 'percent_discount',
  tile: 'red',
  kind: sponsored ? 'Sponsored offer' : 'Offer',
  name: title,
  detail: subtitle,
  imageUrl,
});

/** One of each kind in turn, so that no kind fills the row: [[a, b], [c]] gives a, c, b. */
const inTurn = (lists) =>
  Array.from({ length: Math.max(...lists.map((list) => list.length)) }, (_, i) =>
    lists.flatMap((list) => list.slice(i, i + 1)),
  ).flat();

/**
 * Advertisements the hero does not already show, businesses, rentals, events and offers, all drawn as one
 * card. Nothing shows when there are none.
 */
export function Featured({ home }) {
  const hero = useHero();
  const isLoading = !home || hero.isPending;
  const inHero = new Set(hero.data?.map(({ id }) => id));
  const pick = (list = [], toCard, most = OF_EACH) =>
    list
      .filter(({ id }) => !inHero.has(id))
      .slice(0, most)
      .map((item) => ({ id: item.id, ...toCard(item) }));
  const cards = isLoading
    ? []
    : inTurn([
        pick(home.banners, fromAd, Infinity),
        pick(home.businesses, fromBusiness),
        pick(home.rides, fromRide),
        pick(home.events, fromEvent),
        pick(home.offers, fromOffer),
      ]);
  if (!isLoading && !cards.length) return null;
  return (
    <Section
      id="sec-featured"
      title="Featured in Tenali"
      about="Local businesses, rentals, events and offers"
    >
      <Rail items={cards} isLoading={isLoading} skeleton="h-card-photo w-44">
        {({ id, to, icon, tile, kind, name, detail, imageUrl }) => (
          <li key={id} className="w-44 shrink-0">
            <CardLink to={to}>
              <PhotoCard
                item={{ name, imageUrl }}
                icon={icon}
                tile={tile}
                label={<Badge tone="green">{kind}</Badge>}
                detail={detail}
              />
            </CardLink>
          </li>
        )}
      </Rail>
    </Section>
  );
}
