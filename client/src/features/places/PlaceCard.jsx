import { CardLink } from '../../components/CardLink.jsx';
import { cardClass } from '../../components/surfaces.js';
import { BusinessCard, FoodCard, ServiceRow, StayCard } from '../home/components/cards.jsx';

const CARDS = { 'street-food': FoodCard, restaurant: FoodCard, hotel: StayCard, business: BusinessCard };

/** Any place, opening its page. A service can be called and liked from its card, so there only the name is the link. */
export function PlaceCard({ item }) {
  if (item.type === 'service') {
    return (
      <div className={`h-full ${cardClass}`}>
        <ServiceRow item={item} />
      </div>
    );
  }
  const Card = CARDS[item.type];
  return (
    <CardLink to={`/places/${item.id}`}>
      <Card item={item} />
    </CardLink>
  );
}
