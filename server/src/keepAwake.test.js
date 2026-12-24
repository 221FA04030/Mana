import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { loadEnv } from './config/env.js';
import { keepAwake } from './keepAwake.js';

const MINUTE = 60_000;
let timer;
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  clearInterval(timer);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('visits its public address more often than every 15 minutes, also after a failed visit', async () => {
  const visit = vi.fn(async () => new Response('{}'));
  visit.mockRejectedValueOnce(new Error('offline'));
  vi.stubGlobal('fetch', visit);
  vi.spyOn(console, 'error').mockImplementationOnce(() => {});
  timer = keepAwake('https://mana.example');
  await vi.advanceTimersByTimeAsync(14 * MINUTE);
  expect(String(visit.mock.calls[0][0])).toBe('https://mana.example/api/v1/health');
  await vi.advanceTimersByTimeAsync(14 * MINUTE);
  expect(visit).toHaveBeenCalledTimes(2);
});

it('runs only where the host gives a public address, and can be switched off', () => {
  const env = { MONGODB_URI: 'mongodb://localhost/x' };
  const RENDER_EXTERNAL_URL = 'https://mana.example';
  expect(keepAwake(loadEnv(env).keepAwakeUrl)).toBeUndefined();
  expect(loadEnv({ ...env, RENDER_EXTERNAL_URL }).keepAwakeUrl).toBe(RENDER_EXTERNAL_URL);
  expect(loadEnv({ ...env, RENDER_EXTERNAL_URL, KEEP_AWAKE: 'false' }).keepAwakeUrl).toBeUndefined();
});
