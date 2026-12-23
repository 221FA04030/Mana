import { Badge } from '../../components/Badge.jsx';
import { Button } from '../../components/Button.jsx';
import { GridCard } from '../../components/GridCard.jsx';
import { Icon } from '../../components/Icon.jsx';
import { ProviderLikeButton } from './ProviderLikeButton.jsx';

const messageTo = ({ name, phone }) =>
  `https://wa.me/${phone.slice(1)}?text=${encodeURIComponent(`Hi ${name}, I found you on ManaTenali. Are you available?`)}`;

/** A provider on the Local Services list: the heart is a like, and they can be messaged or called from here. */
export function ProviderCard({ item }) {
  const { id, name, trade, locality, phone, rating, ratingCount, likeCount } = item;
  return (
    <GridCard
      to={`/places/${id}`}
      state={{ isProvider: true }}
      item={item}
      icon="person_fill"
      heart={likeCount !== undefined && <ProviderLikeButton provider={item} isIconOnly />}
      corner={item.isTopRated && <Badge tone="leaf">Top Rated</Badge>}
      score={{ value: rating, count: ratingCount }}
      badge={trade}
      about={!rating && 'Be the first to review'}
      facts={[{ icon: 'verified_user', text: item.status === 'approved' && 'Verified' }]}
      place={locality}
      action={
        phone && (
          <>
            <Button
              href={messageTo(item)}
              target="_blank"
              rel="noreferrer"
              aria-label={`Message ${name} on WhatsApp`}
              variant="outline"
              size="sm"
              className="min-h-9"
            >
              <Icon name="chat" size={18} />
            </Button>
            <Button href={`tel:${phone}`} aria-label={`Call ${name}`} size="sm" className="min-h-9 flex-1">
              <Icon name="call_fill" size={16} />
              Call
            </Button>
          </>
        )
      }
    />
  );
}
