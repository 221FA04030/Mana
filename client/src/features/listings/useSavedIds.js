import { useQuery } from '@tanstack/react-query';
import { apiGet } from '../../lib/api.js';
import { useMe } from '../auth/useAuth.js';

const MOST_PAGES = 10;

/** The ids of everything this person has saved, for the hearts on cards; undefined until it is known. */
export function useSavedIds() {
  const { user } = useMe();
  const { data } = useQuery({
    queryKey: ['saved', 'ids'],
    enabled: Boolean(user),
    queryFn: async ({ signal }) => {
      const ids = [];
      for (let page = 1; page <= MOST_PAGES; page += 1) {
        const { data: saved, meta } = await apiGet('/saved', { query: { page }, signal });
        ids.push(...saved.map(({ id }) => id));
        if (!meta.hasMore) break;
      }
      return ids;
    },
  });
  return data;
}
