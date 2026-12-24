import { useLocation } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { FeatureHead } from '../../components/FeatureHead.jsx';
import { Page } from '../../components/Page.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { Skeleton } from '../../components/Skeleton.jsx';
import { LoadError, StateCard } from '../../components/StateCard.jsx';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { useMe } from '../auth/useAuth.js';
import { t } from '../../i18n/t.js';

function SignInCard({ icon, reason }) {
  const { pathname, search } = useLocation();
  const next = `?next=${encodeURIComponent(pathname + search)}`;
  const actions = (
    <div className="mt-1 flex flex-wrap items-center justify-center gap-3">
      <Button to={`/login${next}`}>{t('common.signIn')}</Button>
      <Button variant="quiet" to={`/signup${next}`}>
        {t('account.createAnAccount')}
      </Button>
    </div>
  );
  return (
    <StateCard icon={icon} title={t('account.youreNotSignedIn')} action={actions}>
      {reason}
    </StateCard>
  );
}

/**
 * A page that needs an account: `children(user)` shows only to someone signed in. `isMarked` draws the green bar.
 * `hasOwnTop`: what it shows then has its own heading and way back. `about` is a line under the title of a form or a
 * choice, which then stands in the middle of the page with it; `photo` is beside them.
 */
export function SignedIn({
  title,
  icon,
  reason,
  isMarked = false,
  hasOwnTop = false,
  about,
  photo,
  children,
}) {
  usePageTitle(title);
  const { user, isError, error, refetch } = useMe();
  let content;
  if (user) content = children(user);
  else if (user === null) content = <SignInCard icon={icon} reason={reason} />;
  else if (isError)
    content = <LoadError title={t('common.titleDidntLoad', { title })} error={error} onRetry={refetch} />;
  else content = <Skeleton className="h-40" />;
  if (about) {
    return (
      <Page>
        <div className="mx-auto flex w-full max-w-form flex-col gap-4">
          <FeatureHead title={title} about={about} photo={photo} />
          {content}
        </div>
      </Page>
    );
  }
  return (
    <Page>
      {!(hasOwnTop && user) && <PageTop title={title} isMarked={isMarked} />}
      {content}
    </Page>
  );
}
