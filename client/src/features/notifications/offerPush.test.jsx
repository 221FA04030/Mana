import { waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openApp, RAVI } from '../../test/openApp.jsx';

const PREFERENCES = {
  events: true,
  offers: true,
  promotions: true,
  pushEnabled: false,
  pushChosen: false,
  hasPush: true,
  pushSetup: null,
};
const TOKEN = 'a-device-token-long-enough';
const heard = {};
let phone;
let asked;

beforeEach(() => {
  localStorage.clear();
  asked = vi.fn();
  const answers = {
    checkPermissions: () => ({ receive: phone.receive }),
    requestPermissions: () => {
      asked();
      phone.receive = phone.answer;
      return { receive: phone.receive };
    },
    register: () => heard.registration({ value: TOKEN }),
  };
  window.Capacitor = {
    isNativePlatform: () => true,
    getPlatform: () => 'android',
    PluginHeaders: [{ name: 'PushNotifications', methods: [] }],
    nativePromise: async (plugin, method) => answers[method]?.(),
    addListener: (plugin, event, callback) => {
      heard[event] = callback;
    },
  };
});
afterEach(() => delete window.Capacitor);

function open(preferences = {}) {
  const data = { ...PREFERENCES, ...preferences };
  return openApp('/notifications', {
    'GET /auth/me': [200, { data: RAVI }],
    'GET /notifications?page=1': [200, { data: [], meta: { page: 1, hasMore: false } }],
    'GET /notifications/preferences': [200, { data }],
    'PATCH /notifications/preferences': [200, { data: { ...data, pushEnabled: true, pushChosen: true } }],
    'POST /notifications/devices': [204],
    'POST /notifications/phone-report': [204],
  });
}

describe('the Android app', () => {
  it('asks once after the sign-in, and registers the phone', async () => {
    phone = { receive: 'prompt', answer: 'granted' };
    const { sent } = open();
    await waitFor(() => expect(sent('PATCH', '/notifications/preferences')).toEqual([{ pushEnabled: true }]));
    expect(sent('POST', '/notifications/devices')[0]).toMatchObject({ token: TOKEN, app: 'android' });
    expect(asked).toHaveBeenCalledTimes(1);
    expect(sent('POST', '/notifications/phone-report')[0]).toMatchObject({
      reason: 'started',
      version: 'before 1.3',
    });
  });

  it('asks again on a new phone, or after the app was installed again', async () => {
    phone = { receive: 'prompt', answer: 'granted' };
    const { sent } = open({ pushChosen: true, pushEnabled: true });
    await waitFor(() => expect(sent('POST', '/notifications/devices')).not.toHaveLength(0));
    expect(asked).toHaveBeenCalledTimes(1);
  });

  it('takes no for an answer', async () => {
    phone = { receive: 'prompt', answer: 'prompt' };
    const { sent } = open();
    await waitFor(() => expect(asked).toHaveBeenCalledTimes(1));
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(asked).toHaveBeenCalledTimes(1);
    expect(sent('PATCH', '/notifications/preferences')).toEqual([]);
  });

  it.each(['granted', 'prompt'])('leaves someone alone who switched it off (%s)', async (receive) => {
    phone = { receive };
    const { sent } = open({ pushChosen: true });
    const isRead = ([url]) => url === '/api/v1/notifications/preferences';
    await waitFor(() => expect(fetch.mock.calls.some(isRead)).toBe(true));
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(asked).not.toHaveBeenCalled();
    expect(sent('POST', '/notifications/devices')).toEqual([]);
  });
});
