import { describe, expect, it } from 'vitest';
import { member, memberAs, signUp, useDatabase } from '../../../test/helpers.js';
import { Listing } from './listing.model.js';

useDatabase();
const LISTINGS = '/api/v1/listings';
const common = { price: 500, locality: 'Morrispet', phone: '98765 43210' };
const PRODUCT = { ...common, type: 'product', title: 'Teak table', condition: 'good' };
const CAR = { ...common, type: 'car', title: 'Swift', seats: 5, driver: 'self' };
const HOUSE = { ...common, type: 'house', title: 'Flat', kind: 'flat', suits: 'anyone' };

const send = async (client, body) => (await client.post(LISTINGS).send(body).expect(201)).body.data;
const list = async (query) =>
  (await (await member()).get(LISTINGS).query(query).expect(200)).body.data.map((d) => d.title ?? d.name);

describe('what the category pages ask for', () => {
  it('finds products by category, and says who sells them', async () => {
    const { client, id } = await signUp();
    await send(client, { ...PRODUCT, category: 'furniture' });
    await send(client, { ...PRODUCT, title: 'Mystery box' });
    expect(await list({ type: 'product', category: 'furniture' })).toEqual(['Teak table']);
    const { body } = await (await member()).get(LISTINGS).query({ category: 'furniture' });
    expect(body.data[0]).toMatchObject({
      category: 'furniture',
      photoCount: 0,
      seller: { id, name: 'Ravi Teja', avatarUrl: null, role: 'user' },
    });
    expect(JSON.stringify(body)).not.toMatch(/98765|example\.com/);
  });

  it('finds homes by bedrooms, furnishing and who they suit', async () => {
    const { client } = await memberAs({});
    await send(client, { ...HOUSE, title: 'Big', bedrooms: 3, furnishing: 'furnished', suits: 'family' });
    await send(client, { ...HOUSE, title: 'Small', bedrooms: 1 });
    expect(await list({ type: 'house', minBedrooms: 2 })).toEqual(['Big']);
    expect(await list({ furnishing: 'furnished' })).toEqual(['Big']);
    expect(await list({ suits: 'bachelors' })).toEqual(['Small']);
    expect(await list({ suits: 'family' })).toHaveLength(2);
  });

  it('prices rentals by the hour, keeps their terms, and clears both when an edit drops them', async () => {
    const { client } = await memberAs({});
    const more = {
      pricePerHour: 90,
      terms: 'Licence copy and 1,000 deposit',
      fuel: 'petrol',
      gearbox: 'manual',
    };
    const car = await send(client, { ...CAR, ...more });
    await send(client, { ...CAR, title: 'By the day only' });
    expect(car.details).toMatchObject(more);
    await Listing.updateMany({}, { status: 'active' });
    expect(await list({ type: 'car', duration: 'hour', maxPrice: 100 })).toEqual(['Swift']);
    expect(await list({ type: 'car', fuel: 'petrol', gearbox: 'manual' })).toEqual(['Swift']);
    const { body } = await client.put(`${LISTINGS}/${car.id}`).send(CAR).expect(200);
    for (const name of Object.keys(more)) expect(body.data.details[name]).toBeUndefined();
  });

  it.each([
    [PRODUCT, { category: 'weapons' }],
    [PRODUCT, { furnishing: 'furnished' }],
    [HOUSE, { furnishing: 'maybe' }],
    [CAR, { terms: 'x'.repeat(501) }],
  ])('refuses %o with %o', async (body, extra) => {
    const { client } = await memberAs({});
    await client
      .post(LISTINGS)
      .send({ ...body, ...extra })
      .expect(400);
  });
});
