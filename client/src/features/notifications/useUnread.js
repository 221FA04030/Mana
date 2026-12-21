import { useQuery } from '@tanstack/react-query';
import { apiGet } from '../../lib/api.js';
import { useMe } from '../auth/useAuth.js';

const TWO_MINUTES = 120_000;

/** How much news the signed-in person has not seen. Asked for again now and then while the tab is open. */
export function useUnread() {
  const { user } = useMe();
  const { data } = useQuery({
    queryKey: ['notifications', 'unread'],
    queryFn: async ({ signal }) => (await apiGet('/notifications/unread', { signal })).data.count,
    enabled: Boolean(user),
    refetchInterval: TWO_MINUTES,
  });
  return (user && data) || 0;
}
