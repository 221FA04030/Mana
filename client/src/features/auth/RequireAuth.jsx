import { useQueryClient } from '@tanstack/react-query';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Logo } from '../../components/Logo.jsx';
import { Spinner } from '../../components/Spinner.jsx';
import { LoadError, StateCard } from '../../components/StateCard.jsx';
import { isStaff } from '../../lib/access.js';
import { hasSignedOut, useAuthOptions, useMe, useRecheckOnRestore } from './useAuth.js';

/** Where sign-in should lead back to; nothing for Home, which is where it leads anyway. */
export function loginPath({ pathname, search, hash }) {
  const here = pathname + search + hash;
  return here === '/' ? '/login' : `/login?next=${encodeURIComponent(here)}`;
}

function Checking() {
  return (
    <div
      role="status"
      className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-forest text-surface"
    >
      <Logo tone="light" />
      <Spinner />
      <span className="sr-only">Checking your account…</span>
    </div>
  );
}

/**
 * Every page inside needs a signed-in member. The server decides: until it has answered whether the
 * session is live, nothing is shown and nobody is sent away; then visitors go to sign in and come back.
 * The API refuses these pages' data without a session too, so this only spares people a page of errors.
 */
export function RequireAuth() {
  const { user, isError, error, refetch } = useMe();
  const location = useLocation();
  const client = useQueryClient();
  useRecheckOnRestore();

  const maintenance = useAuthOptions()?.maintenance;

  if (user && maintenance && !isStaff(user))
    return (
      <div className="mx-auto max-w-narrow px-4 pt-16">
        <StateCard isPage icon="handyman" title="Mana Tenali is being looked after">
          {typeof maintenance === 'string' ? maintenance : 'Please come back soon.'}
        </StateCard>
      </div>
    );
  if (user) return <Outlet />;
  if (user === null) return <Navigate to={hasSignedOut(client) ? '/login' : loginPath(location)} replace />;
  if (isError)
    return (
      <div className="mx-auto max-w-narrow px-4 pt-16">
        <LoadError title="Mana Tenali didn't load" error={error} onRetry={refetch} />
      </div>
    );
  return <Checking />;
}
