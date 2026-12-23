import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { browser, memberAs, useDatabase } from '../test/helpers.js';

useDatabase();
const API = '/api/v1';
const ID = '0123456789abcdef01234567';
const common = { locality: 'Kothapet', phone: '9876543210' };
const soon = (days) => new Date(Date.now() + days * 86_400_000).toISOString();

const PRODUCT = { ...common, type: 'product', title: 'Teak table', price: 500, condition: 'good' };
const SHOP = { ...common, type: 'business', name: 'Silks', category: 'Sarees', address: 'Main Road' };
const FAIR = { name: 'Fair', startsAt: soon(2), endsAt: soon(3), venue: 'Park', locality: 'Kothapet' };
const AD = {
  placement: 'banner',
  title: 'Silks',
  subtitle: 'New',
  businessName: 'Silks',
  link: 'https://example.com',
  startsAt: soon(0).slice(0, 10),
  endsAt: soon(5).slice(0, 10),
};
const OWNED = [
  ['/listings', PRODUCT],
  ['/places', SHOP],
  ['/events', FAIR],
  ['/promotions', AD],
];

/** Every kind of private or changing request a visitor could try. */
const CLOSED = [
  ...['home', 'hero', 'search?q=a', 'posts', 'listings', 'places', 'events', 'promotions', 'saved'].map(
    (p) => ['get', `/${p}`],
  ),
  ...['notifications', 'notifications/unread', 'users/me/activity', `users/${ID}`, 'auth/sessions'].map(
    (p) => ['get', `/${p}`],
  ),
  ...['listings/mine', 'places/mine', 'events/mine', 'promotions/mine', 'moderation/summary'].map((p) => [
    'get',
    `/${p}`,
  ]),
  ...['admin/users', 'admin/overview', 'admin/audit', 'admin/settings'].map((p) => ['get', `/${p}`]),
  ...['posts', 'listings', 'places', 'events', 'promotions', 'reports', 'uploads/sign'].map((p) => [
    'post',
    `/${p}`,
  ]),
  ['post', `/posts/${ID}/comments`],
  ['put', `/posts/${ID}/like`],
  ['put', `/saved/listing/${ID}`],
  ['post', `/listings/${ID}/contact`],
  ['patch', '/users/me'],
  ['delete', `/posts/${ID}`],
  ['delete', `/listings/${ID}`],
];

/** Nothing about the server's insides may reach a visitor. */
const isPlain = ({ body, text }) => {
  expect(body.error.code).toBeTruthy();
  expect(body.error.message).toBeTruthy();
  expect(text).not.toMatch(/node_modules|at .*\.js:\d|mongo|stack/i);
};

describe('the whole API', () => {
  it.each(CLOSED)('answers a visitor 401: %s %s', async (method, path) => {
    const visitor = browser();
    const answer = await visitor[method](API + path).send(method === 'get' ? undefined : {});
    expect(answer.status).toBe(401);
    isPlain(answer);
  });

  it.each(OWNED)('lets only the owner change or delete %s', async (path, body) => {
    const [owner, other] = [await memberAs({}), await memberAs({})];
    const { id } = (
      await owner.client
        .post(API + path)
        .send(body)
        .expect(201)
    ).body.data;
    for (const answer of [
      await other.client.put(`${API}${path}/${id}`).send(body),
      await other.client.delete(`${API}${path}/${id}`),
    ]) {
      expect([403, 404]).toContain(answer.status);
      isPlain(answer);
    }
    await owner.client.get(`${API}${path}/${id}`).expect(200);
    await owner.client.delete(`${API}${path}/${id}`).expect(204);
    await owner.client.get(`${API}${path}/${id}`).expect(404);
  });

  it.each(['/posts', '/listings', '/places', '/events', '/promotions'])(
    'answers bad requests to %s clearly',
    async (path) => {
      const { client } = await memberAs({});
      const answers = {
        empty: [400, await client.post(API + path).send({})],
        operator: [400, await client.post(API + path).send({ title: { $gt: '' }, text: { $ne: null } })],
        json: [
          400,
          await client
            .post(API + path)
            .set('Content-Type', 'application/json')
            .send('{"a":'),
        ],
        tooBig: [413, await client.post(API + path).send({ text: 'x'.repeat(150_000) })],
        page: [400, await client.get(`${API}${path}?page=-1`)],
        unknown: [404, await client.get(`${API}${path}/${ID}`)],
      };
      for (const [name, [status, answer]] of Object.entries(answers)) {
        expect(answer.status, name).toBe(status);
        isPlain(answer);
      }
      expect([400, 404]).toContain((await client.get(`${API}${path}/not-an-id`)).status);
    },
  );

  it('refuses a change sent from another website', async () => {
    const { client } = await memberAs({});
    const answer = await client
      .post(`${API}/posts`)
      .set('Origin', 'https://evil.example')
      .send({ text: 'Hello' })
      .expect(403);
    isPlain(answer);
    expect(answer.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('answers a second account with the same email 409, and never says the password', async () => {
    const person = { name: 'Ravi', email: `${randomUUID()}@example.com`, password: 'correct horse' };
    const first = await browser().post(`${API}/auth/register`).send(person).expect(201);
    expect(first.text).not.toMatch(/passwordHash|correct horse/);
    isPlain(await browser().post(`${API}/auth/register`).send(person).expect(409));
  });
});
