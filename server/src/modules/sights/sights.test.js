import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { browser, member, memberAs, useDatabase } from '../../../test/helpers.js';
import { AuditLog } from '../audit/audit.model.js';
import { Event } from '../events/event.model.js';
import { Promotion } from '../promotions/promotion.model.js';
import { Sight } from './sight.model.js';

useDatabase();
const API = '/api/v1/admin/sights';
const DAY = 86_400_000;
const from = (days) => new Date(Date.now() + days * DAY);

let admin;
let deleted; // the photos Cloudinary was asked to remove
beforeEach(async () => {
  admin = await memberAs({ role: 'admin', name: 'Admin One' });
  deleted = [];
  vi.stubGlobal('fetch', async (_url, { body }) => {
    deleted.push(String(body instanceof FormData ? new URLSearchParams([...body]) : body));
    return new Response('{}');
  });
});
afterEach(() => vi.unstubAllGlobals());

const photo = (n, { id } = admin) => `mana/sight/${id}/photo-${n}`;
const add = async (name, n = 1) =>
  (
    await admin.client
      .post(API)
      .send({ name, photoId: photo(n) })
      .expect(201)
  ).body.data;
const home = async () => (await (await member()).get('/api/v1/hero').expect(200)).body.data;
const names = async () => (await home()).map(({ title }) => title);
const stored = (Model, extra) =>
  Model.create({
    ownerId: admin.id,
    status: 'approved',
    startsAt: from(-2),
    endsAt: from(2),
    photoIds: ['p'],
    ...(Model === Event
      ? { name: extra.title, venue: 'Park', locality: 'Morrispet' }
      : { subtitle: 'Text', sponsored: true }),
    ...extra,
  });

describe('managing places', () => {
  it('adds one with a name and a photo, on Home at once', async () => {
    const sight = await add('  Tenali Town Church ');
    expect(sight).toMatchObject({ name: 'Tenali Town Church', photoId: photo(1), isActive: true });
    const [slide, ...more] = await home();
    expect(more).toEqual([]);
    expect(slide).toEqual({
      id: sight.id,
      type: 'sight',
      title: 'Tenali Town Church',
      imageUrl: expect.stringContaining(photo(1)),
    });
    const { body } = await admin.client.get(API).expect(200);
    expect(body).toMatchObject({ data: [{ id: sight.id }], meta: { total: 1 } });
  });

  it('refuses a missing name or photo, a photo from elsewhere, and any other field', async () => {
    const other = await memberAs({ role: 'admin' });
    for (const body of [
      { photoId: photo(1) },
      { name: ' ', photoId: photo(1) },
      { name: 'x'.repeat(81), photoId: photo(1) },
      { name: 'No photo' },
      { name: 'Address', photoId: 'https://example.com/a.jpg' },
      { name: 'Another purpose', photoId: `mana/event/${admin.id}/photo` },
      { name: 'Someone else’s', photoId: photo(1, other) },
      { name: 'Extra', photoId: photo(1), createdBy: other.id },
    ])
      expect([body.name, (await admin.client.post(API).send(body)).status]).toEqual([body.name, 400]);
    expect(await Sight.countDocuments()).toBe(0);
  });

  it('changes the name, or the photo, and removes the photo that is no longer used', async () => {
    const { id } = await add('Old name');
    await admin.client.patch(`${API}/${id}`).send({ name: 'New name' }).expect(200);
    expect(deleted).toEqual([]);
    await admin.client
      .patch(`${API}/${id}`)
      .send({ photoId: photo(2) })
      .expect(200);
    const [slide] = await home();
    expect(slide).toMatchObject({ title: 'New name', imageUrl: expect.stringContaining(photo(2)) });
    expect(deleted).toHaveLength(1);
    expect(decodeURIComponent(deleted[0])).toContain(photo(1));
    await admin.client.patch(`${API}/${id}`).send({}).expect(400);
    // Another administrator may edit it and keep the photo, which is not one of their own.
    const other = await memberAs({ role: 'admin' });
    await other.client
      .patch(`${API}/${id}`)
      .send({ name: 'Theirs', photoId: photo(2) })
      .expect(200);
  });

  it('takes one off Home and puts it back', async () => {
    const { id } = await add('Vaikuntapuram Temple');
    await admin.client.patch(`${API}/${id}`).send({ isActive: false }).expect(200);
    expect(await home()).toEqual([]);
    await admin.client.patch(`${API}/${id}`).send({ isActive: true }).expect(200);
    expect(await names()).toEqual(['Vaikuntapuram Temple']);
  });

  it('deletes one with its photo, and says so when it is gone already', async () => {
    const { id } = await add('Statue Junction');
    await admin.client.delete(`${API}/${id}`).expect(204);
    expect(await home()).toEqual([]);
    expect(await Sight.countDocuments()).toBe(0);
    expect(decodeURIComponent(deleted[0])).toContain(photo(1));
    await admin.client.delete(`${API}/${id}`).expect(404);
    await admin.client.patch(`${API}/${id}`).send({ name: 'Ghost' }).expect(404);
  });

  it('keeps a photo another place still shows', async () => {
    const { id } = await add('One');
    await add('Two');
    await admin.client.delete(`${API}/${id}`).expect(204);
    expect(deleted).toEqual([]);
  });

  it('writes down who did what', async () => {
    const { id } = await add('Church');
    await admin.client.patch(`${API}/${id}`).send({ isActive: false });
    await admin.client.patch(`${API}/${id}`).send({ name: 'Town Church' });
    await admin.client.delete(`${API}/${id}`);
    const log = await AuditLog.find().sort({ at: 1, _id: 1 }).lean();
    expect(log.map(({ action }) => action)).toEqual([
      'sight.create',
      'sight.unpublish',
      'sight.update',
      'sight.delete',
    ]);
  });

  it('is for those whose role includes it', async () => {
    const { id } = await add('Church');
    const attempts = (client) => [
      client.get(API),
      client.post(API).send({ name: 'Mine', photoId: photo(1) }),
      client.patch(`${API}/${id}`).send({ name: 'Mine' }),
      client.delete(`${API}/${id}`),
    ];
    const statuses = async (client) => (await Promise.all(attempts(client))).map(({ status }) => status);
    expect(await statuses(browser())).toEqual([401, 401, 401, 401]);
    expect(await statuses(await member())).toEqual([403, 403, 403, 403]);
    expect(await statuses((await memberAs({ role: 'moderator' })).client)).toEqual([403, 403, 403, 403]);
    expect(await names()).toEqual(['Church']);
    const manager = await memberAs({ role: 'content_manager' });
    await manager.client.patch(`${API}/${id}`).send({ name: 'Town Church' }).expect(200);
  });
});

describe('places and promotions on Home', () => {
  it.each([
    ['a promotion', Promotion, { placement: 'banner' }],
    ['an offer', Promotion, { placement: 'offer' }],
    ['an event', Event, {}],
  ])('gives way to %s and comes back when it is over', async (_what, Model, extra) => {
    await add('Church');
    const doc = await stored(Model, { title: 'On now', ...extra });
    expect(await names()).toEqual(['On now']);
    await Model.updateOne({ _id: doc._id }, { endsAt: from(-1) });
    expect(await names()).toEqual(['Church']);
    await Model.updateOne({ _id: doc._id }, { endsAt: from(1), status: 'hidden' });
    expect(await names()).toEqual(['Church']);
    await Model.deleteOne({ _id: doc._id });
    expect(await names()).toEqual(['Church']);
  });

  it('ignores what waits, has not started or has no photo', async () => {
    await add('Church');
    await stored(Promotion, { title: 'Later', placement: 'offer', startsAt: from(1) });
    await stored(Promotion, { title: 'Waiting', placement: 'banner', status: 'pending' });
    await stored(Event, { title: 'No photo', photoIds: [] });
    expect(await names()).toEqual(['Church']);
  });

  it('shows the newest ten', async () => {
    for (let n = 1; n <= 12; n += 1) await add(`Place ${n}`, n);
    const shown = await names();
    expect(shown).toHaveLength(10);
    expect(shown[0]).toBe('Place 12');
  });
});
