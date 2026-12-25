import { generateKeyPairSync } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { browser, member, useDatabase } from '../test/helpers.js';
import { loadEnv } from './config/env.js';

useDatabase();

describe('app', () => {
  it('reports health, with security headers', async () => {
    const res = await browser().get('/api/v1/health').expect(200);
    expect(res.body).toEqual({ data: { status: 'ok' } });
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('answers unknown addresses with a JSON 404', async () => {
    const res = await (await member()).get('/api/v1/nope').expect(404);
    expect(res.body.error.code).toBe('not_found');
  });

  it.each([
    '/api/v1/home',
    '/api/v1/search?q=bike',
    '/api/v1/listings',
    '/api/v1/places',
    '/api/v1/events',
    '/api/v1/promotions',
    '/api/v1/posts',
    '/api/v1/users/64b000000000000000000000',
    '/api/v1/nope',
  ])('refuses %s to visitors who are not signed in', async (path) => {
    const res = await browser().get(path).expect(401);
    expect(res.body.error.code).toBe('signed_out');
    expect(res.body.data).toBeUndefined();
  });

  it('refuses a forged or ended session, and lets the auth pages through', async () => {
    await browser().get('/api/v1/home').set('Cookie', 'mana=forged').expect(401);
    await browser().get('/api/v1/auth/me').expect(200);
    await browser().get('/api/v1/auth/options').expect(200);
    const client = await member();
    await client.get('/api/v1/home').expect(200);
    await client.post('/api/v1/auth/logout').expect(204);
    await client.get('/api/v1/home').expect(401);
  });

  it('lets no cache keep Home: after signing out, the browser must ask again and be refused', async () => {
    const res = await (await member()).get('/api/v1/home').expect(200);
    expect(res.headers['cache-control']).toBe('private, no-cache');
  });

  it('answers malformed JSON with 400, without internals', async () => {
    const res = await browser().post('/api/v1/auth/login').type('json').send('{oops').expect(400);
    expect(res.body.error).toEqual({ code: 'bad_request', message: 'The request could not be read.' });
  });

  it('refuses changes sent from another website', async () => {
    await browser().post('/api/v1/auth/logout').set('Origin', 'https://evil.example').expect(403);
  });
});

describe('loadEnv', () => {
  const MONGODB_URI = 'mongodb://localhost/mana';
  it('fills defaults and treats empty values as not set', () => {
    const config = loadEnv({ MONGODB_URI, GOOGLE_CLIENT_ID: '', CLOUDINARY_CLOUD_NAME: '' });
    expect(config).toMatchObject({ port: 4100, appOrigin: 'http://localhost:5180', isProduction: false });
    expect(config.googleClientId).toBeUndefined();
    expect(config.cloudinary).toBeUndefined();
  });
  it.each([
    ['PORT', { PORT: 'abc' }],
    ['MONGODB_URI', { MONGODB_URI: '' }],
    ['CLOUDINARY', { CLOUDINARY_CLOUD_NAME: 'x' }],
    ['APP_ORIGIN', { NODE_ENV: 'production', APP_ORIGIN: 'http://mana.example' }],
  ])('names a bad %s', (name, bad) =>
    expect(() => loadEnv({ MONGODB_URI, ...bad })).toThrow(new RegExp(name)),
  );

  it('takes the Firebase key as one value or as three, however it was pasted', () => {
    const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const pem = privateKey.export({ type: 'pkcs8', format: 'pem' });
    const parts = { FIREBASE_PROJECT_ID: 'mana', FIREBASE_CLIENT_EMAIL: 'x@mana.example' };
    const account = { project_id: 'mana', client_email: 'x@mana.example', private_key: pem.trim() };
    const oneLine = pem.trim().replaceAll('\n', '\\n');
    for (const key of [pem, oneLine, `"${oneLine}"`, `"${oneLine}",`]) {
      const { firebase } = loadEnv({ MONGODB_URI, ...parts, FIREBASE_PRIVATE_KEY: key });
      expect(firebase.serviceAccount).toEqual(account);
    }
    const whole = loadEnv({ MONGODB_URI, FIREBASE_SERVICE_ACCOUNT: JSON.stringify(account) });
    expect(whole.firebase.serviceAccount).toEqual(account);
    expect(loadEnv({ MONGODB_URI }).firebase).toBeUndefined();
    expect(() => loadEnv({ MONGODB_URI, ...parts })).toThrow(/FIREBASE_PRIVATE_KEY: is missing/);
    expect(() => loadEnv({ MONGODB_URI, ...parts, FIREBASE_PRIVATE_KEY: 'abc' })).toThrow(/no readable/);
  });

  it('serves the website in production unless another host does', () => {
    const production = { MONGODB_URI, NODE_ENV: 'production', APP_ORIGIN: 'https://example.com' };
    expect(loadEnv(production).siteDir).toMatch(/client[\\/]dist$/);
    expect(loadEnv({ ...production, SERVE_CLIENT: 'false' }).siteDir).toBeUndefined();
    expect(() => loadEnv({ ...production, SERVE_CLIENT: 'no' })).toThrow(/SERVE_CLIENT/);
  });
});
