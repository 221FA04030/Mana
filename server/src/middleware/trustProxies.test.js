import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { trustProxies } from './trustProxies.js';

const VISITOR = '49.37.10.20';
const VERCEL = '3.1.2.3';
const EDGE = '172.70.1.1';

async function seenAs(count, forwarded) {
  const app = express();
  app.set('trust proxy', trustProxies(count));
  app.get('/', (req, res) => res.send(req.ip));
  return (await request(app).get('/').set('X-Forwarded-For', forwarded.join(', '))).text;
}

describe('the address a request is counted under', () => {
  it.each([
    ['one inside address', ['10.25.0.1']],
    ['several inside addresses', ['10.26.0.9', '10.29.1.1', '::ffff:10.1.1.1']],
    ['none', []],
  ])('is the visitor, with %s of the host in between', async (_name, inside) => {
    expect(await seenAs(2, [VISITOR, VERCEL, EDGE, ...inside])).toBe(VISITOR);
  });

  it('ignores what the visitor claims in front of it', async () => {
    expect(await seenAs(2, ['1.1.1.1', VISITOR, VERCEL, EDGE, '10.25.0.1'])).toBe(VISITOR);
  });

  it('counts afresh for each request', async () => {
    const trust = trustProxies(1);
    for (let i = 0; i < 2; i += 1) expect([trust(EDGE, 0), trust(VISITOR, 1)]).toEqual([true, false]);
  });

  it('trusts nobody when there is no proxy', () => {
    expect(trustProxies(0)).toBe(false);
  });
});
