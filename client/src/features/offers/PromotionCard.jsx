import { CardLink } from '../../components/CardLink.jsx';
import { OfferCard } from '../home/components/cards.jsx';

/** An offer or a banner in a list, opening its own page. */
export const PromotionCard = ({ item }) => (
  <CardLink to={`/offers/${item.id}`}>
    <OfferCard item={item} />
  </CardLink>
);
