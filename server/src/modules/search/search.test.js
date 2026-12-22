import { describe, expect, it } from 'vitest';
import { seedSampleData } from '../../../dev/sampleData.js';
import { useDatabase, member } from '../../../test/helpers.js';
import { Event } from '../events/event.model.js';
import { Promotion } from '../promotions/promotion.model.js';
import { Listing, Product } from '../listings/listing.model.js';
import { User } from '../users/user.model.js';
import { toWords } from './search.service.js';

useDatabase();
const find = async (q) => (await (await member()).get('/api/v1/search').query({ q }).expect(200)).body.data;
const nameOf = (card) => card.title ?? card.name ?? card.text;
const found = async (q) =>
  Object.fromEntries((await find(q)).map(({ category, items }) => [category, items.map(nameOf)]));

describe('search', () => {
  it('drops filler words', () => expect(toWords('Best street food in Tenali')).toEqual(['street', 'food']));

  // The example searches from the product brief.
  it.each([
    ['Bike rental in Tenali', 'bikes', 'Honda Activa 6G'],
    ['House for rent', 'houses', 'Bright 2BHK Flat'],
    ['Best street food', 'streetfood', 'Babai Tiffins'],
    ['Electrician near me', 'services', 'Srinivas Electricals'],
    ['Upcoming events', 'events', 'Kuchipudi Evening'],
    ['second-hand', 'marketplace', 'Royal Enfield 350'],
    ['biryani', 'restaurants', 'Sai Andhra Spice'],
    ['flat in Morrispet', 'houses', 'Bright 2BHK Flat'],
    ['badminton', 'community', 'Anyone up for weekend badminton? We need two more players.'],
    ['feast offer', 'offers', '20% Off Family Feast at Spice Courtyard'],
  ])('%s', async (q, category, name) => {
    await seedSampleData();
    expect((await found(q))[category]).toContain(name);
  });

  it('puts the category the words name first', async () => {
    await seedSampleData();
    const [first] = await find('bike rentals');
    expect(first).toMatchObject({ category: 'bikes', isNamed: true, wanted: '' });
    const activa = await find('activa');
    expect(activa.map((g) => g.category)).toEqual(['marketplace', 'bikes']);
  });

  it('finds nothing for unknown, empty or symbol-only words', async () => {
    await seedSampleData();
    for (const q of ['submarine', 'in the', '', '(.*']) expect(await find(q)).toEqual([]);
  });

  it('leaves out what is hidden, sold, waiting or over', async () => {
    await seedSampleData();
    await Listing.updateMany({}, { status: 'closed' });
    await Event.updateMany({}, { endsAt: new Date(0) });
    await Promotion.updateMany({}, { endsAt: new Date(0) });
    expect(await found('activa')).toEqual({});
    expect(await found('kuchipudi')).toEqual({});
    expect(await found('Book House')).toEqual({});
  });

  it('says when a category has more', async () => {
    const ownerId = (await User.create({ name: 'Shop', email: 's@example.com' }))._id;
    const row = { ownerId, price: 10, phone: '+919876543210', condition: 'good', locality: 'Morrispet' };
    await Product.insertMany(Array.from({ length: 8 }, (_, i) => ({ ...row, title: `Lamp ${i}` })));
    const [group] = await find('lamps');
    expect(group).toMatchObject({ category: 'marketplace', hasMore: true, wanted: 'lamp' });
    expect(group.items).toHaveLength(6);
    expect(JSON.stringify(group)).not.toContain('9876543210');
  });
});
