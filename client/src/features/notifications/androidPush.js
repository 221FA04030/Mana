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
/** What the app's own plugin offers since version 1.3 (WebsitePlugin.java). */
const canWebsite = (method) =>
  Boolean(
    native()
      ?.PluginHeaders?.find(({ name }) => name === 'Website')
      ?.methods.some(({ name }) => name === method),
  );
const website = (method, options = {}) => native().nativePromise('Website', method, options);
const log = (text) => canWebsite('logPush') && website('logPush', { text }).catch(() => {});

export const canOpenSettings = () => canWebsite('openNotificationSettings');
export const openSettings = () => website('openNotificationSettings');

const stateOf = ({ receive }) => STATES[receive] ?? 'default';
export async function androidPermission() {
  if (!hasPlugin()) return 'unsupported';
  const state = stateOf(await call('checkPermissions'));
  // Before Android 13 there is no permission, only the switch in the phone's settings.
  if (state !== 'granted' || !canWebsite('areNotificationsOn')) return state;
  return (await website('areNotificationsOn')).isOn ? 'granted' : 'denied';
}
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
    log(`Firebase gave this phone the token …${value.slice(-6)}`);
    if (!settle('resolve', value)) onNewToken(value); // Firebase changed it while the app was open
  });
  native().addListener(PLUGIN, 'registrationError', ({ error }) => {
    log(`Firebase gave no token: ${error}`);
    settle('reject', new Error(error));
  });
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

/** Before 1.3 the app showed nothing while it was open, and Android shows nothing once someone blocked it. */
const isShownWhileOpen = async () =>
  canWebsite('areNotificationsOn') && (await androidPermission()) === 'granted';

/**
 * TEMPORARY, to find out why a phone shows nothing: what Android allows and what is in its list now. Every version of
 * the app can answer. No token and no words of a message.
 */
export async function phoneState() {
  const orNull = (promise) => promise.catch(() => null);
  const [permission, channels, tray, own] = await Promise.all([
    orNull(call('checkPermissions')),
    orNull(call('listChannels')),
    orNull(call('getDeliveredNotifications')),
    canWebsite('areNotificationsOn') ? orNull(website('areNotificationsOn')) : null,
  ]);
  return {
    version: canWebsite('areNotificationsOn') ? '1.3 or later' : 'before 1.3',
    permission: permission?.receive ?? 'unknown',
    isOn: own?.isOn ?? null,
    importance: channels?.channels?.find(({ id }) => id === CHANNEL)?.importance ?? null,
    tray: tray
      ? tray.notifications.map(({ tag }) => String(tag ?? 'no tag').slice(0, 60)).slice(0, 10)
      : null,
  };
}

let handlers = {};
let isHearing = false;
/**
 * `onNews(data, isShown)` when a message comes while the app is on the screen; `onOpen(data)` when someone pressed one,
 * also when that is what started the app. Answers a function that stops it.
 */
export function hearAndroid(now) {
  if (!hasPlugin()) return () => {};
  handlers = now;
  if (!isHearing) {
    isHearing = true;
    native().addListener(PLUGIN, 'pushNotificationReceived', async ({ data }) => {
      const isShown = await isShownWhileOpen().catch(() => false);
      handlers.onNews?.(data ?? {}, isShown);
    });
    native().addListener(PLUGIN, 'pushNotificationActionPerformed', ({ notification }) =>
      handlers.onOpen?.(notification.data ?? {}),
    );
  }
  return () => {
    handlers = {};
  };
}
