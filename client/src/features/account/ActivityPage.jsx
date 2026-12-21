import { StateCard } from '../../components/StateCard.jsx';
import { SignedIn } from './SignedIn.jsx';

export function ActivityPage() {
  return (
    <SignedIn title="Activity" icon="receipt_long" reason="Sign in to see your notifications and posts.">
      {() => <StateCard icon="receipt_long" title="Nothing here yet" />}
    </SignedIn>
  );
}
