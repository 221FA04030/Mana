import { describe, expect, it } from 'vitest';
import { member, memberAs, signUp, signUpAdmin, useDatabase } from '../../../test/helpers.js';
import { Broadcast } from '../notifications/broadcast.model.js';
import { Notification } from '../notifications/notification.model.js';
import { Role } from '../access/role.model.js';
import { Setting } from '../settings/settings.model.js';
import { Bike, Listing } from './listing.model.js';

useDatabase();
const LISTINGS = '/api/v1/listings';
const common = { price: 500, locality: 'Morrispet', phone: '98765 43210' };
const BIKE = { ...common, type: 'bike', title: 'Honda Activa', brand: 'Honda', kind: 'scooter' };
const CAR = {
  ...common,
  type: 'car',
  title: 'Swift',
  price: 1500,
  seats: 5,
  driver: 'both',
  kind: 'hatchback',
};

const send = async (client, body) => (await client.post(LISTINGS).send(body).expect(201)).body.data;
const get = async (client, path) => (await client.get(`${LISTINGS}${path}`).expect(200)).body.data;
const names = async (client, path) => (await get(client, path)).map((item) => item.name);
const ADMIN = '/api/v1/admin';
const MODULE = { bike: 'bikes', car: 'cars', product: 'marketplace' };
const pageOf = ({ type, id }) => `${ADMIN}/content/${MODULE[type]}/${id}`;
/** What an administrator reads before deciding or editing. */
const read = async (client, item) => (await client.get(pageOf(item)).expect(200)).body.data;
const decide = (client, item, step, more) => client.post(`${pageOf(item)}/status`).send({ step, ...more });
const approve = async (client, item) => {
  const { version } = await read(client, item);
  await decide(client, item, 'approve', { version }).expect(204);
};

describe('checking rentals', () => {
  it('shows a rental to others only once an admin approves it', async () => {
    const { client: owner } = await signUp();
    const [admin, visitor] = [await signUpAdmin(), await member()];
    const bike = await send(owner, BIKE);
    expect(bike).toMatchObject({ status: 'pending', reviewNote: null });
    await visitor.get(`${LISTINGS}/${bike.id}`).expect(404);
    await visitor.post(`${LISTINGS}/${bike.id}/contact`).expect(404);
    expect(await names(visitor, '?type=bike')).toEqual([]);
    await owner.patch(`${LISTINGS}/${bike.id}/status`).send({ status: 'active' }).expect(403);
    await decide(owner, bike, 'approve', { version: new Date().toISOString() }).expect(403);
    const { body } = await admin.get(`${ADMIN}/rentals?status=pending`).expect(200);
    expect(body.data).toMatchObject([{ name: 'Honda Activa', module: 'bikes' }]);
    expect((await admin.get('/api/v1/moderation/summary')).body.data.waiting).toBe(1);

    await approve(admin, bike);
    expect(await names(visitor, '?type=bike')).toEqual(['Honda Activa']);
    expect((await get(visitor, `/${bike.id}`)).reviewNote).toBeUndefined();
    // A rental is no news for anyone.
    expect(await Broadcast.countDocuments()).toBe(0);
    expect(await Notification.countDocuments()).toBe(0);
  });

  it('sends back with a reason, and refuses a decision about an older version', async () => {
    const { client: owner } = await signUp();
    const admin = await signUpAdmin();
    const car = await send(owner, CAR);
    const { version } = await read(admin, car);
    await decide(admin, car, 'reject').expect(400);
    await decide(admin, car, 'reject', { note: 'Say where it is' }).expect(204);
    expect(await get(owner, `/${car.id}`)).toMatchObject({
      status: 'rejected',
      reviewNote: 'Say where it is',
    });
    await decide(admin, car, 'approve', { version }).expect(409);
    const { body } = await owner
      .put(`${LISTINGS}/${car.id}`)
      .send({ ...CAR, address: 'Lane 3' })
      .expect(200);
    expect(body.data).toMatchObject({ status: 'pending', reviewNote: null });
  });

  it('checks an edit again, but not a change of availability', async () => {
    const { client: owner } = await signUp();
    const admin = await signUpAdmin();
    const bike = await send(owner, BIKE);
    await approve(admin, bike);
    const save = async (body) =>
      (
        await owner
          .put(`${LISTINGS}/${bike.id}`)
          .send({ ...BIKE, ...body })
          .expect(200)
      ).body.data.status;
    expect(await save({ available: false })).toBe('active');
    expect(await save({ title: 'Something else' })).toBe('pending');
    await approve(admin, bike);
    // Closed is approved too: editing it and opening it again must not get around the check.
    await owner.patch(`${LISTINGS}/${bike.id}/status`).send({ status: 'closed' }).expect(200);
    expect(await save({ title: 'Once more' })).toBe('pending');
  });

  it('lets an admin correct a rental with its photos, and one who may not approve sends it back', async () => {
    const { client: owner, id: userId } = await signUp();
    const admin = await signUpAdmin();
    const photoIds = [`mana/listing/${userId}/a`];
    const bike = await send(owner, { ...BIKE, photoIds });
    await approve(admin, bike);
    const fields = { ...BIKE, type: undefined };
    const correct = async (client, changes) => {
      const { version } = await read(client, bike);
      return client.put(pageOf(bike)).send({ version, item: { ...fields, photoIds, ...changes } });
    };
    expect((await read(admin, bike)).fields).toMatchObject({ phone: '+919876543210', brand: 'Honda' });
    expect((await correct(admin, { title: 'Honda Activa 6G', pricePerWeek: 2000 })).status).toBe(204);
    expect(await get(owner, `/${bike.id}`)).toMatchObject({ status: 'active', title: 'Honda Activa 6G' });
    expect((await correct(admin, { photoIds: ['mana/listing/6b2961f6f2ae8d339bbe4474/a'] })).status).toBe(
      400,
    );
    await admin.put(`${LISTINGS}/${bike.id}`).send(BIKE).expect(403); // the member's own form stays theirs
    // What is left out is cleared.
    expect((await correct(admin, { brand: undefined })).status).toBe(204);
    expect((await read(admin, bike)).fields).toMatchObject({ brand: null, pricePerWeek: null });

    const editor = await memberAs({ role: 'custom_editor' });
    await Role.create({ key: 'custom_editor', name: 'Editor', permissions: ['bikes.view', 'bikes.update'] });
    expect((await correct(editor.client, { title: 'Unchecked words' })).status).toBe(204);
    expect((await get(owner, `/${bike.id}`)).status).toBe('pending');
  });

  it('leaves other listings unchecked, and waits also when staff add a rental', async () => {
    const { client: owner } = await signUp();
    const admin = await signUpAdmin();
    const table = await send(owner, { ...common, type: 'product', title: 'Table', condition: 'good' });
    expect(table.status).toBe('active');
    const item = { ...CAR, type: undefined };
    const { body } = await admin.post(`${ADMIN}/content/cars`).send({ item }).expect(201);
    expect((await Listing.findById(body.data.id)).status).toBe('pending');
  });
});

describe('finding rentals', () => {
  it('keeps rentals saved before this change', async () => {
    const { id: ownerId } = await signUp();
    const old = { ownerId, title: 'Old Pulsar', price: 400, locality: 'Kothapet', phone: '+919876543210' };
    const at = new Date('2025-01-01');
    await Bike.collection.insertOne({
      ...old,
      type: 'bike',
      status: 'active',
      available: true,
      photoIds: [],
      createdAt: at,
      updatedAt: at,
    });
    expect(await names(await member(), '?group=rental')).toEqual(['Old Pulsar']);
  });

  it('filters by what each category has, and by length of rental', async () => {
    const { id: ownerId } = await signUp();
    const live = (type, rows) =>
      Listing.create(
        rows.map((row) => ({ type, ownerId, locality: 'Morrispet', phone: '+919876543210', ...row })),
      );
    await live('bike', [
      { title: 'Activa', price: 350, brand: 'Honda', kind: 'scooter', pricePerWeek: 2000 },
      { title: 'Shine', price: 400, brand: 'Honda', kind: 'motorcycle', available: false },
      { title: 'Jupiter', price: 300, brand: 'TVS', kind: 'scooter', pricePerWeek: 1800 },
    ]);
    await live('car', [
      { title: 'Swift', price: 1500, seats: 5, driver: 'self', kind: 'hatchback' },
      { title: 'Innova', price: 2900, seats: 7, driver: 'self', kind: 'muv' },
    ]);
    const visitor = await member();
    const found = async (query) => (await names(visitor, `?${query}`)).sort();
    expect(await found('group=rental')).toHaveLength(5);
    expect(await found('type=bike&brand=Honda')).toEqual(['Activa', 'Shine']);
    expect(await found('type=bike&brand=Honda&available=true')).toEqual(['Activa']);
    expect(await found('type=bike&kind=scooter')).toEqual(['Activa', 'Jupiter']);
    expect(await found('type=car&minSeats=6')).toEqual(['Innova']);
    expect(await names(visitor, '?group=rental&duration=week&sort=price_low')).toEqual(['Jupiter', 'Activa']);
    expect(await found('type=bike&duration=week&minPrice=1900')).toEqual(['Activa']);
    expect(await found('type=bike&duration=month')).toEqual([]);
    await visitor.get(`${LISTINGS}?type=bike&brand=Nonsense`).expect(400);
    expect(await get(visitor, '/rentals/counts')).toEqual({ bike: 2, car: 2 });

    await visitor.get(`${ADMIN}/rentals`).expect(403);
    const admin = await signUpAdmin();
    const { stats, total } = (await admin.get(`${ADMIN}/rentals`).expect(200)).body.meta;
    expect(total).toBe(5);
    expect(stats.bike).toMatchObject({ total: 3, available: 2, approved: 3, pending: 0 });
    expect(stats.car).toMatchObject({ total: 2, available: 2 });

    // Someone who may see only bikes gets only bikes, in the list and in the numbers.
    const desk = await memberAs({ role: 'custom_bikes' });
    await Role.create({ key: 'custom_bikes', name: 'Bikes', permissions: ['bikes.view'] });
    const seen = (await desk.client.get(`${ADMIN}/rentals`).expect(200)).body;
    expect(new Set(seen.data.map(({ module }) => module))).toEqual(new Set(['bikes']));
    expect(Object.keys(seen.meta.stats)).toEqual(['bike']);
    await desk.client.get(`${ADMIN}/rentals?module=cars`).expect(403);
  });

  it('leaves out a category that is switched off', async () => {
    const { id: ownerId } = await signUp();
    const base = { ownerId, locality: 'Morrispet', phone: '+919876543210', price: 400 };
    await Listing.create([
      { ...base, type: 'bike', title: 'Activa' },
      { ...base, type: 'car', title: 'Swift', seats: 5, driver: 'self' },
    ]);
    await Setting.create({ _id: 'platform', features: { bikes: false } });
    const visitor = await member();
    expect(await names(visitor, '?group=rental')).toEqual(['Swift']);
    expect(await get(visitor, '/rentals/counts')).toEqual({ car: 1 });
    await visitor.get(`${LISTINGS}?type=bike`).expect(403);
  });
});
