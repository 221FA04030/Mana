import { getLanguage, t } from '../../i18n/t.js';
import { ApiError, apiSend } from '../../lib/api.js';
import { deviceName } from '../account/deviceName.js';
import { androidPermission, androidToken, askAndroid, isAndroidApp } from './androidPush.js';

const STORE = 'mana.push';

const isPossible = () =>
  'Notification' in window &&
  'PushManager' in window &&
  'serviceWorker' in navigator &&
  window.isSecureContext;

/** What this browser or the Android app allows: 'granted', 'denied', 'default' (it asks first) or 'unsupported'. */
export async function pushPermission() {
  if (isAndroidApp()) return androidPermission();
  return isPossible() ? Notification.permission : 'unsupported';
}

/** Whether push messages can come here at all. The app needs nothing from the server; a browser needs its setup. */
export const canPushHere = ({ hasPush, pushSetup }) => hasPush && (isAndroidApp() || Boolean(pushSetup));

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
  await saveAddress(isAndroidApp() ? await androidToken(renewAddress) : await getAddress(setup));
}

const renewAddress = (token) =>
  saveAddress(token).catch((error) => console.error('Push messages not renewed:', error));

async function saveAddress(token) {
  const old = remembered();
  if (old && old !== token) await apiSend('DELETE', '/notifications/devices', { token: old });
  await apiSend('POST', '/notifications/devices', {
    token,
    app: isAndroidApp() ? 'android' : 'web',
    platform: isAndroidApp() ? 'Android app' : deviceName(navigator.userAgent)?.slice(0, 60),
    language: getLanguage(),
  });
  remember(token);
}

/** Call straight from a press: browsers refuse to ask at any other time. */
export async function askForPush(setup) {
  const answer = await (isAndroidApp() ? askAndroid() : Notification.requestPermission());
  if (answer !== 'granted') throw new ApiError(t('notifications.pushNotAllowed'), 400);
  try {
    await registerDevice(setup);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    console.error('Push messages could not be set up:', error);
    throw new ApiError(t('notifications.pushFailed'), 400);
  }
}

const ASKED = 'mana.push.asked';
/** Once on each phone. After "Don't allow" the switch in Settings is there. */
function isFirstTime() {
  try {
    if (localStorage.getItem(ASKED)) return false;
    localStorage.setItem(ASKED, '1');
    return true;
  } catch {
    return false;
  }
}

/** The Android app asks by itself; browsers only after a press. Answers whether push messages now come here. */
export async function offerPush() {
  if ((await androidPermission()) === 'default') {
    if (!isFirstTime() || (await askAndroid()) !== 'granted') return false;
  }
  if ((await androidPermission()) !== 'granted') return false;
  await registerDevice();
  return true;
}

export async function forgetDevice() {
  const token = remembered();
  if (token) await apiSend('DELETE', '/notifications/devices', { token });
  remember(null);
}
