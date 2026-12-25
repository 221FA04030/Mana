import { afterEach, beforeEach, expect, it, vi } from 'vitest';

/** The app as the website sees it; `methods` is what its own plugin offers. */
function app({ methods, receive = 'granted', isOn = true }) {
  const heard = {};
  const answers = { checkPermissions: { receive }, areNotificationsOn: { isOn } };
  window.Capacitor = {
    isNativePlatform: () => true,
    getPlatform: () => 'android',
    PluginHeaders: [
      { name: 'PushNotifications', methods: [] },
      { name: 'Website', methods: methods.map((name) => ({ name })) },
    ],
    nativePromise: async (plugin, method) => answers[method],
    addListener: (plugin, event, callback) => {
      heard[event] = callback;
    },
  };
  return heard;
}

beforeEach(() => vi.resetModules()); // it listens only once
afterEach(() => delete window.Capacitor);

const NOW = ['areNotificationsOn'];
it.each([
  ['is shown by the app', { methods: NOW }, true],
  ['is not shown where notifications are switched off', { methods: NOW, isOn: false }, false],
  ['is not shown without permission', { methods: NOW, receive: 'denied' }, false],
  ['is not shown by an app from before 1.3', { methods: [] }, false],
])('a message that comes while the app is open %s', async (_, phone, isShown) => {
  const heard = app(phone);
  const { hearAndroid } = await import('./androidPush.js');
  const onNews = vi.fn();
  hearAndroid({ onNews });
  await heard.pushNotificationReceived({ data: { type: 'announcement' } });
  expect(onNews).toHaveBeenCalledWith({ type: 'announcement' }, isShown);
});
