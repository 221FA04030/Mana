import { afterEach, describe, expect, it, vi } from 'vitest';
import { browser, signUp, useDatabase } from '../../../test/helpers.js';
import { User } from '../users/user.model.js';
import { Place } from './place.model.js';

useDatabase();
afterEach(() => vi.unstubAllGlobals());

const PLACES = '/api/v1/places';
const common = { name: 'Sai Spice', category: 'Andhra Dining', locality: 'Bose Road', address: 'Bose Rd' };
const BODIES = {
  'street-food': { ...common, type: 'street-food', knownFor: 'Punugulu' },
  restaurant: { ...common, type: 'restaurant', knownFor: 'Biryani', phone: '08644 223344' },
  hotel: { ...common, type: 'hotel', priceFrom: 900, priceTo: 1500 },
  service: { ...common, type: 'service', address: '', phone: '98765 43210' },
  business: { ...common, type: 'business', phone: '' },
};
const create = async (client, type = 'restaurant', extra = {}) =>
  (
    await client
      .post(PLACES)
      .send({ ...BODIES[type], ...extra })
      .expect(201)
  ).body.data;

async function signUpAdmin() {
  const admin = await signUp('Admin One');
  await User.updateOne({ _id: admin.id }, { role: 'admin' });
  return admin.client;
}
const review = (client, place, decision, note) =>
  client.patch(`${PLACES}/${place.id}/review`).send({ decision, note, version: place.review.version });
const names = async (query = {}) =>
  (await browser().get(PLACES).query(query).expect(200)).body.data.map((p) => p.name);

describe('places', () => {
  it.each(Object.keys(BODIES))('keeps a new %s hidden until an admin approves it', async (type) => {
    const { client } = await signUp();
    const admin = await signUpAdmin();
    const place = await create(client, type);
    expect(place).toMatchObject({ type, isMine: true, review: { status: 'pending' } });
    await browser().get(`${PLACES}/${place.id}`).expect(404);
    expect(await names()).toEqual([]);
    expect((await admin.get(`${PLACES}/waiting`).expect(200)).body.data).toHaveLength(1);

    await review(admin, place, 'approved').expect(200);
    const { body } = await browser().get(`${PLACES}/${place.id}`).expect(200);
    expect(body.data).toMatchObject({ name: 'Sai Spice', isMine: false, review: null, rating: null });
    expect(await names({ type })).toEqual(['Sai Spice']);
    expect((await admin.get(`${PLACES}/waiting`)).body.data).toEqual([]);
  });

  it('stores a landline, and says null for what nobody gave', async () => {
    const { client } = await signUp();
    expect(await create(client)).toMatchObject({ phone: '+918644223344', hours: null, description: null });
    expect((await create(client, 'business')).phone).toBeNull();
  });

  it('lets only admins review', async () => {
    const { client } = await signUp();
    const place = await create(client);
    await client.get(`${PLACES}/waiting`).expect(403);
    await browser().get(`${PLACES}/waiting`).expect(401);
    await review(client, place, 'approved').expect(403);
  });

  it('needs a reason to send a place back, and shows it to the owner', async () => {
    const { client } = await signUp();
    const admin = await signUpAdmin();
    const place = await create(client);
    await review(admin, place, 'rejected').expect(400);
    await review(admin, place, 'rejected', 'Add the full address').expect(200);
    const mine = (await client.get(`${PLACES}/${place.id}`)).body.data;
    expect(mine.review).toMatchObject({ status: 'rejected', note: 'Add the full address' });
  });

  it('refuses to approve a version the admin has not seen', async () => {
    const { client } = await signUp();
    const admin = await signUpAdmin();
    const place = await create(client);
    await client
      .put(`${PLACES}/${place.id}`)
      .send({ ...BODIES.restaurant, name: 'Changed' })
      .expect(200);
    await review(admin, place, 'approved').expect(409);
    expect(await names()).toEqual([]);
  });

  it('sends an edited place back to review, and clears what the owner clears', async () => {
    const { client } = await signUp();
    const { client: sita } = await signUp('Sita Devi');
    const admin = await signUpAdmin();
    const place = await create(client);
    await review(admin, place, 'approved').expect(200);
    const change = { ...BODIES.restaurant, phone: '', knownFor: '' };
    await sita.put(`${PLACES}/${place.id}`).send(change).expect(403);
    const { body } = await client.put(`${PLACES}/${place.id}`).send(change).expect(200);
    expect(body.data).toMatchObject({ phone: null, knownFor: null, review: { status: 'pending' } });
    expect(await names()).toEqual([]);
    await client.put(`${PLACES}/${place.id}`).send(BODIES.hotel).expect(400);
  });

  it.each([
    ['phone', 'service', { phone: '' }],
    ['address', 'restaurant', { address: '' }],
    ['priceTo', 'hotel', { priceTo: 100 }],
    ['category', 'business', { category: '' }],
  ])('points at a bad %s', async (field, type, extra) => {
    const { client } = await signUp();
    const res = await client
      .post(PLACES)
      .send({ ...BODIES[type], ...extra })
      .expect(400);
    expect(res.body.error.details[0].field).toBe(field);
  });

  it.each([{ ratingAverage: 5 }, { status: 'approved' }, { priceFrom: 10 }])('refuses %j', async (extra) => {
    const { client } = await signUp();
    await client
      .post(PLACES)
      .send({ ...BODIES.restaurant, ...extra })
      .expect(400);
  });

  it('searches and filters', async () => {
    const { id } = await signUp();
    const row = { ...common, ownerId: id, status: 'approved', type: 'restaurant' };
    await Place.insertMany([
      { ...row, name: 'Spice Garden', knownFor: 'Biryani' },
      { ...row, name: 'Dosa Corner', locality: 'Kothapet' },
      { ...row, name: 'Ravi Lodge', type: 'hotel', category: 'Lodge' },
    ]);
    expect(await names({ q: 'BIRYANI spice' })).toEqual(['Spice Garden']);
    expect(await names({ q: '(' })).toEqual([]);
    expect(await names({ type: 'hotel' })).toEqual(['Ravi Lodge']);
    expect(await names({ locality: 'Kothapet' })).toEqual(['Dosa Corner']);
  });

  it('deletes a place with its photos', async () => {
    const { client, id: userId } = await signUp();
    const { client: sita } = await signUp('Sita Devi');
    const place = await create(client, 'business', { photoIds: [`mana/place/${userId}/a`] });
    await sita.delete(`${PLACES}/${place.id}`).expect(403);
    const cloud = vi.fn(async () => new Response('{}'));
    vi.stubGlobal('fetch', cloud);
    await client.delete(`${PLACES}/${place.id}`).expect(204);
    expect(cloud).toHaveBeenCalledTimes(1);
    expect(await Place.countDocuments()).toBe(0);
  });
});
