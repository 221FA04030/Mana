import { beforeEach, describe, expect, it } from 'vitest';
import { browser, memberAs, useDatabase } from '../../../test/helpers.js';
import { Event } from '../events/event.model.js';
import { Favourite } from '../favourites/favourite.model.js';
import { Promotion } from '../promotions/promotion.model.js';
import { Broadcast } from './broadcast.model.js';
import { createBroadcaster } from './broadcaster.js';
import { Notification } from './notification.model.js';
import { markOldNews, notifyPublished } from './publish.js';
import { PushDevice } from './pushDevice.model.js';

useDatabase();
const API = '/api/v1/notifications';
const HOUR = 3_600_000;
const TOKEN = 'a-device-token-long-enough';
const firebase = { web: { apiKey: 'k' }, vapidKey: 'v' };
const inHours = (hours) => new Date(Date.now() + hours * HOUR);

let ravi;
let sita;
beforeEach(async () => {
  ravi = await memberAs({ name: 'Ravi' }, { firebase });
  sita = await memberAs({ name: 'Sita' });
});

const makeEvent = (more) =>
  Event.create({
    ownerId: sita.id,
    name: 'Village fair',
    startsAt: inHours(72),
    endsAt: inHours(75),
    venue: 'Town hall',
    locality: 'Kothapet',
    status: 'approved',
    ...more,
  });
const makeOffer = (more) =>
  Promotion.create({
    ownerId: sita.id,
    placement: 'offer',
    title: 'Half price',
    subtitle: 'On all shirts',
    businessName: 'Sri Textiles',
    sponsored: true,
    startsAt: inHours(-1),
    endsAt: inHours(48),
    status: 'approved',
    ...more,
  });
const publish = async (kind, doc, options) => {
  await notifyPublished(kind, doc._id);
  await createBroadcaster(options).run();
};
const news = async (who = ravi) => (await who.client.get(API).expect(200)).body.data;
const unread = async (who = ravi) => (await who.client.get(`${API}/unread`)).body.data.count;

describe('news', () => {
  it('tells everyone but its owner about a new event, once', async () => {
    const event = await makeEvent();
    await publish('event', event);
    await publish('event', event);
    expect(await news()).toMatchObject([
      {
        type: 'event',
        reason: 'new',
        title: 'Village fair',
        message: 'Town hall',
        canOpen: true,
        isNew: true,
      },
    ]);
    expect(await news(sita)).toEqual([]);
    expect(await unread()).toBe(1);
  });

  it('tells again when the time or place changes, and not for other edits', async () => {
    const event = await makeEvent();
    await publish('event', event);
    const [{ id }] = await news();
    await ravi.client.post(`${API}/${id}/read`).expect(204);
    await event.set({ description: 'Bring friends' }).save();
    await publish('event', event);
    expect(await unread()).toBe(0);
    await event.set({ venue: 'School ground' }).save();
    await publish('event', event);
    expect(await news()).toMatchObject([{ reason: 'changed', message: 'School ground', isNew: true }]);
  });

  it('reminds only those who saved the event', async () => {
    const event = await makeEvent();
    await publish('event', event);
    await Notification.deleteMany({});
    await Favourite.create({ userId: ravi.id, kind: 'event', targetId: event._id });
    await Broadcast.updateOne({ reason: 'reminder' }, { runAt: new Date() });
    const kiran = await memberAs({ name: 'Kiran' });
    await createBroadcaster().run();
    expect(await news()).toMatchObject([{ reason: 'reminder' }]);
    expect(await news(kiran)).toEqual([]);
  });

  it('waits for the first day of an offer, and keeps offers and promotions apart', async () => {
    const later = await makeOffer({ startsAt: inHours(5) });
    await publish('promotion', later);
    expect(await news()).toEqual([]);
    await publish('promotion', await makeOffer());
    await publish('promotion', await makeOffer({ placement: 'banner', title: 'Sankranti sale' }));
    expect((await news()).map(({ type }) => type).sort()).toEqual(['offer', 'promotion']);
  });

  it('leaves out who does not want it, suspended accounts, and what was there before', async () => {
    await ravi.client.patch(`${API}/preferences`).send({ events: false }).expect(200);
    const kiran = await memberAs({ name: 'Kiran', status: 'suspended' });
    await publish('event', await makeEvent());
    expect(await Notification.countDocuments({ userId: { $in: [ravi.id, kiran.id] } })).toBe(0);
    await Broadcast.deleteMany({});
    await ravi.client.patch(`${API}/preferences`).send({ events: true }).expect(200);
    const old = await makeEvent({ name: 'Old one' });
    await markOldNews();
    await publish('event', old);
    expect((await news()).map(({ title }) => title)).not.toContain('Old one');
  });
});

describe('one’s own list', () => {
  it('can be read, deleted from and cleared, by nobody else', async () => {
    await publish('event', await makeEvent());
    await publish('promotion', await makeOffer());
    const [first, second] = await news();
    await sita.client.delete(`${API}/${first.id}`).expect(204);
    expect(await news()).toHaveLength(2);
    await ravi.client.delete(`${API}/${first.id}`).expect(204);
    await ravi.client.post(`${API}/read`).send({ until: second.at }).expect(204);
    expect(await unread()).toBe(0);
    await ravi.client.post(`${API}/clear`).send({ until: second.at }).expect(204);
    expect(await news()).toEqual([]);
    await browser().get(API).expect(401);
  });
});

describe('push messages', () => {
  const sent = [];
  const push = {
    send: async (messages) => {
      sent.push(...messages);
      return messages.map(() => 'gone');
    },
  };
  beforeEach(() => sent.splice(0));

  it('go only to those who asked, and a dead token is forgotten', async () => {
    await ravi.client.post(`${API}/devices`).send({ token: TOKEN, language: 'en' }).expect(204);
    await publish('event', await makeEvent(), { push });
    expect(sent).toEqual([]);
    await ravi.client.patch(`${API}/preferences`).send({ pushEnabled: true }).expect(200);
    await publish('event', await makeEvent({ name: 'Second fair' }), { push });
    expect(sent).toMatchObject([{ token: TOKEN, data: { title: 'New event: Second fair' } }]);
    expect(await PushDevice.countDocuments()).toBe(0);
    const job = await Broadcast.findOne({ 'push.devices': 1 }).lean();
    expect(job.push).toMatchObject({ accepted: 0, failed: 1 });
  });

  it('follow the phone to whoever is signed in on it, and stop with the sign-out', async () => {
    const kiran = await memberAs({ name: 'Kiran' }, { firebase });
    for (const { client } of [ravi, kiran]) {
      await client.patch(`${API}/preferences`).send({ pushEnabled: true }).expect(200);
      await client.post(`${API}/devices`).send({ token: TOKEN, app: 'android' }).expect(204);
    }
    expect(await PushDevice.find().lean()).toMatchObject([{ userId: kiran.user._id }]);
    await publish('event', await makeEvent(), { push });
    expect(sent).toHaveLength(1);
    await kiran.client.post(`${API}/devices`).send({ token: TOKEN, app: 'android' }).expect(204);
    await kiran.client.post('/api/v1/auth/logout').expect(204);
    await publish('event', await makeEvent({ name: 'Second fair' }), { push });
    expect(sent).toHaveLength(1);
  });

  it('are in Android’s own form for the app, and count as shown once pressed', async () => {
    await ravi.client.patch(`${API}/preferences`).send({ pushEnabled: true }).expect(200);
    await ravi.client.post(`${API}/devices`).send({ token: TOKEN, app: 'android' }).expect(204);
    const event = await makeEvent();
    await publish('event', event, { push });
    expect(sent).toMatchObject([
      {
        token: TOKEN,
        notification: { title: 'New event: Village fair' },
        data: { url: `/events/${event._id}` },
        android: { priority: 'high', notification: { channelId: 'news' } },
      },
    ]);
    const report = { type: 'event', targetId: String(event._id), what: 'opened' };
    await ravi.client.post(`${API}/push-report`).send(report).expect(204);
    expect(await Notification.findOne({ userId: ravi.id }).lean()).toMatchObject({
      isRead: true,
      shownAt: expect.any(Date),
    });
  });
});
