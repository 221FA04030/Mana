import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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

/** A change to the account whose answer is the up-to-date person (or nothing, when it signs out). */
export function useAccountChange(send) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSuccess: (body) => client.setQueryData(ME, body?.data ?? null),
    onError: (error) => {
      // The session ended elsewhere: show the signed-out page instead of a form that cannot work.
      if (error.status === 401 && client.getQueryData(ME)) client.setQueryData(ME, null);
    },
  });
}

export const post = (path) => (body) => apiSend('POST', path, body);
