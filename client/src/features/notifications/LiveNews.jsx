import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { showToast } from '../../lib/toast.js';
import { useMe } from '../auth/useAuth.js';
import { listen } from './live.js';
import { pushPermission, registerDevice } from './push.js';
import { usePreferences } from './usePreferences.js';
import { labelOf } from './words.js';

/** Keeps the bell and the list up to date while someone is signed in. Draws nothing itself. */
export function LiveNews() {
  const id = useMe().user?.id;
  const client = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    if (!id) return undefined;
    const refresh = () => client.invalidateQueries({ queryKey: ['notifications'] });
    return listen({
      onNews: (news) => {
        refresh();
        showToast(news.priority === 'urgent' ? 'warning' : 'info', news.title, labelOf(news));
      },
      onReturn: refresh,
    });
  }, [id, client]);

  // What push-sw.js says: a message came while the app was open, or one was pressed.
  useEffect(() => {
    const worker = navigator.serviceWorker;
    if (!worker) return undefined;
    const hear = ({ data }) => {
      if (data?.mana === 'news' || data?.mana === 'open')
        client.invalidateQueries({ queryKey: ['notifications'] });
      if (data?.mana === 'open') navigate(data.path);
    };
    worker.addEventListener('message', hear);
    return () => worker.removeEventListener('message', hear);
  }, [client, navigate]);

  const { data } = usePreferences({ enabled: Boolean(id) && pushPermission() === 'granted' });
  const setup = data?.data.pushEnabled ? data.data.pushSetup : null;
  const key = setup?.vapidKey;
  useEffect(() => {
    if (key && pushPermission() === 'granted')
      registerDevice(setup).catch((error) => console.error('Push messages not renewed:', error));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `setup` is a new object each time it is read; its key is not
  }, [id, key]);

  return null;
}
