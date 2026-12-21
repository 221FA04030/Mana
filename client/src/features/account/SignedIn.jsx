import { Link, useLocation } from 'react-router-dom';
import { LoadError, pillButton, StateCard } from '../../components/StateCard.jsx';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { useMe } from '../auth/useAuth.js';

function SignInCard({ icon, reason }) {
  const { pathname, search } = useLocation();
  const next = `?next=${encodeURIComponent(pathname + search)}`;
  const actions = (
    <div className="mt-1 flex flex-wrap items-center justify-center gap-3">
      <Link to={`/login${next}`} className={pillButton}>
        Sign in
      </Link>
      <Link to={`/signup${next}`} className="px-2 py-2 text-[13px] font-bold text-brand-green">
        Create an account
      </Link>
    </div>
  );
  return (
    <StateCard icon={icon} title="You're not signed in" action={actions}>
      {reason}
    </StateCard>
  );
}

/** A page that needs an account: `children(user)` shows only to someone signed in. */
export function SignedIn({ title, icon, reason, children }) {
  usePageTitle(title);
  const { user, isError, error, refetch } = useMe();
  let content;
  if (user) content = children(user);
  else if (user === null) content = <SignInCard icon={icon} reason={reason} />;
  else if (isError) content = <LoadError title={`${title} didn't load`} error={error} onRetry={refetch} />;
  else
    content = (
      <div
        role="status"
        aria-label="Loading"
        className="h-40 rounded-2xl bg-tile-gray motion-safe:animate-pulse"
      />
    );
  return (
    <div className="flex flex-col gap-3 px-4">
      <h1 className="text-[17px] font-extrabold">{title}</h1>
      {content}
    </div>
  );
}
