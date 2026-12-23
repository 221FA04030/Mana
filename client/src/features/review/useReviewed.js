import { useQuery } from '@tanstack/react-query';
import { apiGet, apiSend } from '../../lib/api.js';
import { savedOrWaiting } from '../../lib/toast.js';
import { useAction } from '../auth/useAuth.js';

export const useReviewed = (kind, id) =>
  useQuery({
    queryKey: [kind.key, id],
    queryFn: async ({ signal }) => (await apiGet(`${kind.api}/${id}`, { signal })).data,
  });

/** Adds a new item, or saves `item`. */
export const useSaveReviewed = (kind, item) =>
  useAction(
    (body) => (item ? apiSend('PUT', `${kind.api}/${item.id}`, body) : apiSend('POST', kind.api, body)),
    // A promotion shows only while its place or event does, so it goes stale with them.
    {
      refresh: [[kind.list], [kind.key], ['promotions'], ['promotion'], ['home']],
      done: savedOrWaiting(kind.noun, 'Saved successfully!'),
    },
  );
