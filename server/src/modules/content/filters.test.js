import { describe, expect, it } from 'vitest';
import { member, signUp, useDatabase } from '../../../test/helpers.js';
import { Event } from '../events/event.model.js';
import { Listing } from '../listings/listing.model.js';
import { Place } from '../places/place.model.js';
import { Post } from '../posts/post.model.js';

useDatabase();

const API = '/api/v1';
const PHONE = '9876543210';
const product = { type: 'product', title: 'Teak table', price: 900, condition: 'good', locality: 'Kothapet' };
const house = {
  type: 'house',
  title: 'Flat',
  price: 9000,
  kind: 'flat',
  suits: 'anyone',
  locality: 'Kothapet',
};
const bike = { type: 'bike', title: 'Activa', price: 350, locality: 'Kothapet' };
const place = { name: 'Sai', category: 'Biryani', locality: 'Kothapet', address: 'Main road' };
const day = (n) => new Date(Date.now() + n * 86_400_000);

const add = async (client, path, body) =>
  (await client.post(`${API}${path}`).send(body).expect(201)).body.data;
const names = async (path) => {
  const client = await member();
  const { body } = await client.get(`${API}${path}`).expect(200);
  return body.data.map(({ title, name, text }) => title ?? name ?? text);
};

describe('the optional details people can filter by', () => {
  it('finds products by category, and an edit can clear it', async () => {
    const { client } = await signUp();
    const table = await add(client, '/listings', { ...product, phone: PHONE, category: 'furniture' });
    await add(client, '/listings', { ...product, phone: PHONE, title: 'Old thing' });
    expect(table.details.category).toBe('furniture');
    expect(await names('/listings?type=product&category=furniture')).toEqual(['Teak table']);
    await client
      .put(`${API}/listings/${table.id}`)
      .send({ ...product, phone: PHONE })
      .expect(200);
    expect(await names('/listings?type=product&category=furniture')).toEqual([]);
  });

  it('refuses a category that is not on the list, or belongs to another type', async () => {
    const { client } = await signUp();
    for (const body of [
      { ...product, category: 'spaceships' },
      { ...house, category: 'furniture' },
    ])
      await client
        .post(`${API}/listings`)
        .send({ ...body, phone: PHONE })
        .expect(400);
  });

  it('splits a person’s own listings into things for sale and rentals', async () => {
    const { client } = await signUp();
    for (const body of [product, house, bike]) await add(client, '/listings', { ...body, phone: PHONE });
    const own = async (query) => {
      const { body } = await client.get(`${API}/listings/mine${query}`).expect(200);
      return body.data.map(({ type }) => type).sort();
    };
    expect(await own('?group=sale')).toEqual(['product']);
    expect(await own('?group=rental')).toEqual(['bike', 'house']);
    expect(await own('')).toEqual(['bike', 'house', 'product']);
  });

  it('finds homes by furnishing and bedrooms', async () => {
    const { client } = await signUp();
    await add(client, '/listings', { ...house, phone: PHONE, title: 'Big', bedrooms: 3, furnishing: 'semi' });
    await add(client, '/listings', { ...house, phone: PHONE, title: 'Small', bedrooms: 1 });
    expect(await names('/listings?type=house&minBedrooms=2')).toEqual(['Big']);
    expect(await names('/listings?type=house&furnishing=semi')).toEqual(['Big']);
  });

  it('knows rent by the hour and the conditions, and still waits for approval', async () => {
    const { client } = await signUp();
    const terms = 'Licence and deposit';
    const added = await add(client, '/listings', { ...bike, phone: PHONE, pricePerHour: 50, terms });
    expect(added).toMatchObject({ status: 'pending', details: { pricePerHour: 50, terms } });
    expect(await names('/listings?type=bike&duration=hour')).toEqual([]);
    await Listing.updateOne({ _id: added.id }, { status: 'active' });
    expect(await names('/listings?type=bike&duration=hour&maxPrice=60')).toEqual(['Activa']);
    expect(await names('/listings?type=bike&duration=hour&maxPrice=40')).toEqual([]);
  });

  it('finds cars by fuel and gearbox, and names who lists them', async () => {
    const { client } = await signUp();
    const car = { type: 'car', title: 'Nexon', price: 2100, seats: 5, driver: 'self', locality: 'Kothapet' };
    const added = await add(client, '/listings', {
      ...{ ...car, phone: PHONE, fuel: 'electric', gearbox: 'automatic' },
    });
    expect(added.details).toMatchObject({ fuel: 'electric', gearbox: 'automatic' });
    await Listing.updateOne({ _id: added.id }, { status: 'active' });
    expect(await names('/listings?type=car&fuel=electric&gearbox=automatic')).toEqual(['Nexon']);
    expect(await names('/listings?type=car&fuel=diesel')).toEqual([]);
    const { body } = await client.get(`${API}/listings?type=car`).expect(200);
    expect(Object.keys(body.data[0].seller).sort()).toEqual([
      'attribution',
      'avatarUrl',
      'id',
      'name',
      'role',
    ]);
    await client
      .put(`${API}/listings/${added.id}`)
      .send({ ...car, phone: PHONE })
      .expect(200);
    expect((await client.get(`${API}/listings/${added.id}`)).body.data.details.fuel).toBeUndefined();
  });

  it('keeps a menu for somewhere to eat, and for nowhere else', async () => {
    const { client } = await signUp();
    const menu = 'Idli ₹30\nDosa ₹40';
    const added = await add(client, '/places', { ...place, type: 'restaurant', menu });
    expect(added.menu).toBe(menu);
    await client
      .post(`${API}/places`)
      .send({ ...place, type: 'hotel', menu })
      .expect(400);
  });

  it('finds posts by topic, and puts the most liked of the month first', async () => {
    const { client } = await signUp();
    const plain = await add(client, '/posts', { text: 'Hello' });
    const asked = await add(client, '/posts', { text: 'Which one?', topic: 'question' });
    const old = await add(client, '/posts', { text: 'Long ago' });
    await Post.updateOne({ _id: plain.id }, { likeCount: 4 });
    await Post.collection.updateOne(
      { _id: (await Post.findById(old.id))._id },
      { $set: { likeCount: 90, createdAt: day(-40) } },
    );
    expect(asked.topic).toBe('question');
    expect(await names('/posts?topic=question')).toEqual(['Which one?']);
    expect(await names('/posts?sort=popular')).toEqual(['Hello', 'Which one?']);
  });

  it('finds approved events by what kind they are', async () => {
    const { client } = await signUp();
    const event = { venue: 'Park', locality: 'Kothapet', startsAt: day(1), endsAt: day(2) };
    await add(client, '/events', { ...event, name: 'Kite day', category: 'festival' });
    await add(client, '/events', { ...event, name: 'Meeting' });
    expect(await names('/events?category=festival')).toEqual([]);
    await Event.updateMany({}, { status: 'approved' });
    expect(await names('/events?category=festival')).toEqual(['Kite day']);
  });

  it('sorts and filters places, and lists only the categories approved ones have', async () => {
    const { client } = await signUp();
    const hotel = { ...place, type: 'hotel', category: 'Lodge' };
    await add(client, '/places', { ...hotel, name: 'Low', priceFrom: 500, amenities: ['wifi', 'wifi'] });
    await add(client, '/places', { ...hotel, name: 'High', priceFrom: 1500 });
    await add(client, '/places', { ...place, type: 'restaurant', name: 'Dum', priceFrom: 180, priceTo: 320 });
    const reader = await member();
    const counts = async (type) =>
      (await reader.get(`${API}/places/categories?type=${type}`).expect(200)).body.data;
    expect(await counts('hotel')).toEqual([]);
    await Place.updateMany({}, { status: 'approved' });
    await Place.updateOne({ name: 'Low' }, { ratingAverage: 4.5, ratingCount: 3 });
    expect(await counts('hotel')).toEqual([{ name: 'Lodge', count: 2 }]);
    expect(await names('/places?type=hotel&sort=price_high')).toEqual(['High', 'Low']);
    expect(await names('/places?type=hotel&sort=rating')).toEqual(['Low', 'High']);
    expect(await names('/places?type=hotel&amenity=wifi')).toEqual(['Low']);
    expect(await names('/places?type=hotel&maxPrice=1000')).toEqual(['Low']);
    expect(await names('/places?category=Biryani')).toEqual(['Dum']);
    await reader.get(`${API}/places/categories?type=nowhere`).expect(400);
  });
});
