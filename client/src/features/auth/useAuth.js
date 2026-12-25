import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { apiGet, apiSend } from '../../lib/api.js';
import { t } from '../../i18n/t.js';

const ME = ['me'];

/** The signed-in person: `user` is null when signed out and undefined while that is not known yet. */
export function useMe() {
  const { data, isError, error, refetch } = useQuery({
    queryKey: ME,
    queryFn: async ({ signal }) => (await apiGet('/auth/me', { signal })).data,
    staleTime: 5 * 60_000,
  });
  return { user: data, isError, error, refetch };
}

/**
 * Back and Forward can bring a whole earlier page out of the browser's memory (the back-forward cache),
 * still believing someone is signed in. Forget that and ask the server again before showing anything.
 */
export function useRecheckOnRestore() {
  const client = useQueryClient();
  useEffect(() => {
    const recheck = (event) => event.persisted && client.resetQueries({ queryKey: ME });
    window.addEventListener('pageshow', recheck);
    return () => window.removeEventListener('pageshow', recheck);
  }, [client]);
}

/** Which sign-in and upload options the server has been set up with. */
export function useAuthOptions() {
  const { data } = useQuery({
    queryKey: ['auth-options'],
    queryFn: async ({ signal }) => (await apiGet('/auth/options', { signal })).data,
    staleTime: Infinity,
  });
  return data;
}

/** Kept when a different person signs in or out; everything else is for members, or only for the last one. */
const NOT_PERSONAL = new Set(['me', 'auth-options']);

function setMe(client, user) {
  if (client.getQueryData(ME)?.id !== user?.id) {
    client.removeQueries({ predicate: ({ queryKey }) => !NOT_PERSONAL.has(queryKey[0]) });
  }
  client.setQueryData(ME, user);
}

/**
 * Any answer of 401 means the session has ended (expired, or signed out on another device): forget the
 * person and what only they could see, which sends them to the sign-in page. Used for every query and change.
 */
export function noticeSignOut(client, error) {
  if (error?.status === 401 && client.getQueryData(ME)) setMe(client, null);
}

/** A change to the account whose answer is the up-to-date person (or nothing, when it signs out). */
export function useAccountChange(send, done) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: send,
    meta: { done },
    onSuccess: (body) => setMe(client, body?.data ?? null),
    onError: (error) => noticeSignOut(client, error),
  });
}

const LEFT = ['signed-out-on-purpose'];

/** Whether the person chose to sign out, rather than their session ending: then sign-in need not lead back. */
export const hasSignedOut = (client) => Boolean(client.getQueryData(LEFT));

/**
 * Signs out (`path` is /auth/logout or /auth/logout-all). Forgetting the person sends them to sign-in,
 * replacing the page so Back cannot return to it; signing in again then leads Home, not back here.
 * The marker goes with the next person signed in, like everything else that was the last one's.
 */
export const useSignOut = (path) => useLeave(() => apiSend('POST', path), t('auth.signedOutSuccessfully'));

/** Deletes the account for good; the password is asked for once more. It ends like signing out. */
export const useDeleteAccount = () =>
  useLeave((password) => apiSend('DELETE', '/users/me', { password }), t('account.yourAccountIsDeleted'));

function useLeave(send, done) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: send,
    meta: { done },
    onSuccess: () => {
      setMe(client, null);
      client.setQueryData(LEFT, true);
    },
    onError: (error) => noticeSignOut(client, error),
  });
}

/**
 * Any other change. `refresh` names the lists it affects: [['posts'], ['home']]. `done` is what to say when it
 * worked (lib/toast.js); a failure is always told, unless it `isQuiet`. `gone` names what a delete removed: its page is
 * asked for again only when it is next opened.
 */
export function useAction(send, { refresh = [], gone, done, isQuiet } = {}) {
  const client = useQueryClient();
  const isSending = useRef(false);
  const action = useMutation({
    mutationFn: send,
    meta: { done, isQuiet },
    onSuccess: () => {
      if (gone) client.invalidateQueries({ queryKey: gone, refetchType: 'none' });
      return Promise.all(refresh.map((queryKey) => client.invalidateQueries({ queryKey })));
    },
    onError: (error) => noticeSignOut(client, error),
    onSettled: () => {
      isSending.current = false;
    },
  });
  const { mutate } = action;
  // A second press can come before the button is drawn as busy: it must not send the same thing twice.
  const mutateOnce = useCallback(
    (...args) => {
      if (isSending.current) return;
      isSending.current = true;
      mutate(...args);
    },
    [mutate],
  );
  return { ...action, mutate: mutateOnce };
}

/** Wraps an action that needs an account: signed-out people go to sign in and come back. */
export function useGuard() {
  const { user } = useMe();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  // Until the session check answers (undefined), try the action: the API has the final say.
  return (action) =>
    user === null ? navigate(`/login?next=${encodeURIComponent(pathname + search)}`) : action();
}

export const post = (path) => (body) => apiSend('POST', path, body);
