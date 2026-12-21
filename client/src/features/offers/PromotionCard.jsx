import { Link } from 'react-router-dom';
import { OfferCard } from '../home/components/cards.jsx';

/** An offer or a banner in a list, opening its own page. */
export const PromotionCard = ({ item }) => (
  <Link to={`/offers/${item.id}`} className="block h-full rounded-2xl">
    <OfferCard item={item} />
  </Link>
);
