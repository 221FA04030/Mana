import { cardClass } from '../../components/surfaces.js';
import { ServiceRow } from '../home/components/cards.jsx';
import { PlaceListCard } from './PlaceListCard.jsx';

/** A place in a sideways row: its list's card, or for a service a smaller one, which can be called and liked too. */
export function PlaceCard({ item, savedIds }) {
  if (item.type === 'service') {
    return (
      <div className={`h-full ${cardClass}`}>
        <ServiceRow item={item} />
      </div>
    );
  }
  return <PlaceListCard item={item} savedIds={savedIds} />;
}
