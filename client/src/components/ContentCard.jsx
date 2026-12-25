import { EventListCard } from '../features/events/EventListCard.jsx';
import { PostCard } from '../features/home/components/cards.jsx';
import { JobCard } from '../features/jobs/JobCard.jsx';
import { HomeCard } from '../features/listings/HomeCard.jsx';
import { ItemCard } from '../features/listings/ItemCard.jsx';
import { RentalCard } from '../features/listings/RentalCard.jsx';
import { PromotionCard } from '../features/offers/PromotionCard.jsx';
import { PlaceListCard } from '../features/places/PlaceListCard.jsx';
import { StallCard } from '../features/streetfood/StallCard.jsx';

const LISTINGS = { product: ItemCard, bike: RentalCard, car: RentalCard, house: HomeCard };

/** Anything for sale or rent, in lists that mix them. */
export function ListingCard(props) {
  const Card = LISTINGS[props.item.type];
  return <Card {...props} />;
}

const CARDS = {
  post: ({ item }) => <PostCard post={item} />,
  listing: ListingCard,
  place: PlaceListCard,
  event: EventListCard,
  job: JobCard,
  stall: StallCard,
  promotion: PromotionCard,
};

/** Events, jobs and people to call have a wide card: one to a row on phones. */
export const isWideCard = (kind, item) => ['event', 'job'].includes(kind) || item.type === 'service';

/** The card for anything people publish, in lists that mix kinds. */
export function ContentCard({ kind, item, savedIds }) {
  const Card = CARDS[kind];
  return <Card item={item} savedIds={savedIds} />;
}
