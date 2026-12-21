import { EventCard, ListingCard, PostCard } from '../features/home/components/cards.jsx';
import { PromotionCard } from '../features/offers/PromotionCard.jsx';
import { PlaceCard } from '../features/places/PlaceCard.jsx';

const CARDS = {
  post: ({ item }) => <PostCard post={item} />,
  listing: ListingCard,
  place: PlaceCard,
  event: EventCard,
  promotion: PromotionCard,
};

/** The card for anything people publish, in lists that mix kinds. */
export function ContentCard({ kind, item }) {
  const Card = CARDS[kind];
  return <Card item={item} />;
}
