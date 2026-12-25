import { t } from '../../i18n/t.js';

/**
 * Push messages in the Android app, which shows this website (mobile/README.md). Its WebView has no Push API; the app
 * brings Capacitor's PushNotifications plugin instead. The app puts `window.Capacitor` into the page.
 */
const PLUGIN = 'PushNotifications';
const CHANNEL = 'news'; // also in AndroidManifest.xml and server/src/modules/notifications/broadcaster.js
const LONGEST_MS = 30_000;

const native = () => (window.Capacitor?.isNativePlatform?.() ? window.Capacitor : null);
export const isAndroidApp = () => Boolean(native());
/** Versions of the app before 1.2 have no such plugin. */
const hasPlugin = () => Boolean(native()?.PluginHeaders?.some(({ name }) => name === PLUGIN));
const call = (method, options = {}) => native().nativePromise(PLUGIN, method, options);

const STATES = { granted: 'granted', denied: 'denied' };
const stateOf = ({ receive }) => STATES[receive] ?? 'default';
export const androidPermission = async () =>
  hasPlugin() ? stateOf(await call('checkPermissions')) : 'unsupported';
export const askAndroid = async () => stateOf(await call('requestPermissions'));

let waiting = [];
let onNewToken = () => {};
let isListening = false;
function listenForTokens() {
  if (isListening) return;
  isListening = true;
  const settle = (how, value) => {
    const all = waiting;
    waiting = [];
    all.forEach((one) => one[how](value));
    return all.length > 0;
  };
  native().addListener(PLUGIN, 'registration', ({ value }) => {
    if (!settle('resolve', value)) onNewToken(value); // Firebase changed it while the app was open
  });
  native().addListener(PLUGIN, 'registrationError', ({ error }) => settle('reject', new Error(error)));
}

/** This phone's address for push messages. `onChange` hears of a new one that comes later. */
export async function androidToken(onChange) {
  onNewToken = onChange;
  listenForTokens();
  // The name is what people see in Android's settings.
  await call('createChannel', { id: CHANNEL, name: t('navigation.notifications'), importance: 4 });
  const token = new Promise((resolve, reject) => {
    waiting.push({ resolve, reject });
    setTimeout(() => reject(new Error('Firebase did not answer')), LONGEST_MS);
  });
  await call('register');
  return token;
}

let handlers = {};
let isHearing = false;
/**
 * `onNews` when a message comes while the app is on the screen, where Android does not show it; `onOpen(data)` when
 * someone pressed one, also when that is what started the app. Answers a function that stops it.
 */
export function hearAndroid(now) {
  if (!hasPlugin()) return () => {};
  handlers = now;
  if (!isHearing) {
    isHearing = true;
    native().addListener(PLUGIN, 'pushNotificationReceived', () => handlers.onNews?.());
    native().addListener(PLUGIN, 'pushNotificationActionPerformed', ({ notification }) =>
      handlers.onOpen?.(notification.data ?? {}),
    );
  }
  return () => {
    handlers = {};
  };
}
