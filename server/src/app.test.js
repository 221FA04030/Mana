import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { loadEnv } from './config/env.js';

const app = createApp();

describe('app', () => {
  it('reports health, with security headers', async () => {
    const res = await request(app).get('/api/v1/health').expect(200);
    expect(res.body).toEqual({ data: { status: 'ok' } });
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('answers unknown addresses with a JSON 404', async () => {
    const res = await request(app).get('/api/v1/nope').expect(404);
    expect(res.body.error.code).toBe('not_found');
  });

  it('answers malformed JSON with 400, without internals', async () => {
    const res = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{oops')
      .expect(400);
    expect(res.body.error).toEqual({ code: 'bad_request', message: 'The request could not be read.' });
  });
});

describe('loadEnv', () => {
  it('fills defaults', () => expect(loadEnv({})).toEqual({ NODE_ENV: 'development', PORT: 4100 }));
  it('names the bad setting', () => expect(() => loadEnv({ PORT: 'abc' })).toThrow(/PORT/));
});
