import { beforeEach, describe, expect, it, vi, afterEach } from 'vitest';
import { browser, memberAs, RAVI, signUp, useDatabase } from '../../../test/helpers.js';
import { dayInTenali } from '../../utils/tenaliTime.js';
import { ActiveDay, DayCount } from '../analytics/analytics.model.js';
import { AuditLog } from '../audit/audit.model.js';
import { Event } from '../events/event.model.js';
import { Listing } from '../listings/listing.model.js';
import { createBroadcaster } from '../notifications/broadcaster.js';
import { Notification } from '../notifications/notification.model.js';
import { Place } from '../places/place.model.js';
import { Comment } from '../posts/comment.model.js';
import { Post } from '../posts/post.model.js';
import { Promotion } from '../promotions/promotion.model.js';
import { Report } from '../reports/report.model.js';
import { User } from '../users/user.model.js';

useDatabase();
const V1 = '/api/v1';
const API = `${V1}/admin`;
const DAY = 86_400_000;
const ago = (days) => new Date(Date.now() - days * DAY);
let boss;
let ravi;
beforeEach(async () => {
  vi.stubGlobal('fetch', async () => ({ ok: true })); // photos are deleted at Cloudinary
  boss = await memberAs({ role: 'super_admin', name: 'Big Boss', email: 'boss@example.com' });
  ravi = await memberAs({ name: 'Ravi Teja', email: 'ravi@example.com', locality: 'Kothapet' });
});
afterEach(() => vi.unstubAllGlobals());
const get = async (path, who = boss) => (await who.client.get(API + path).expect(200)).body;

const FORMS = {
  community: { text: 'Water supply is back', photoIds: [] },
  marketplace: {
    title: 'Study table',
    price: 900,
    condition: 'good',
    locality: 'Kothapet',
    phone: '9876543210',
  },
  bikes: { title: 'Activa 6G', price: 400, locality: 'Kothapet', phone: '9876543210' },
  cars: { title: 'Swift', price: 1800, seats: 5, driver: 'self', locality: 'Kothapet', phone: '9876543210' },
  houses: {
    title: '2 BHK',
    price: 9000,
    kind: 'flat',
    suits: 'family',
    locality: 'Kothapet',
    phone: '9876543210',
  },
  restaurants: { name: 'Sai Spice', category: 'Andhra', locality: 'Kothapet', address: 'Main Rd' },
  streetfood: { name: 'Punugulu Bandi', category: 'chaat_snacks', locality: 'Kothapet', address: 'Main Rd' },
  jobs: {
    title: 'Shop assistant',
    company: 'Meena Tailors',
    category: 'retail_shops',
    description: 'Help customers at the counter.',
    experience: 'none',
    employmentType: 'full_time',
    locality: 'Kothapet',
    phone: '9876543210',
    applyBy: 'mana',
  },
  hotels: {
    name: 'Lotus Lodge',
    category: 'Lodge',
    locality: 'Kothapet',
    address: 'Main Rd',
    priceFrom: 700,
  },
  services: { name: 'Raju Electric', category: 'Electrician', locality: 'Kothapet', phone: '9876543210' },
  businesses: { name: 'Meena Tailors', category: 'Tailor', locality: 'Kothapet', address: 'Main Rd' },
  events: {
    name: 'Kuchipudi evening',
    venue: 'Kaviraja Park',
    locality: 'Kothapet',
    startsAt: new Date(Date.now() + DAY).toISOString(),
    endsAt: new Date(Date.now() + 2 * DAY).toISOString(),
  },
};
const WAITS = [
  'bikes',
  'cars',
  'restaurants',
  'streetfood',
  'jobs',
  'hotels',
  'services',
  'businesses',
  'events',
];

describe('managing content', () => {
  it.each(Object.keys(FORMS))('creates, edits, hides, restores and deletes in %s', async (module) => {
    const url = `${API}/content/${module}`;
    const { id } = (await boss.client.post(url).send({ ownerId: ravi.id, item: FORMS[module] }).expect(201))
      .body.data;
    let item = (await get(`/content/${module}/${id}`)).data;
    expect(item).toMatchObject({ owner: { id: ravi.id, name: 'Ravi Teja' }, module });
    const act = (step, extra) => boss.client.post(`${url}/${id}/status`).send({ step, ...extra });

    if (WAITS.includes(module)) {
      expect(item.status).toBe('pending'); // staff do not skip the approval rule
      await act('approve').expect(400);
      await act('approve', { version: item.version }).expect(204);
      await act('approve', { version: item.version }).expect(409);
    }
    const field = 'name' in FORMS[module] ? 'name' : 'title' in FORMS[module] ? 'title' : 'text';
    item = (await get(`/content/${module}/${id}`)).data;
    const changed = { ...FORMS[module], [field]: 'New words here' };
    await boss.client.put(`${url}/${id}`).send({ version: item.version, item: changed }).expect(204);
    await boss.client.put(`${url}/${id}`).send({ version: item.version, item: changed }).expect(409);
    const { version } = (await get(`/content/${module}/${id}`)).data;
    const stolen = { version, item: { ...changed, ownerId: boss.id } };
    await boss.client.put(`${url}/${id}`).send(stolen).expect(400);

    const list = await get(`/content/${module}?q=new words&status=live`);
    expect(list.data).toMatchObject([{ id, name: 'New words here', reportCount: 0 }]);
    expect(list.meta).toMatchObject({ total: 1, hasMore: false });

    await act('hide').expect(400);
    await act('hide', { note: 'Wrong phone number' }).expect(204);
    expect((await get(`/content/${module}?status=hidden`)).data).toHaveLength(1);
    await act('restore').expect(204);
    await boss.client.delete(`${url}/${id}`).expect(204);
    expect((await get(`/content/${module}`)).meta.total).toBe(0);
    const actions = (await AuditLog.find({ targetId: id }).sort({ at: 1 }).lean()).map(
      ({ action }) => action,
    );
    expect(actions).toEqual([
      'content.create',
      ...(WAITS.includes(module) ? ['content.approve'] : []),
      'content.update',
      'content.hide',
      'content.restore',
      'content.delete',
    ]);
  });

  it('manages an offer for its owner’s own approved place', async () => {
    const place = await Place.create({
      ...FORMS.businesses,
      ownerId: ravi.id,
      type: 'business',
      status: 'approved',
    });
    const item = {
      placement: 'offer',
      title: 'Ten percent off',
      subtitle: 'This week only',
      targetType: 'place',
      targetId: place.id,
      startsAt: dayInTenali(new Date()),
      endsAt: dayInTenali(ago(-5)),
    };
    await boss.client.post(`${API}/content/offers`).send({ item }).expect(400); // the boss owns no such place
    await boss.client.post(`${API}/content/offers`).send({ ownerId: ravi.id, item }).expect(201);
    expect((await get('/content/offers?status=pending')).data).toMatchObject([{ name: 'Ten percent off' }]);
  });

  it('marks a listing sold or a bike unavailable, and points out copies of a place', async () => {
    const base = { ownerId: ravi.id, price: 5, locality: 'Kothapet', phone: '+919876543210' };
    const bike = await Listing.create({ ...base, type: 'bike', title: 'Activa' });
    const act = (step) => boss.client.post(`${API}/content/bikes/${bike.id}/status`).send({ step });
    await act('unavailable').expect(204);
    await act('close').expect(204);
    await act('close').expect(409);
    expect(await Listing.findById(bike.id).lean()).toMatchObject({ available: false, status: 'closed' });

    const shop = { ...FORMS.businesses, ownerId: ravi.id, type: 'business' };
    const [first] = await Place.create([shop, { ...shop, name: 'MEENA tailors' }]);
    const { copies } = (await get(`/content/businesses/${first.id}`)).data;
    expect(copies).toMatchObject([{ name: 'MEENA tailors' }]);
  });

  it('sends an approved page back to review when the editor may not approve', async () => {
    const editor = await memberAs({ role: 'content_manager' });
    const shop = await Place.create({
      ...FORMS.businesses,
      ownerId: ravi.id,
      type: 'business',
      status: 'approved',
    });
    const body = { version: shop.updatedAt.toISOString(), item: FORMS.businesses };
    await editor.client.put(`${API}/content/businesses/${shop.id}`).send(body).expect(204);
    expect((await Place.findById(shop.id)).status).toBe('pending');
  });

  it('refuses bad input', async () => {
    const url = `${API}/content/bikes`;
    await boss.client
      .post(url)
      .send({ item: { ...FORMS.bikes, price: -5 } })
      .expect(400);
    await boss.client
      .post(url)
      .send({ item: { ...FORMS.bikes, status: 'active' } })
      .expect(400);
    await boss.client
      .post(url)
      .send({ item: { ...FORMS.bikes, photoIds: ['mana/listing/other/x'] } })
      .expect(400);
    await boss.client.get(`${url}/not-an-id`).expect(404);
    await boss.client.get(`${API}/content/planes`).expect(404);
    await boss.client.get(`${url}?status=everything`).expect(400);
  });
});

describe('approvals', () => {
  it('shows everything that waits in one queue, longest first, with counts and times', async () => {
    const shop = { ...FORMS.businesses, ownerId: ravi.id, type: 'business' };
    const place = await Place.create(shop);
    await Place.collection.updateOne(
      { _id: place._id },
      { $set: { updatedAt: new Date(Date.now() - 7_200_000) } },
    );
    await Event.create({ ...FORMS.events, ownerId: ravi.id });
    let { data, meta } = await get('/approvals');
    expect(data.map(({ module, owner }) => [module, owner.name])).toEqual([
      ['businesses', 'Ravi Teja'],
      ['events', 'Ravi Teja'],
    ]);
    expect(meta.counts).toMatchObject({ pending: 2, approved: 0, averageMs: null });
    const url = `${API}/content/businesses/${place.id}`;
    await boss.client.post(`${url}/notes`).send({ text: 'Called the owner' }).expect(201);
    await boss.client.post(`${url}/status`).send({ step: 'reject', note: 'Add a photo' }).expect(204);
    ({ data, meta } = await get('/approvals?status=rejected'));
    expect(data).toMatchObject([{ note: 'Add a photo' }]);
    expect(Math.round(meta.counts.averageMs / 60_000)).toBe(120);
    // The owner reads the reason, never the internal note.
    const seen = (await ravi.client.get(`${V1}/places/${place.id}`)).text;
    expect(seen).toContain('Add a photo');
    expect(seen).not.toContain('Called the owner');
  });

  it('shows each role only what it may decide', async () => {
    await Place.create({ ...FORMS.businesses, ownerId: ravi.id, type: 'business' });
    await Event.create({ ...FORMS.events, ownerId: ravi.id });
    const manager = await memberAs({ role: 'business_manager' });
    const { data, meta } = await get('/approvals', manager);
    expect(data.map(({ module }) => module)).toEqual(['businesses']);
    expect(meta.counts.pending).toBe(1);
    await manager.client.get(`${API}/approvals?module=events`).expect(403);
    await (await memberAs({ role: 'analyst' })).client.get(`${API}/approvals`).expect(403);
  });

  it('holds new listings back when the setting says so', async () => {
    const add = (title) => ravi.client.post(`${V1}/listings`).send({ ...FORMS.houses, type: 'house', title });
    expect((await add('Open home').expect(201)).body.data.status).toBe('active');
    await boss.client.patch(`${API}/settings`).send({ reviewListings: true }).expect(200);
    const waiting = (await add('Checked home').expect(201)).body.data;
    expect(waiting.status).toBe('pending');
    await ravi.client.patch(`${V1}/listings/${waiting.id}/status`).send({ status: 'active' }).expect(403);
    const other = await memberAs({});
    await other.client.get(`${V1}/listings/${waiting.id}`).expect(404);
    const [row] = (await get('/approvals?module=houses')).data;
    await boss.client
      .post(`${API}/content/houses/${row.id}/status`)
      .send({ step: 'approve', version: row.version })
      .expect(204);
    await other.client.get(`${V1}/listings/${waiting.id}`).expect(200);
  });
});

describe('reports', () => {
  it('takes a case from new to resolved, with notes and its history', async () => {
    const post = await Post.create({ authorId: ravi.id, text: 'Free money' });
    const comment = await Comment.create({ authorId: ravi.id, postId: post.id, text: 'Call me' });
    const sita = await memberAs({ name: 'Sita Devi' });
    const report = (kind, targetId) =>
      sita.client.post(`${V1}/reports`).send({ kind, targetId, reason: 'scam' });
    await report('post', post.id).expect(204);
    await report('comment', comment.id).expect(204);
    await report('user', ravi.id).expect(204);
    await report('user', sita.id).expect(400);

    let list = await get('/reports');
    expect(list.meta.counts).toEqual({ new: 3, reviewing: 0, resolved: 0, rejected: 0 });
    const url = `${API}/reports/post/${post.id}`;
    await boss.client.post(`${url}/status`).send({ status: 'reviewing' }).expect(204);
    await boss.client.post(`${url}/notes`).send({ text: 'Looks like a scam' }).expect(201);
    expect((await get('/reports?status=reviewing')).data).toHaveLength(1);
    await boss.client.post(`${V1}/moderation/post/${post.id}/hide`).send({ note: 'A scam' }).expect(204);
    const found = (await get(`/reports/post/${post.id}`)).data;
    expect(found).toMatchObject({ status: 'resolved', isHidden: true, owner: { name: 'Ravi Teja' } });
    expect(found.reports[0].reporter.name).toBe('Sita Devi');
    expect(found.history.map(({ action }) => action)).toEqual(['content.hide', 'report.reviewing']);
    expect(found.notes[0]).toMatchObject({ by: 'Big Boss', text: 'Looks like a scam' });

    await boss.client.post(`${API}/reports/user/${ravi.id}/status`).send({ status: 'rejected' }).expect(204);
    await boss.client.delete(`${API}/comments/${post.id}/${comment.id}`).expect(204);
    list = await get('/reports');
    expect(list.meta.counts).toEqual({ new: 0, reviewing: 0, resolved: 1, rejected: 1 });
  });

  it('lets support look but not decide', async () => {
    const post = await Post.create({ authorId: ravi.id, text: 'Hello' });
    await Report.create({ reporterId: boss.id, kind: 'post', targetId: post.id, reason: 'spam' });
    const support = await memberAs({ role: 'support' });
    const url = `${API}/reports/post/${post.id}/status`;
    await support.client.post(url).send({ status: 'reviewing' }).expect(204);
    await support.client.post(url).send({ status: 'resolved' }).expect(403);
  });
});

describe('people', () => {
  it('lists, searches, filters and sorts', async () => {
    await User.collection.updateOne({ email: 'ravi@example.com' }, { $set: { createdAt: ago(40) } });
    await Post.create({ authorId: ravi.id, text: 'One' });
    const names = async (query) => (await get(`/users?${query}`)).data.map(({ name }) => name);
    expect(await names('sort=oldest')).toEqual(['Ravi Teja', 'Big Boss']);
    expect(await names('q=ravi@exam')).toEqual(['Ravi Teja']);
    expect(await names('role=super_admin')).toEqual(['Big Boss']);
    expect(await names('verified=yes')).toEqual([]);
    expect(await names(`joinedTo=${dayInTenali(ago(20))}`)).toEqual(['Ravi Teja']);
    const [row] = (await get('/users?q=ravi')).data;
    expect(row).toMatchObject({ email: 'ravi@example.com', postCount: 1, status: 'active' });
    expect(JSON.stringify(row)).not.toMatch(/hash|googleId|token/i);
  });

  it('suspends at once, everywhere, and lets the person back', async () => {
    const kiran = await signUp('Kiran Kumar');
    const login = () =>
      browser().post(`${V1}/auth/login`).send({ email: kiran.email, password: RAVI.password });
    await boss.client.post(`${API}/users/${kiran.id}/suspend`).send({}).expect(400);
    await boss.client.post(`${API}/users/${kiran.id}/suspend`).send({ reason: 'Spam posts' }).expect(204);
    await kiran.client.get(`${V1}/home`).expect(401);
    const refused = await login().expect(403);
    expect(refused.body.error.message).toMatch(/suspended/);
    // Someone guessing learns nothing about it.
    await browser()
      .post(`${V1}/auth/login`)
      .send({ email: kiran.email, password: 'wrong wrong' })
      .expect(401);
    expect((await get(`/users/${kiran.id}`)).data.suspension).toMatchObject({ reason: 'Spam posts' });
    await boss.client.post(`${API}/users/${kiran.id}/reactivate`).expect(204);
    await login().expect(200);
  });

  it('deletes someone with everything they published, and corrects the counts they leave', async () => {
    const post = await Post.create({ authorId: boss.id, text: 'Mine', commentCount: 1, likeCount: 1 });
    await ravi.client.put(`${V1}/posts/${post.id}/like`).expect(200);
    await Comment.create({ authorId: ravi.id, postId: post.id, text: 'Hi' });
    await Place.create({ ...FORMS.businesses, ownerId: ravi.id, type: 'business' });
    const url = `${API}/users/${ravi.id}`;
    await boss.client.delete(url).send({ email: 'other@example.com', note: 'Asked us' }).expect(400);
    await (
      await memberAs({ role: 'admin' })
    ).client
      .delete(url)
      .send({ email: 'ravi@example.com', note: 'x y z' })
      .expect(403);
    await boss.client.delete(url).send({ email: 'ravi@example.com', note: 'Asked us' }).expect(204);
    expect(await User.exists({ _id: ravi.id })).toBeNull();
    expect(await Place.countDocuments()).toBe(0);
    expect(await Post.findById(post.id).lean()).toMatchObject({ likeCount: 0, commentCount: 0 });
    await ravi.client.get(`${V1}/home`).expect(401);
    expect(await AuditLog.findOne({ action: 'user.delete' }).lean()).toMatchObject({
      targetName: 'Ravi Teja',
      note: 'Asked us',
    });
  });
});

describe('numbers', () => {
  const card = (body, key) => body.data.cards.find((c) => c.key === key);

  it('match the records, and compare with the days before', async () => {
    const posted = (days) => ({ authorId: ravi.id, text: 'x', createdAt: ago(days) });
    await Post.create([posted(0), posted(1), posted(8), posted(40)]);
    await Place.create({ ...FORMS.hotels, ownerId: ravi.id, type: 'hotel' });
    const week = await get('/overview?range=7d');
    expect(card(week, 'users')).toMatchObject({ value: 2, added: 2 });
    expect(card(week, 'community')).toMatchObject({ value: 4, added: 2, previous: 1 });
    expect(card(week, 'hotels')).toMatchObject({ value: 1, added: 1, previous: 0 });
    expect(card(week, 'pending').value).toBe(1);
    expect(card(await get('/overview?range=today'), 'community').added).toBe(1);
    const from = dayInTenali(ago(41));
    const custom = await get(`/overview?range=custom&from=${from}&to=${dayInTenali(ago(39))}`);
    expect(card(custom, 'community').added).toBe(1);
    await boss.client.get(`${API}/overview?range=custom&from=2026-02-01&to=2026-01-01`).expect(400);
    await boss.client.get(`${API}/overview?range=custom&from=2020-01-01&to=2026-01-01`).expect(400);
  });

  it('count active people once a day, keep online apart, and never compare with days nobody counted', async () => {
    const today = dayInTenali(new Date());
    await ravi.client.get(`${V1}/home`).expect(200);
    await ravi.client.get(`${V1}/home`).expect(200);
    await vi.waitFor(async () =>
      expect(await ActiveDay.countDocuments({ day: today, userId: ravi.id })).toBe(1),
    );
    await User.updateOne({ _id: ravi.id }, { lastActiveAt: ago(0.1) });
    await vi.waitFor(async () => {
      const body = await get('/overview?range=7d');
      expect(card(body, 'activeToday')).toMatchObject({ value: 2, online: 1, previous: null });
      expect(card(body, 'mau')).toMatchObject({ value: 2, previous: null });
      expect(body.data.trackedSince).toBe(today);
    });
  });

  it('chart what is known, and say from when', async () => {
    await ravi.client.get(`${V1}/listings?type=bike`).expect(200);
    await ravi.client.get(`${V1}/search?q=private words`).expect(200);
    const shop = await Place.create({
      ...FORMS.businesses,
      ownerId: ravi.id,
      type: 'business',
      status: 'approved',
    });
    await ravi.client.get(`${V1}/places/${shop.id}`).expect(200);
    await ravi.client.get(`${V1}/places/${'0'.repeat(24)}`).expect(404);
    await vi.waitFor(async () => expect(await DayCount.countDocuments()).toBe(3));
    expect(JSON.stringify(await DayCount.find().lean())).not.toContain('private');
    const { data } = await get('/analytics?range=7d');
    expect(data.labels).toHaveLength(7);
    expect(data.series.registrations.at(-1)).toBe(2);
    expect(data.series.searches).toEqual([null, null, null, null, null, null, 1]);
    expect(data.rankings.features).toEqual([{ module: 'bikes', count: 1 }]);
    expect(data.rankings.businesses).toMatchObject([{ name: 'Meena Tailors', count: 1 }]);
    const csv = (await boss.client.get(`${API}/analytics/export?range=7d`).expect(200)).text;
    expect(csv.trim().split('\r\n')).toHaveLength(8);
  });

  it('show each role only its own', async () => {
    const support = await memberAs({ role: 'support' });
    const keys = (await get('/overview', support)).data.cards.map((c) => c.key);
    expect(keys).toContain('users');
    expect(keys).not.toContain('hotels');
  });
});

describe('announcements', () => {
  const create = (audience, who = boss) =>
    who.client
      .post(`${API}/announcements`)
      .send({ title: 'Water cut', body: 'No water on Sunday', audience });

  it('reach the chosen people once, count who read them, and can be withdrawn', async () => {
    await memberAs({ status: 'suspended', locality: 'Kothapet' });
    const { id } = (await create({ kind: 'locality', locality: 'Kothapet' }).expect(201)).body.data;
    expect(await Notification.countDocuments()).toBe(0); // a draft reaches nobody
    const send = () => boss.client.post(`${API}/announcements/${id}/send`);
    const both = await Promise.all([send(), send()]);
    expect(both.map(({ status }) => status).sort()).toEqual([202, 409]);
    await createBroadcaster().run();
    const news = (await ravi.client.get(`${V1}/notifications`)).body.data;
    expect(news).toMatchObject([
      { type: 'announcement', title: 'Water cut', message: 'No water on Sunday', isNew: true },
    ]);
    expect((await boss.client.get(`${V1}/notifications`)).body.data).toEqual([]);
    await ravi.client.post(`${V1}/notifications/read`).send({ until: news[0].at }).expect(204);
    expect((await get('/announcements')).data[0]).toMatchObject({ status: 'sent', recipients: 1, read: 1 });
    await boss.client.post(`${API}/announcements/${id}/withdraw`).expect(200);
    expect((await ravi.client.get(`${V1}/notifications`)).body.data).toEqual([]);
  });

  it('cannot be sent without permission, or more than a few times a day', async () => {
    const moderator = await memberAs({ role: 'moderator' });
    await create({ kind: 'everyone' }, moderator).expect(403);
    const statuses = [];
    for (let i = 0; i < 6; i += 1) {
      const { id } = (await create({ kind: 'people', userIds: [ravi.id] })).body.data;
      // Two administrators, so this is the daily limit and not one person's.
      const who = i % 2 ? boss : await memberAs({ role: 'super_admin' });
      statuses.push((await who.client.post(`${API}/announcements/${id}/send`)).status);
    }
    expect(statuses).toEqual([202, 202, 202, 202, 202, 429]);
  });
});

describe('settings', () => {
  const change = (body, who = boss) => who.client.patch(`${API}/settings`).send(body);

  it('leave protected ones to Super Admins', async () => {
    const admin = await memberAs({ role: 'admin' });
    await change({ uploads: false }, admin).expect(403); // may look, not change
    await change({ registration: 'no' }).expect(400);
    await change({ mongoUri: 'x' }).expect(400);
    const { body } = await admin.client.get(`${API}/settings`).expect(200);
    expect(body.data).toMatchObject({ mayUpdate: false, mayUpdateProtected: false });
    expect(JSON.stringify(body)).not.toMatch(/secret|mongodb|apiKey/i);
  });

  it('close registration, uploads and a feature', async () => {
    await change({ registration: false, uploads: false, features: { bikes: false } }).expect(200);
    await browser()
      .post(`${V1}/auth/register`)
      .send({ ...RAVI, email: 'n@example.com' })
      .expect(403);
    await ravi.client.post(`${V1}/uploads/sign`).send({ purpose: 'post' }).expect(503);
    await ravi.client.get(`${V1}/listings?type=bike`).expect(403);
    await ravi.client
      .post(`${V1}/listings`)
      .send({ ...FORMS.bikes, type: 'bike' })
      .expect(403);
    await ravi.client.get(`${V1}/listings?type=car`).expect(200);
    expect((await browser().get(`${V1}/auth/options`)).body.data).toMatchObject({
      registration: false,
      uploads: false,
      switchedOff: ['bikes'],
    });
    await boss.client.get(`${API}/content/bikes`).expect(200);
  });

  it('shut members out during maintenance, not staff', async () => {
    await change({ maintenance: true, maintenanceMessage: 'Back at 6 PM' }).expect(200);
    const refused = await ravi.client.get(`${V1}/home`).expect(503);
    expect(refused.body.error).toMatchObject({ code: 'maintenance', message: 'Back at 6 PM' });
    await boss.client.get(`${V1}/home`).expect(200);
    await change({ maintenance: false }).expect(200);
    await ravi.client.get(`${V1}/home`).expect(200);
  });
});

describe('one’s own account', () => {
  it('changes the password only with the old one, and signs other devices out', async () => {
    const kiran = await signUp('Kiran Kumar');
    const laptop = browser();
    const login = (client, password) =>
      client.post(`${V1}/auth/login`).send({ email: kiran.email, password });
    await login(laptop, RAVI.password).expect(200);
    const change = (password) =>
      kiran.client.post(`${V1}/auth/password`).send({ password, newPassword: 'brand new words' });
    await change('not it at all').expect(400);
    await change(RAVI.password).expect(204);
    await laptop.get(`${V1}/home`).expect(401);
    await kiran.client.get(`${V1}/home`).expect(200);
    await login(browser(), RAVI.password).expect(401);
    await login(browser(), 'brand new words').expect(200);
    const { data } = (await kiran.client.get(`${V1}/auth/sessions`)).body;
    expect(data).toHaveLength(2);
    expect(JSON.stringify(data)).not.toMatch(/token/i);
    await kiran.client.post(`${V1}/auth/sessions/end-others`).expect(204);
    expect((await kiran.client.get(`${V1}/auth/sessions`)).body.data).toHaveLength(1);
  });
});

describe('events and promotions', () => {
  const day = (n) => dayInTenali(new Date(Date.now() + n * DAY));
  const base = () => ({
    ownerId: ravi.id,
    status: 'approved',
    startsAt: ago(2),
    endsAt: new Date(Date.now() + 5 * DAY),
    photoIds: ['p'],
  });
  const event = (name, extra) =>
    Event.create({ ...base(), name, venue: 'Park', locality: 'Kothapet', ...extra });
  const promotion = (title, extra) =>
    Promotion.create({ ...base(), title, subtitle: 'Text', placement: 'offer', sponsored: true, ...extra });
  const names = async (query, who) => (await get(`/promotions?${query}`, who)).data.map(({ name }) => name);
  const CAROUSEL = { isFeatured: true, carouselPriority: 50, carouselFrom: null, carouselUntil: null };
  const carousel = (who, module, id, body) =>
    who.client.put(`${API}/content/${module}/${id}/carousel`).send({ ...CAROUSEL, ...body });

  it('shows all three in one list, and each tab only what belongs there', async () => {
    await event('Fair');
    await promotion('Combo');
    await promotion('Silks', { placement: 'banner', isFeatured: true });
    await event('Waiting fair', { status: 'pending' });
    await event('Old fair', { endsAt: ago(1) });
    expect((await names('tab=all')).sort()).toEqual(['Combo', 'Fair', 'Old fair', 'Silks', 'Waiting fair']);
    expect((await names('tab=events')).sort()).toEqual(['Fair', 'Old fair', 'Waiting fair']);
    expect(await names('tab=offers')).toEqual(['Combo']);
    expect(await names('tab=ads')).toEqual(['Silks']);
    expect(await names('tab=pending')).toEqual(['Waiting fair']);
    expect(await names('tab=featured')).toEqual(['Silks']);
    expect(await names('tab=expired')).toEqual(['Old fair']);
    expect((await names(`q=fair&owner=${ravi.id}&sort=oldest`))[0]).toBe('Fair');
    await boss.client.get(`${API}/promotions?tab=nope`).expect(400);
  });

  it('goes through both kinds page by page, without gaps or repeats', async () => {
    for (let i = 0; i < 13; i += 1) await Promise.all([event(`Event ${i}`), promotion(`Offer ${i}`)]);
    const [one, two] = [await get('/promotions?page=1'), await get('/promotions?page=2')];
    expect([one.data.length, two.data.length]).toEqual([20, 6]);
    expect([one.meta, two.meta]).toMatchObject([
      { hasMore: true, total: 26 },
      { hasMore: false, total: 26 },
    ]);
    expect(new Set([...one.data, ...two.data].map(({ id }) => id)).size).toBe(26);
  });

  it('features, ranks and dates what Home shows, and writes it down', async () => {
    const [fair, combo] = [await event('Fair'), await promotion('Combo')];
    const { updatedAt } = fair;
    await carousel(boss, 'events', fair.id, { carouselFrom: day(0), carouselUntil: day(3) }).expect(204);
    await carousel(boss, 'offers', combo.id, { isFeatured: false, carouselPriority: 9 }).expect(204);
    await carousel(boss, 'events', fair.id, { isFeatured: false }).expect(204);
    const kept = await Event.findById(fair.id);
    expect(kept).toMatchObject({ status: 'approved', isFeatured: false, carouselPriority: 50, updatedAt });
    const log = await AuditLog.find({ targetKind: { $in: ['event', 'promotion'] } })
      .sort({ _id: 1 })
      .lean();
    expect(log.map(({ action, targetName }) => [action, targetName])).toEqual([
      ['content.feature', 'Fair'],
      ['content.carousel', 'Combo'],
      ['content.unfeature', 'Fair'],
    ]);
  });

  it('refuses what makes no sense, and anyone who may not approve', async () => {
    const fair = await event('Fair');
    await carousel(boss, 'events', fair.id, { carouselPriority: 101 }).expect(400);
    await carousel(boss, 'events', fair.id, { carouselFrom: day(3), carouselUntil: day(1) }).expect(400);
    const place = await Place.create({ ...FORMS.businesses, ownerId: ravi.id, type: 'business' });
    await carousel(boss, 'businesses', place.id, {}).expect(400);
    const support = await memberAs({ role: 'support' });
    await carousel(support, 'events', fair.id, {}).expect(403);
    await carousel(ravi, 'events', fair.id, {}).expect(403);
    await support.client.get(`${API}/promotions`).expect(403);
    expect((await Event.findById(fair.id)).isFeatured).toBe(false);
  });

  it('adds an advertisement for someone without a business, which waits for approval', async () => {
    const item = {
      placement: 'banner',
      title: 'New silks',
      subtitle: 'On Main Road',
      businessName: 'Silk House',
      link: 'https://example.com',
      startsAt: day(0),
      endsAt: day(5),
      photoIds: [],
    };
    const made = await boss.client.post(`${API}/content/offers`).send({ ownerId: ravi.id, item }).expect(201);
    const { data } = await get(`/content/offers/${made.body.data.id}`);
    expect(data).toMatchObject({ status: 'pending', placement: 'banner' });
    expect(data.fields).toMatchObject({ businessName: 'Silk House', link: 'https://example.com' });
  });
});
