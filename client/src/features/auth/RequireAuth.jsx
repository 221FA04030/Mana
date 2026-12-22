import { useQueryClient } from '@tanstack/react-query';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Logo } from '../../components/Logo.jsx';
import { LoadError } from '../../components/StateCard.jsx';
import { hasSignedOut, useMe, useRecheckOnRestore } from './useAuth.js';

/** Where sign-in should lead back to; nothing for Home, which is where it leads anyway. */
export function loginPath({ pathname, search, hash }) {
  const here = pathname + search + hash;
  return here === '/' ? '/login' : `/login?next=${encodeURIComponent(here)}`;
}

function Checking() {
  return (
    <div
      role="status"
      className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-mint-top text-brand-green-deep"
    >
      <Logo />
      <span className="h-6 w-6 rounded-full border-3 border-brand-green/25 border-t-brand-green motion-safe:animate-spin" />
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
