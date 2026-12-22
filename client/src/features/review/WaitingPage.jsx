import { EmptyNote } from '../../components/EmptyNote.jsx';
import { SectionHeading } from '../../components/Heading.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { CARD_GRID } from '../../components/surfaces.js';
import { usePages } from '../../lib/usePages.js';
import { EventCard, ListingCard } from '../home/components/cards.jsx';
import { AdminPage } from '../moderation/AdminPage.jsx';
import { PromotionCard } from '../offers/PromotionCard.jsx';
import { PlaceCard } from '../places/PlaceCard.jsx';
import { KINDS } from './kinds.js';

const QUEUES = [
  {
    kind: KINDS.listing,
    title: 'Rentals',
    Card: ListingCard,
    path: '/listings/rentals',
    query: { status: 'pending' },
  },
  { kind: KINDS.place, title: 'Places', Card: PlaceCard },
  { kind: KINDS.event, title: 'Events', Card: EventCard },
  { kind: KINDS.promotion, title: 'Offers and banners', Card: PromotionCard },
];

function Queue({ kind, title, Card, path = `${kind.api}/waiting`, query }) {
  const waiting = usePages([kind.list, 'waiting'], path, query);
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <SectionHeading>{title}</SectionHeading>
      <PagedList
        pages={waiting}
        className={CARD_GRID}
        errorTitle={`${title} didn't load`}
        empty={<EmptyNote>Nothing is waiting.</EmptyNote>}
      >
        {(item) => <Card item={item} />}
      </PagedList>
    </section>
  );
}

/** For admins: what to check, longest waiting first. Each opens its page, where the decision is made. */
export function WaitingPage() {
  return (
    <AdminPage title="Waiting for approval">
      {QUEUES.map((queue) => (
        <Queue key={queue.title} {...queue} />
      ))}
    </AdminPage>
  );
}
