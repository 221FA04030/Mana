import mongoose from 'mongoose';
import { afterAll, beforeAll, describe, expect, inject, it, vi } from 'vitest';
import { browser } from '../../test/helpers.js';
import { connect } from '../../src/db/connect.js';
import { hashPassword } from '../../src/modules/auth/password.js';
import { eventBody } from '../../src/modules/events/event.schema.js';
import { jobBody } from '../../src/modules/jobs/job.schema.js';
import { listingBody } from '../../src/modules/listings/listing.schema.js';
import { Place } from '../../src/modules/places/place.model.js';
import { placeBody } from '../../src/modules/places/place.schema.js';
import { Post } from '../../src/modules/posts/post.model.js';
import { PostLike } from '../../src/modules/posts/postLike.model.js';
import { stallBody } from '../../src/modules/streetfood/streetFood.schema.js';
import { ownsPhoto } from '../../src/modules/uploads/cloudinary.js';
import { dayInTenali } from '../../src/utils/tenaliTime.js';
import { User } from '../../src/modules/users/user.model.js';
import { buildDemo, idOf } from './build.js';
import { clearDemo } from './clear.js';
import { LOGINS, PEOPLE } from './content/people.js';
import { assertDemoDatabase, DEMO_DATABASE } from './database.js';
import { SOURCES } from './photoSources.js';
import { seedDemo } from './seed.js';

const PASSWORD = 'only for this test';
const CALLABLE = '9876543210'; // the forms refuse the demo's undiallable numbers, on purpose
const PURPOSES = {
  places: 'place',
  listings: 'listing',
  events: 'event',
  promotions: 'promotion',
  streetfoodlistings: 'stall',
};
const NOT_IN_FORMS = ['_id', 'ownerId', 'status', 'reviewNote', 'isSample', 'createdAt', 'updatedAt'];
const RATING = ['ratingAverage', 'ratingCount'];
const of = (records, name) => records.filter(({ Model }) => Model.collection.name === name).map((r) => r.doc);

/** What the form would send for this record. */
function asForm(doc, leaveOut = []) {
  const skipped = [...NOT_IN_FORMS, ...leaveOut];
  const kept = Object.entries(doc).filter(([key, value]) => !skipped.includes(key) && value !== undefined);
  return { ...Object.fromEntries(kept), phone: CALLABLE };
}

describe('demo content', () => {
  const { records, photos } = buildDemo({ passwordHash: 'x' });

  it('is what people could have entered on the site themselves', () => {
    for (const doc of of(records, 'places')) placeBody.parse(asForm(doc, RATING));
    for (const doc of of(records, 'streetfoodlistings')) stallBody.parse(asForm(doc, RATING));
    for (const doc of of(records, 'jobs')) {
      const deadline = doc.deadline && dayInTenali(doc.deadline);
      jobBody.parse({ ...asForm(doc, ['salaryMonthly']), deadline });
    }
    for (const doc of of(records, 'listings')) listingBody.parse(asForm(doc));
    for (const doc of of(records, 'events').filter(({ endsAt }) => endsAt > new Date())) {
      const { startsAt, endsAt } = doc;
      eventBody.parse({ ...asForm(doc), startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString() });
    }
  });

  it('never repeats a record, a business name or a description', () => {
    const keys = records.map(({ Model, key }) => `${Model.collection.name} ${JSON.stringify(key)}`);
    expect(new Set(keys).size).toBe(keys.length);
    const fields = [
      'places.name',
      'places.description',
      'streetfoodlistings.name',
      'streetfoodlistings.description',
      'jobs.description',
      'events.description',
      'listings.description',
    ];
    for (const path of [...fields, 'posts.text']) {
      const [name, field] = path.split('.');
      const values = of(records, name).map((doc) => doc[field]);
      expect(new Set(values).size, path).toBe(values.length);
    }
  });

  it("keeps each photo in its owner's folder and knows where every photo comes from", () => {
    for (const [name, purpose] of Object.entries(PURPOSES)) {
      for (const { ownerId, photoIds } of of(records, name)) {
        for (const id of photoIds) expect(ownsPhoto(id, purpose, ownerId), id).toBe(true);
      }
    }
    expect(photos.map(({ photo }) => photo).filter((photo) => !SOURCES[photo])).toEqual([]);
  });

  it('gives people with an approved place the owner role', () => {
    const businesses = [...of(records, 'places'), ...of(records, 'streetfoodlistings')];
    const approved = businesses.filter(({ status }) => status === 'approved');
    const owners = new Set(approved.map(({ ownerId }) => String(ownerId)));
    for (const [key, [, role]] of Object.entries(PEOPLE)) {
      if (role !== 'admin') expect(role, key).toBe(owners.has(String(idOf('user', key))) ? 'owner' : 'user');
    }
  });
});

/** The least a tester should find in each part of the site, without an admin approving anything. */
const AT_LEAST = {
  'Community posts': 15,
  'Buy & Sell': 12,
  'Bike rentals': 8,
  'Car rentals': 8,
  'House rentals': 10,
  'Street food': 8,
  Jobs: 8,
  Restaurants: 10,
  Hotels: 8,
  Events: 10,
  'Offers & ads': 10,
  Services: 10,
  'Local businesses': 10,
  'Demo news (as posts)': 8,
  People: 10,
};

describe('how much there is', () => {
  const VISIBLE = [undefined, 'approved', 'active', 'published'];
  const { records } = buildDemo({ passwordHash: 'x' });
  it.each(Object.entries(AT_LEAST))('%s: at least %i that everyone can see', (feature, least) => {
    const seen = records.filter((r) => r.feature === feature && VISIBLE.includes(r.doc.status));
    expect(seen.length).toBeGreaterThanOrEqual(least);
  });

  it('labels every made-up news item, and names a feature for every record', () => {
    const news = records.filter(({ feature }) => feature === 'Demo news (as posts)');
    for (const { doc } of news) expect(doc.text).toMatch(/^DEMO CONTENT, not real news\./);
    expect(records.filter(({ feature }) => !feature)).toEqual([]);
  });
});

describe('seeding the demo database', () => {
  let records;
  beforeAll(async () => {
    records = buildDemo({ passwordHash: await hashPassword(PASSWORD) }).records;
    await connect(inject('mongoUri'), { dbName: DEMO_DATABASE });
  });
  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  const signedIn = async (email) => {
    const client = browser();
    await client.post('/api/v1/auth/login').send({ email, password: PASSWORD }).expect(200);
    return async (path) => (await client.get(`/api/v1${path}`).expect(200)).body;
  };

  it('refuses a database with only real accounts', async () => {
    const real = await User.create({ name: 'Real Person', email: 'real@example.com' });
    await expect(seedDemo(records)).rejects.toThrow('not demo accounts');
    expect(await Place.countDocuments()).toBe(0);
    await User.deleteOne({ _id: real._id });
  });

  it("adds everything once, and leaves other people's records alone when run again", async () => {
    const first = await seedDemo(records);
    for (const [name, { records: total, added }] of Object.entries(first)) expect(added, name).toBe(total);

    const visitor = await User.create({ name: 'Visitor', email: 'visitor@example.com' });
    const own = { type: 'service', name: 'Mine', category: 'Tutor', locality: 'Kothapet' };
    const place = await Place.create({ ...own, ownerId: visitor._id });
    const post = await Post.findOne({ likeCount: { $gt: 0 } });
    await PostLike.create({ postId: post._id, userId: visitor._id });

    const second = await seedDemo(records);
    for (const [name, { added }] of Object.entries(second)) expect(added, name).toBe(0);
    expect(await Place.findById(place._id)).toMatchObject(own);
    expect((await Post.findById(post._id)).likeCount).toBe(post.likeCount + 1);
    await place.deleteOne();
  });

  it('fills every section, pages and filters for someone who signs in', async () => {
    const get = await signedIn(LOGINS.user);
    for (const [name, list] of Object.entries((await get('/home')).data)) {
      expect(list.length, name).toBeGreaterThan(2);
    }
    const LONG = [
      '/listings?type=product&',
      '/places?type=restaurant&',
      '/places?type=business&',
      '/events?',
      '/promotions?',
      '/posts?',
    ];
    for (const path of LONG) {
      expect((await get(path)).meta.hasMore, path).toBe(true);
      expect((await get(`${path}page=2`)).data.length, path).toBeGreaterThan(0);
    }
    expect((await get('/events?price=free')).data.every(({ price }) => price === 0)).toBe(true);
    expect((await get('/search?q=biryani')).data.length).toBeGreaterThan(0);
    expect((await get('/search?q=zzzz')).data).toEqual([]);
    expect((await get('/saved')).data).toHaveLength(10);
    expect((await get('/notifications')).data).toHaveLength(3);
  });

  it('gives the admin something to decide, and a newcomer nothing', async () => {
    const asAdmin = await signedIn(LOGINS.admin);
    expect((await asAdmin('/moderation/summary')).data).toEqual({ reported: 3, waiting: 8 });
    const asNewcomer = await signedIn('newcomer@sample.invalid');
    expect((await asNewcomer('/saved')).data).toEqual([]);
  });

  it('clears the demo records only, and can be filled again', async () => {
    const visitor = await User.findOne({ email: 'visitor@example.com' });
    const theirs = await Post.create({ authorId: visitor._id, text: 'A real post', likeCount: 1 });
    await PostLike.create({ postId: theirs._id, userId: idOf('user', 'teja') });
    const byDemoUser = await Post.create({ authorId: idOf('user', 'user'), text: 'Tried posting' });

    const removed = await clearDemo();
    expect(removed.users).toBe(Object.keys(PEOPLE).length);
    expect(await User.find().distinct('email')).toEqual(['visitor@example.com']);
    expect(await Post.exists({ _id: byDemoUser._id })).toBeNull();
    expect(await Post.find().lean()).toMatchObject([{ text: 'A real post', likeCount: 0 }]);
    for (const name of [
      'places',
      'streetfoodlistings',
      'jobs',
      'listings',
      'events',
      'promotions',
      'comments',
      'postlikes',
      'favourites',
    ]) {
      expect(await mongoose.connection.collection(name).countDocuments(), name).toBe(0);
    }

    // With only a real account left it is not taken for a demo database any more.
    await expect(clearDemo()).rejects.toThrow('not demo accounts');
    await User.deleteMany({});
    await Post.deleteMany({});
    for (const { records: total, added } of Object.values(await seedDemo(records))) expect(added).toBe(total);
  });

  it('refuses any other database, and production', async () => {
    await expect(assertDemoDatabase({ name: 'mana_tenali' })).rejects.toThrow('Refusing');
    vi.stubEnv('NODE_ENV', 'production');
    await expect(seedDemo(records)).rejects.toThrow('never seeded in production');
    await expect(clearDemo()).rejects.toThrow('never seeded in production');
    vi.unstubAllEnvs();
  });
});
