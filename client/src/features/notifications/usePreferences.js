import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiSend } from '../../lib/api.js';
import { useAction } from '../auth/useAuth.js';
import { askForPush, forgetDevice } from './push.js';
import { t } from '../../i18n/t.js';

const KEY = ['notification-preferences'];

/** What the person wants to hear about: { events, offers, promotions, pushEnabled, pushSetup }. */
export const usePreferences = (options) =>
  useQuery({
    queryKey: KEY,
    queryFn: ({ signal }) => apiGet('/notifications/preferences', { signal }),
    ...options,
  });

/** Changes some of them: `{ events: false }`. Turning push messages on asks the browser first. */
export function useChangePreferences(pushSetup) {
  const client = useQueryClient();
  return useAction(
    async (changes) => {
      if (changes.pushEnabled) await askForPush(pushSetup);
      const body = await apiSend('PATCH', '/notifications/preferences', changes);
      // The server sends nothing any more, so an address left behind does no harm.
      if (changes.pushEnabled === false) await forgetDevice().catch(() => {});
      client.setQueryData(KEY, body);
    },
    { done: t('notifications.preferencesSaved') },
  );
}
