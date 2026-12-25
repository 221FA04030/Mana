import mongoose from 'mongoose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { member, signUp, signUpAdmin, useDatabase } from '../../../test/helpers.js';
import { count } from '../analytics/track.js';
import { DayCount } from '../analytics/analytics.model.js';
import { Favourite } from '../favourites/favourite.model.js';
import { Place } from '../places/place.model.js';
import { Promotion } from '../promotions/promotion.model.js';
import { categoryOf, moveOldStalls, toItems } from './moveOldStalls.js';
import { StreetFoodListing } from './streetFood.model.js';

useDatabase();
afterEach(() => vi.unstubAllGlobals());
const FOOD = '/api/v1/street-food';
const BODY = {
  name: 'Chowk Pani Puri',
  vendorName: 'Raju',
  category: 'pani_puri',
  items: [{ name: 'Pani puri', price: 20 }, { name: 'Dahi puri', price: 40 }, { name: 'Sev' }],
  locality: 'Gandhi Chowk',
  address: 'Beside the flower stalls',
  phone: '9876543210',
  hours: '4 PM to 10 PM',
};
const create = async (client, extra = {}) =>
  (
    await client
      .post(FOOD)
      .send({ ...BODY, ...extra })
      .expect(201)
  ).body.data;
const names = async (query = {}) =>
  (await (await member()).get(FOOD).query(query).expect(200)).body.data.map(({ name }) => name);

describe('street food', () => {
  it('waits for an admin, and takes the price range from the menu', async () => {
    const { client } = await signUp();
    const stall = await create(client);
    expect(stall).toMatchObject({
      isMine: true,
      priceFrom: 20,
      priceTo: 40,
      items: [{ price: 20 }, { price: 40 }, { name: 'Sev', price: null }],
      rating: null,
      review: { status: 'pending' },
    });
    expect(await names()).toEqual([]);
    const { version } = stall.review;
    const admin = await signUpAdmin();
    await admin.patch(`${FOOD}/${stall.id}/review`).send({ decision: 'approved', version }).expect(200);
    const [card] = (await (await member()).get(FOOD)).body.data;
    expect(card).toMatchObject({ name: BODY.name, dishes: ['Pani puri', 'Dahi puri', 'Sev'] });
  });

  it('is not a type of place any more', async () => {
    const { client } = await signUp();
    const old = {
      type: 'street-food',
      name: 'Old',
      category: 'Chaat',
      locality: 'Kothapet',
      address: 'Road',
    };
    await client.post('/api/v1/places').send(old).expect(400);
  });

  it.each([
    ['name', { name: '' }],
    ['category', { category: 'Chaat' }],
    ['items.0.name', { items: [{ name: '', price: 5 }] }],
    ['items.0.price', { items: [{ name: 'Tea', price: 0 }] }],
    ['priceTo', { items: [], priceFrom: 50, priceTo: 20 }],
    ['address', { address: '' }],
  ])('points at a bad %s', async (field, extra) => {
    const { client } = await signUp();
    const res = await client
      .post(FOOD)
      .send({ ...BODY, ...extra })
      .expect(400);
    expect(res.body.error.details[0].field).toBe(field);
    await client
      .post(FOOD)
      .send({ ...BODY, ratingAverage: 5 })
      .expect(400);
  });

  it('is changed and deleted by its owner only, and not added twice', async () => {
    const { client, id: userId } = await signUp();
    const { client: sita } = await signUp('Sita Devi');
    const stall = await create(client, { photoIds: [`mana/stall/${userId}/a`] });
    await client.post(FOOD).send(BODY).expect(409);
    await sita.put(`${FOOD}/${stall.id}`).send(BODY).expect(403);
    await sita.delete(`${FOOD}/${stall.id}`).expect(403);
    await StreetFoodListing.updateMany({}, { status: 'approved' });
    const change = { ...BODY, items: [], priceFrom: 15, photoIds: [`mana/stall/${userId}/a`] };
    const { body } = await client.put(`${FOOD}/${stall.id}`).send(change).expect(200);
    expect(body.data).toMatchObject({
      items: [],
      priceFrom: 15,
      priceTo: null,
      review: { status: 'pending' },
    });
    const cloud = vi.fn(async () => new Response('{}'));
    vi.stubGlobal('fetch', cloud);
    await client.delete(`${FOOD}/${stall.id}`).expect(204);
    expect(cloud).toHaveBeenCalledTimes(1);
    expect(await StreetFoodListing.countDocuments()).toBe(0);
  });

  it('searches, filters and sorts, and knows what is popular', async () => {
    const { id: ownerId } = await signUp();
    const row = { ...BODY, ownerId, phone: undefined, status: 'approved', priceFrom: 20 };
    const [puri, tea] = await StreetFoodListing.insertMany([
      row,
      { ...row, name: 'Irani Chai', category: 'tea_coffee', items: [{ name: 'Osmania' }], locality: 'Kothapet', priceFrom: 10 }, // prettier-ignore
      { ...row, name: 'Unpriced', priceFrom: undefined, locality: 'Kothapet' },
    ]);
    expect(await names({ q: 'osmania' })).toEqual(['Irani Chai']);
    expect(await names({ q: 'pani puri', category: 'pani_puri', maxPrice: 20 })).toEqual([puri.name]);
    expect(await names({ category: 'tea_coffee' })).toEqual(['Irani Chai']);
    expect(await names({ sort: 'price_low' })).toEqual(['Irani Chai', puri.name]);
    expect((await names({ locality: 'Kothapet' })).sort()).toEqual(['Irani Chai', 'Unpriced']);

    const popular = async () =>
      (await (await member()).get(`${FOOD}/popular`).expect(200)).body.data.map(({ name }) => name);
    expect(await popular()).toEqual([]);
    await count('view', `stall:${puri._id}`);
    await count('view', `stall:${tea._id}`);
    await count('view', `stall:${tea._id}`);
    expect(await popular()).toEqual(['Irani Chai', puri.name]);
    const { body } = await (await member()).get(`${FOOD}/popular?page=1`).expect(200);
    expect(body.meta).toEqual({ page: 1, hasMore: false });
  });
});

describe('moving the old street food', () => {
  it('reads old menus and kinds', () => {
    expect(toItems('Egg biryani ₹80\nIdli, four Rs. 1,030/-\n\nLemon tea', 'Punugulu')).toEqual([
      { name: 'Punugulu' },
      { name: 'Egg biryani', price: 80 },
      { name: 'Idli, four', price: 1030 },
      { name: 'Lemon tea' },
    ]);
    expect(toItems('Mirchi bajji ₹15', 'mirchi bajji')).toHaveLength(1);
    expect(toItems()).toEqual([]);
    expect(categoryOf('Chaat', 'Pani puri')).toBe('chaat_snacks');
    expect(categoryOf('Fast food', 'Steamed momos')).toBe('momos');
    expect(categoryOf('Something')).toBe('other');
  });

  it('keeps ids, dates, saves, offers, views and the originals, and runs once', async () => {
    const { id, client } = await signUp();
    const [userId, _id] = [id, new mongoose.Types.ObjectId()].map((one) => new mongoose.Types.ObjectId(one));
    const at = new Date('2026-01-02T03:04:05Z');
    const place = {
      _id,
      ownerId: userId,
      type: 'street-food',
      name: 'Babai Tiffins',
      category: 'Tiffins',
      menu: 'Punugulu ₹30',
      priceFrom: 30,
      locality: 'Kothapet',
      address: 'Guntur Rd',
      ratingCount: 0,
      photoIds: [`mana/place/${id}/a`],
      status: 'approved',
      createdAt: at,
      updatedAt: at,
    };
    await Place.collection.insertOne(place);
    await Favourite.create({ userId, kind: 'place', targetId: _id });
    await count('view', `place:${_id}`);
    await Promotion.collection.insertOne({ targetType: 'place', targetId: _id });

    expect(await moveOldStalls()).toBe(1);
    expect(await moveOldStalls()).toBe(0);
    expect(await Place.countDocuments()).toBe(0);
    const archived = mongoose.connection.collection('places_moved_to_street_food');
    expect(await archived.findOne({ _id })).toEqual(place);
    const stall = await StreetFoodListing.findById(_id);
    expect(stall).toMatchObject({ category: 'tiffins', status: 'approved', createdAt: at });
    await stall.validate();
    expect((await client.get('/api/v1/saved')).body.data).toMatchObject([{ kind: 'stall', id: String(_id) }]);
    expect(await DayCount.countDocuments({ key: `stall:${_id}` })).toBe(1);
    expect(await Promotion.countDocuments({ targetType: 'stall' })).toBe(1);

    // Its photos are still in the old folder, and may stay when it is edited.
    const edit = { ...BODY, photoIds: place.photoIds };
    await client.put(`${FOOD}/${_id}`).send(edit).expect(200);
    await archived.deleteMany({});
  });
});
