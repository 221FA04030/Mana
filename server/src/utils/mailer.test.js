import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadEnv } from '../config/env.js';
import { createMailer } from './mailer.js';

afterEach(() => vi.unstubAllGlobals());

describe('email', () => {
  const env = { MONGODB_URI: 'mongodb://localhost/x' };
  const mail = {
    to: { name: 'Ravi', email: 'ravi@example.com' },
    subject: 'Hi',
    text: 'T',
    html: '<p>T</p>',
  };

  it('is off until both settings are given', () => {
    expect(createMailer(loadEnv(env).mail)).toBeUndefined();
    expect(() => loadEnv({ ...env, BREVO_API_KEY: 'k' })).toThrow('set both or neither');
  });

  it('sends through Brevo, and fails when it refuses', async () => {
    const fetch = vi.fn(async () => new Response('{"messageId":"1"}', { status: 201 }));
    vi.stubGlobal('fetch', fetch);
    const send = createMailer(loadEnv({ ...env, BREVO_API_KEY: 'k', MAIL_FROM: 'hello@example.com' }).mail);
    await send(mail);
    const [url, { headers, body }] = fetch.mock.calls[0];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(headers['api-key']).toBe('k');
    expect(JSON.parse(body)).toMatchObject({
      sender: { email: 'hello@example.com' },
      to: [{ email: 'ravi@example.com' }],
      htmlContent: '<p>T</p>',
    });
    fetch.mockResolvedValue(new Response('{"code":"unauthorized"}', { status: 401 }));
    await expect(send(mail)).rejects.toThrow('401 (unauthorized)');
  });
});
