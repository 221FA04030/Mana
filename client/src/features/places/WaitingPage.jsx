import { PagedList } from '../../components/PagedList.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { usePages } from '../../lib/usePages.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { PlaceCard } from './PlaceCard.jsx';

function Waiting() {
  const places = usePages(['places', 'waiting'], '/places/waiting');
  return (
    <PagedList
      pages={places}
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
      errorTitle="The queue didn't load"
      empty={<StateCard icon="storefront" title="Nothing is waiting for approval" />}
    >
      {(item) => <PlaceCard item={item} />}
    </PagedList>
  );
}

/** For admins: places to check, longest waiting first. Each opens its page, where the decision is made. */
export function WaitingPage() {
  return (
    <SignedIn title="Waiting for approval" icon="storefront" reason="Sign in as an admin.">
      {(user) =>
        user.role === 'admin' ? <Waiting /> : <StateCard icon="storefront" title="This page is for admins" />
      }
    </SignedIn>
  );
}
