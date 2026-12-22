import { afterEach, describe, expect, it, vi } from 'vitest';
import { browser, signUp, useDatabase, member } from '../../../test/helpers.js';
import { Favourite } from '../favourites/favourite.model.js';
import { Listing } from './listing.model.js';

useDatabase();
afterEach(() => vi.unstubAllGlobals());

const LISTINGS = '/api/v1/listings';
const common = { price: 500, locality: 'Morrispet', phone: '98765 43210' };
const BODIES = {
  product: { ...common, type: 'product', title: 'Teak table', condition: 'good' },
  bike: { ...common, type: 'bike', title: 'Honda Activa' },
  car: { ...common, type: 'car', title: 'Swift', seats: 5, ac: true, driver: 'both' },
  house: { ...common, type: 'house', title: 'Bright flat', kind: 'flat', bedrooms: 2, suits: 'family' },
};
const create = async (client, body = {}) =>
  (
    await client
      .post(LISTINGS)
      .send({ ...BODIES[body.type ?? 'product'], ...body })
      .expect(201)
  ).body.data;
const titles = async (query) =>
  (await (await member()).get(LISTINGS).query(query).expect(200)).body.data.map((l) => l.title ?? l.name);

describe('listings', () => {
  it.each(Object.keys(BODIES))('creates a %s and shows it to everyone without the phone', async (type) => {
    const { client, id } = await signUp();
    const mine = await create(client, BODIES[type]);
    expect(mine).toMatchObject({ type, isMine: true, phone: '+919876543210' });
    await Listing.updateOne({ _id: mine.id }, { status: 'active' }); // bikes and cars wait: see rentals.test.js
    const { body } = await (await member()).get(`${LISTINGS}/${mine.id}`).expect(200);
    expect(body.data).toMatchObject({
      title: BODIES[type].title,
      isMine: false,
      isSaved: false,
      owner: { id, name: 'Ravi Teja' },
    });
    expect(JSON.stringify(body)).not.toContain('9876543210');
    const list = await (await member()).get(LISTINGS).query({ type });
    expect(list.body.data).toHaveLength(1);
    expect(JSON.stringify(list.body)).not.toContain('9876543210');
  });

  it.each([
    ['price', { price: 0 }],
    ['phone', { phone: '12345' }],
    ['condition', { condition: 'broken' }],
    ['title', { title: '' }],
  ])('points at a bad %s', async (field, extra) => {
    const { client } = await signUp();
    const res = await client
      .post(LISTINGS)
      .send({ ...BODIES.product, ...extra })
      .expect(400);
    expect(res.body.error.details[0].field).toBe(field);
  });

  it.each([{ seats: 5 }, { ownerId: '6b2961f6f2ae8d339bbe4474' }, { status: 'active' }])(
    'refuses the extra field %j',
    async (extra) => {
      const { client } = await signUp();
      await client
        .post(LISTINGS)
        .send({ ...BODIES.product, ...extra })
        .expect(400);
    },
  );

  it('filters, searches and sorts', async () => {
    const { client } = await signUp();
    await create(client, { title: 'Teak table', price: 3500, locality: 'Nazirpet' });
    await create(client, { title: 'Steel table', price: 900, condition: 'fair' });
    await create(client, { title: 'Phone (new)', price: 12000, condition: 'new', description: 'With box' });
    await create(client, BODIES.house);
    expect(await titles({ type: 'product', sort: 'price_low' })).toEqual([
      'Steel table',
      'Teak table',
      'Phone (new)',
    ]);
    expect(await titles({ q: 'TABLE teak' })).toEqual(['Teak table']);
    expect(await titles({ q: '(new) box' })).toEqual(['Phone (new)']);
    expect(await titles({ minPrice: 1000, maxPrice: 5000 })).toEqual(['Teak table']);
    expect(await titles({ type: 'product', locality: 'Nazirpet' })).toEqual(['Teak table']);
    expect(await titles({ condition: 'fair' })).toEqual(['Steel table']);
    expect(await titles({ kind: 'flat' })).toEqual(['Bright flat']);
    expect(await titles({ kind: 'hostel' })).toEqual([]);
  });

  it('lets only the owner edit, and clears what they clear', async () => {
    const { client } = await signUp();
    const { client: sita } = await signUp('Sita Devi');
    const { id } = await create(client, { ...BODIES.house, description: 'Sunny', address: '3rd Lane' });
    const { bedrooms, ...withoutBedrooms } = BODIES.house;
    const change = { ...withoutBedrooms, title: 'Single room', kind: 'room', description: '' };
    expect(bedrooms).toBe(2);
    await sita.put(`${LISTINGS}/${id}`).send(change).expect(403);
    const { body } = await client.put(`${LISTINGS}/${id}`).send(change).expect(200);
    expect(body.data).toMatchObject({ title: 'Single room', description: '', address: '' });
    expect(body.data.details).toEqual({ kind: 'room', suits: 'family' });
    await client.put(`${LISTINGS}/${id}`).send(BODIES.bike).expect(400);
  });

  it('closes and reopens', async () => {
    const { client } = await signUp();
    const { id } = await create(client);
    const setStatus = (status) => client.patch(`${LISTINGS}/${id}/status`).send({ status });
    await setStatus('closed').expect(200);
    expect(await titles({})).toEqual([]);
    await (await member()).get(`${LISTINGS}/${id}`).expect(404);
    await client.get(`${LISTINGS}/${id}`).expect(200);
    expect((await client.get(`${LISTINGS}/mine`)).body.data[0].status).toBe('closed');
    await setStatus('active').expect(200);
    expect(await titles({})).toEqual(['Teak table']);
    await Listing.updateOne({ _id: id }, { status: 'hidden' });
    await setStatus('active').expect(403);
  });

  it('gives the phone number only to signed-in people', async () => {
    const { client } = await signUp();
    const { client: sita } = await signUp('Sita Devi');
    const { id } = await create(client);
    await browser().post(`${LISTINGS}/${id}/contact`).expect(401);
    const { body } = await sita.post(`${LISTINGS}/${id}/contact`).expect(200);
    expect(body.data).toEqual({ phone: '+919876543210' });
  });

  it('saves, lists and forgets favourites', async () => {
    const { client } = await signUp();
    const { client: sita } = await signUp('Sita Devi');
    const { id } = await create(client);
    const saved = async () => (await sita.get('/api/v1/saved').expect(200)).body.data.map((l) => l.id);
    await sita.put(`/api/v1/saved/listing/${id}`).expect(200);
    await sita.put(`/api/v1/saved/listing/${id}`).expect(200);
    expect(await saved()).toEqual([id]);
    expect((await sita.get(`${LISTINGS}/${id}`)).body.data.isSaved).toBe(true);
    await sita.delete(`/api/v1/saved/listing/${id}`).expect(200);
    expect(await saved()).toEqual([]);
    await browser().get('/api/v1/saved').expect(401);
  });

  it('deletes a listing with its photos and favourites', async () => {
    const { client, id: userId } = await signUp();
    const { client: sita } = await signUp('Sita Devi');
    const { id } = await create(client, {
      photoIds: [`mana/listing/${userId}/a`, `mana/listing/${userId}/b`],
    });
    await sita.put(`/api/v1/saved/listing/${id}`);
    await sita.delete(`${LISTINGS}/${id}`).expect(403);
    const cloud = vi.fn(async () => new Response('{}'));
    vi.stubGlobal('fetch', cloud);
    await client.delete(`${LISTINGS}/${id}`).expect(204);
    expect(cloud).toHaveBeenCalledTimes(2);
    expect(await Favourite.countDocuments()).toBe(0);
  });
});
