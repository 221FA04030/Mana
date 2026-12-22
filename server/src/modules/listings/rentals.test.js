import { describe, expect, it } from 'vitest';
import { member, signUp, signUpAdmin, useDatabase } from '../../../test/helpers.js';
import { Notification } from '../notifications/notification.model.js';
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
const decide = (client, rental, body) =>
  client.patch(`${LISTINGS}/${rental.id}/review`).send({ version: rental.review.version, ...body });

describe('checking rentals', () => {
  it('shows a rental to others only once an admin approves it', async () => {
    const { client: owner, id: userId } = await signUp();
    const [admin, visitor] = [await signUpAdmin(), await member()];
    const bike = await send(owner, BIKE);
    expect(bike).toMatchObject({ status: 'pending', review: { status: 'pending', note: null } });
    await visitor.get(`${LISTINGS}/${bike.id}`).expect(404);
    await visitor.post(`${LISTINGS}/${bike.id}/contact`).expect(404);
    expect(await names(visitor, '?type=bike')).toEqual([]);
    await owner.patch(`${LISTINGS}/${bike.id}/status`).send({ status: 'active' }).expect(403);
    await decide(owner, bike, { decision: 'approved' }).expect(403);
    expect(await names(admin, '/rentals?status=pending')).toEqual(['Honda Activa']);
    expect((await admin.get('/api/v1/moderation/summary')).body.data.waiting).toBe(1);

    await decide(admin, bike, { decision: 'approved' }).expect(200);
    expect(await names(visitor, '?type=bike')).toEqual(['Honda Activa']);
    expect((await get(visitor, `/${bike.id}`)).review).toBeUndefined();
    expect(await Notification.findOne({ userId }).lean()).toMatchObject({ outcome: 'approved' });
  });

  it('sends back with a reason, and refuses a decision about an older version', async () => {
    const { client: owner } = await signUp();
    const admin = await signUpAdmin();
    const car = await send(owner, CAR);
    await decide(admin, car, { decision: 'rejected' }).expect(400);
    await decide(admin, car, { decision: 'rejected', note: 'Say where it is' }).expect(200);
    const mine = await get(owner, `/${car.id}`);
    expect(mine.review).toMatchObject({ status: 'rejected', note: 'Say where it is' });
    await decide(admin, car, { decision: 'approved' }).expect(409);
    const { body } = await owner
      .put(`${LISTINGS}/${car.id}`)
      .send({ ...CAR, address: 'Lane 3' })
      .expect(200);
    expect(body.data.review).toMatchObject({ status: 'pending', note: null });
  });

  it('checks an edit again, but not a change of availability', async () => {
    const { client: owner } = await signUp();
    const admin = await signUpAdmin();
    const bike = await send(owner, BIKE);
    await decide(admin, bike, { decision: 'approved' }).expect(200);
    const save = async (client, body) =>
      (
        await client
          .put(`${LISTINGS}/${bike.id}`)
          .send({ ...BIKE, ...body })
          .expect(200)
      ).body.data.status;
    expect(await save(owner, { available: false })).toBe('active');
    expect(await save(admin, { title: 'Honda Activa 6G' })).toBe('active');
    expect(await save(owner, { title: 'Something else' })).toBe('pending');
  });

  it('lets an admin correct a rental with its photos, but not other listings', async () => {
    const { client: owner, id: userId } = await signUp();
    const admin = await signUpAdmin();
    const photoIds = [`mana/listing/${userId}/a`];
    const bike = await send(owner, { ...BIKE, photoIds });
    expect((await get(admin, `/${bike.id}`)).phone).toBe('+919876543210');
    await admin
      .put(`${LISTINGS}/${bike.id}`)
      .send({ ...BIKE, photoIds })
      .expect(200);
    const others = { ...BIKE, photoIds: ['mana/listing/6b2961f6f2ae8d339bbe4474/a'] };
    await admin.put(`${LISTINGS}/${bike.id}`).send(others).expect(400);
    const TABLE = { ...common, type: 'product', title: 'Table', condition: 'good' };
    const table = await send(owner, TABLE);
    expect(table).toMatchObject({ status: 'active' });
    expect(table.review).toBeUndefined();
    await admin.put(`${LISTINGS}/${table.id}`).send(TABLE).expect(403);
    await decide(admin, { id: table.id, review: bike.review }, { decision: 'approved' }).expect(404);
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

    await visitor.get(`${LISTINGS}/rentals`).expect(403);
    await visitor.get(`${LISTINGS}/rentals/stats`).expect(403);
    const stats = await get(await signUpAdmin(), '/rentals/stats');
    expect(stats.bike).toMatchObject({ total: 3, available: 2, approved: 3, pending: 0 });
    expect(stats.car).toMatchObject({ total: 2, available: 2 });
  });
});
