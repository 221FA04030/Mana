import { getLanguage, t } from '../../i18n/t.js';
import { ApiError, apiSend } from '../../lib/api.js';
import { deviceName } from '../account/deviceName.js';

const STORE = 'mana.push';

const isPossible = () =>
  'Notification' in window &&
  'PushManager' in window &&
  'serviceWorker' in navigator &&
  window.isSecureContext;

/** What this browser allows: 'granted', 'denied', 'default' (it asks first) or 'unsupported'. */
export const pushPermission = () => (isPossible() ? Notification.permission : 'unsupported');

function remembered() {
  try {
    return localStorage.getItem(STORE);
  } catch {
    return null;
  }
}
function remember(token) {
  try {
    if (token) localStorage.setItem(STORE, token);
    else localStorage.removeItem(STORE);
  } catch {
    // Storage is switched off: the server forgets the old address by itself once Firebase refuses it.
  }
}

/** This browser's address for push messages. Firebase loads only for those who want them. */
async function getAddress({ config, vapidKey }) {
  const [{ getApps, initializeApp }, { getMessaging, getToken, isSupported }] = await Promise.all([
    import('firebase/app'),
    import('firebase/messaging'),
  ]);
  if (!(await isSupported())) throw new ApiError(t('notifications.pushUnsupported'), 400);
  await navigator.serviceWorker.register('/push-sw.js', { updateViaCache: 'none' });
  const serviceWorkerRegistration = await navigator.serviceWorker.ready;
  const app = getApps()[0] ?? initializeApp(config);
  return getToken(getMessaging(app), { vapidKey, serviceWorkerRegistration });
}

/** Tells the server where to reach this browser. Done at every visit, because the address can change. */
export async function registerDevice(setup) {
  const token = await getAddress(setup);
  const old = remembered();
  if (old && old !== token) await apiSend('DELETE', '/notifications/devices', { token: old });
  await apiSend('POST', '/notifications/devices', {
    token,
    platform: deviceName(navigator.userAgent)?.slice(0, 60),
    language: getLanguage(),
  });
  remember(token);
}

/** Call straight from a press: browsers refuse to ask at any other time. */
export async function askForPush(setup) {
  const answer = await Notification.requestPermission();
  if (answer !== 'granted') throw new ApiError(t('notifications.pushNotAllowed'), 400);
  try {
    await registerDevice(setup);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    console.error('Push messages could not be set up:', error);
    throw new ApiError(t('notifications.pushFailed'), 400);
  }
}

export async function forgetDevice() {
  const token = remembered();
  if (token) await apiSend('DELETE', '/notifications/devices', { token });
  remember(null);
}
