import { Link } from 'react-router-dom';
import { pillButton, StateCard } from '../../components/StateCard.jsx';
import { usePageTitle } from '../../lib/usePageTitle.js';

function NeedsAccount({ title, icon, children }) {
  usePageTitle(title);
  const explore = (
    <Link to="/explore" className={pillButton}>
      Explore Tenali
    </Link>
  );
  return (
    <div className="flex flex-col gap-3 px-4">
      <h1 className="text-[17px] font-extrabold">{title}</h1>
      <StateCard icon={icon} title="Accounts aren't open yet" action={explore}>
        {children}
      </StateCard>
    </div>
  );
}

export function ActivityPage() {
  return (
    <NeedsAccount title="Activity" icon="receipt_long">
      Your notifications and posts will show here once you can sign in.
    </NeedsAccount>
  );
}

export function ProfilePage() {
  return (
    <NeedsAccount title="Profile" icon="person">
      You can browse everything without one.
    </NeedsAccount>
  );
}
