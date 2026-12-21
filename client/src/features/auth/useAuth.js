import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { apiGet, apiSend } from '../../lib/api.js';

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

/** Which sign-in and upload options the server has been set up with. */
export function useAuthOptions() {
  const { data } = useQuery({
    queryKey: ['auth-options'],
    queryFn: async ({ signal }) => (await apiGet('/auth/options', { signal })).data,
    staleTime: Infinity,
  });
  return data;
}

/** Kept when a different person signs in; everything else may hold things only the last one could see. */
const NOT_PERSONAL = new Set(['me', 'auth-options', 'home']);

function setMe(client, user) {
  if (client.getQueryData(ME)?.id !== user?.id) {
    client.removeQueries({ predicate: ({ queryKey }) => !NOT_PERSONAL.has(queryKey[0]) });
  }
  client.setQueryData(ME, user);
}

/** The session ended elsewhere: show the signed-out state instead of buttons that cannot work. */
const noticeSignOut = (client) => (error) => {
  if (error.status === 401 && client.getQueryData(ME)) client.setQueryData(ME, null);
};

/** A change to the account whose answer is the up-to-date person (or nothing, when it signs out). */
export function useAccountChange(send) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSuccess: (body) => setMe(client, body?.data ?? null),
    onError: noticeSignOut(client),
  });
}

/** Any other change. `refresh` names the lists it affects: [['posts'], ['home']]. */
export function useAction(send, { refresh = [] } = {}) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSuccess: () => Promise.all(refresh.map((queryKey) => client.invalidateQueries({ queryKey }))),
    onError: noticeSignOut(client),
  });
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
