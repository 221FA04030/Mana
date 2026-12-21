import { PagedList } from '../../components/PagedList.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { usePages } from '../../lib/usePages.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { EventCard } from '../home/components/cards.jsx';
import { PromotionCard } from '../offers/PromotionCard.jsx';
import { PlaceCard } from '../places/PlaceCard.jsx';
import { KINDS } from './kinds.js';

const QUEUES = [
  { kind: KINDS.place, title: 'Places', Card: PlaceCard },
  { kind: KINDS.event, title: 'Events', Card: EventCard },
  { kind: KINDS.promotion, title: 'Offers and banners', Card: PromotionCard },
];

function Queue({ kind, title, Card }) {
  const waiting = usePages([kind.list, 'waiting'], `${kind.api}/waiting`);
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <h2 className="text-[15px] font-extrabold">{title}</h2>
      <PagedList
        pages={waiting}
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        errorTitle={`${title} didn't load`}
        empty={<p className="text-[13px] text-ink-muted">Nothing is waiting.</p>}
      >
        {(item) => <Card item={item} />}
      </PagedList>
    </section>
  );
}

/** For admins: what to check, longest waiting first. Each opens its page, where the decision is made. */
export function WaitingPage() {
  return (
    <SignedIn title="Waiting for approval" icon="storefront" reason="Sign in as an admin.">
      {(user) =>
        user.role === 'admin' ? (
          QUEUES.map((queue) => <Queue key={queue.title} {...queue} />)
        ) : (
          <StateCard icon="storefront" title="This page is for admins" />
        )
      }
    </SignedIn>
  );
}
