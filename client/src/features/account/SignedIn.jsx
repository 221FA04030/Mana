import { useLocation } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { HeadingMark, PageHeading } from '../../components/Heading.jsx';
import { Page } from '../../components/Page.jsx';
import { Skeleton } from '../../components/Skeleton.jsx';
import { LoadError, StateCard } from '../../components/StateCard.jsx';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { useMe } from '../auth/useAuth.js';

function SignInCard({ icon, reason }) {
  const { pathname, search } = useLocation();
  const next = `?next=${encodeURIComponent(pathname + search)}`;
  const actions = (
    <div className="mt-1 flex flex-wrap items-center justify-center gap-3">
      <Button to={`/login${next}`}>Sign in</Button>
      <Button variant="quiet" to={`/signup${next}`}>
        Create an account
      </Button>
    </div>
  );
  return (
    <StateCard icon={icon} title="You're not signed in" action={actions}>
      {reason}
    </StateCard>
  );
}

/** A page that needs an account: `children(user)` shows only to someone signed in. `isMarked` draws the green bar. */
export function SignedIn({ title, icon, reason, isMarked = false, children }) {
  usePageTitle(title);
  const { user, isError, error, refetch } = useMe();
  let content;
  if (user) content = children(user);
  else if (user === null) content = <SignInCard icon={icon} reason={reason} />;
  else if (isError) content = <LoadError title={`${title} didn't load`} error={error} onRetry={refetch} />;
  else content = <Skeleton className="h-40" />;
  return (
    <Page>
      <div className="flex items-center gap-2.5">
        {isMarked && <HeadingMark />}
        <PageHeading>{title}</PageHeading>
      </div>
      {content}
    </Page>
  );
}
