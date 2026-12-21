import { describe, expect, it } from 'vitest';
import { browser, useDatabase } from '../test/helpers.js';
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
    const res = await browser().get('/api/v1/nope').expect(404);
    expect(res.body.error.code).toBe('not_found');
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
});
