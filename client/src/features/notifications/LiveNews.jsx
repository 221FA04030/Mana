import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiSend } from '../../lib/api.js';
import { showToast } from '../../lib/toast.js';
import { useMe } from '../auth/useAuth.js';
import { hearAndroid, isAndroidApp, phoneState } from './androidPush.js';
import { listen } from './live.js';
import { canPushHere, registerDevice } from './push.js';
import { useOfferPush, usePreferences, usePushPermission } from './usePreferences.js';
import { labelOf } from './words.js';

/** TEMPORARY, with phoneState: the answer goes to the server's log. */
const tellState = (reason, targetId) =>
  phoneState()
    .then((state) => apiSend('POST', '/notifications/phone-report', { ...state, reason, targetId }))
    .catch(() => {});
const SETTLE_MS = 1500; // Android needs a moment to put a message in its list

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

  // The same in the Android app.
  useEffect(() => {
    if (!id) return undefined;
    const refresh = () => client.invalidateQueries({ queryKey: ['notifications'] });
    const report = ({ type, targetId }, what) =>
      apiSend('POST', '/notifications/push-report', { type, targetId, what }).then(refresh, () => {});
    return hearAndroid({
      onNews: (news, isShown) => {
        if (isShown) report(news, 'shown');
        else refresh();
        setTimeout(() => tellState('received', news.targetId), SETTLE_MS);
      },
      onOpen: (news) => {
        const { url } = news;
        if (!/^\/(?!\/)/.test(url ?? '')) return; // only ever a page of this site
        navigate(url);
        report(news, 'opened');
        tellState('pressed', news.targetId);
      },
    });
  }, [id, client, navigate]);

  useEffect(() => {
    if (!id || !isAndroidApp()) return undefined;
    const onResume = () => tellState('resumed');
    tellState('started');
    window.addEventListener('manaresume', onResume);
    return () => window.removeEventListener('manaresume', onResume);
  }, [id]);

  const permission = usePushPermission();
  const isAllowed = permission === 'granted';
  const mayOffer = isAndroidApp() && (isAllowed || permission === 'default');
  const { data } = usePreferences({ enabled: Boolean(id) && (isAllowed || mayOffer) });
  // Someone who wants them may be on a new phone, or have installed the app again: Android then has to be asked anew.
  const isMissing = data?.data.pushChosen === false || (data?.data.pushEnabled && !isAllowed);
  useOfferPush(Boolean(id) && mayOffer && data?.data.hasPush && isMissing);
  const wanted = isAllowed && data?.data.pushEnabled && canPushHere(data.data);
  const setup = data?.data.pushSetup;
  useEffect(() => {
    if (id && wanted)
      registerDevice(setup).catch((error) => console.error('Push messages not renewed:', error));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `setup` is a new object each time it is read; the server restarts for a new one
  }, [id, wanted]);

  return null;
}
