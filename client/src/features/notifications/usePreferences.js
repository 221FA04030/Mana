import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { apiGet, apiSend } from '../../lib/api.js';
import { useAction } from '../auth/useAuth.js';
import { askForPush, forgetDevice, pushPermission } from './push.js';
import { t } from '../../i18n/t.js';

const KEY = ['notification-preferences'];
const PERMISSION = ['push-permission'];

/** Undefined until it is known. Asked again when someone comes back, perhaps from the settings of their phone. */
export function usePushPermission() {
  const { data, refetch } = useQuery({
    queryKey: PERMISSION,
    queryFn: pushPermission,
    staleTime: 0,
    refetchOnWindowFocus: 'always',
  });
  // The Android app says so itself (MainActivity.java): its page gets no event of its own.
  useEffect(() => {
    window.addEventListener('manaresume', refetch);
    return () => window.removeEventListener('manaresume', refetch);
  }, [refetch]);
  return data;
}

/** What the person wants to hear about: { events, offers, promotions, pushEnabled, hasPush, pushSetup }. */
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
      if (changes.pushEnabled) {
        try {
          await askForPush(pushSetup);
        } finally {
          client.invalidateQueries({ queryKey: PERMISSION });
        }
      }
      const body = await apiSend('PATCH', '/notifications/preferences', changes);
      // The server sends nothing any more, so an address left behind does no harm.
      if (changes.pushEnabled === false) await forgetDevice().catch(() => {});
      client.setQueryData(KEY, body);
    },
    { done: t('notifications.preferencesSaved') },
  );
}
