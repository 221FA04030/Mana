import { Link } from 'react-router-dom';
import { BusinessCard, FoodCard, ServiceRow, StayCard } from '../home/components/cards.jsx';

const CARDS = { 'street-food': FoodCard, restaurant: FoodCard, hotel: StayCard, business: BusinessCard };

/** Any place, opening its page. A service has its own Call link, so there only the name is the link. */
export function PlaceCard({ item }) {
  if (item.type === 'service') {
    return (
      <div className="h-full rounded-2xl border border-border bg-surface shadow-xs">
        <ServiceRow item={item} />
      </div>
    );
  }
  const Card = CARDS[item.type];
  return (
    <Link to={`/places/${item.id}`} className="block h-full rounded-2xl">
      <Card item={item} />
    </Link>
  );
}
