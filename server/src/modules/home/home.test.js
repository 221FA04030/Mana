import { describe, expect, it } from 'vitest';
import { seedSampleData } from '../../../dev/sampleData.js';
import { useDatabase, member } from '../../../test/helpers.js';
import { Event } from '../events/event.model.js';
import { Listing, Product } from '../listings/listing.model.js';
import { Place } from '../places/place.model.js';
import { Post } from '../posts/post.model.js';
import { Promotion } from '../promotions/promotion.model.js';
import { StreetFoodListing } from '../streetfood/streetFood.model.js';
import { User } from '../users/user.model.js';

useDatabase();
const home = async (query = {}) => (await (await member()).get('/api/v1/home').query(query).expect(200)).body;

describe('GET /home', () => {
  it('answers an empty database with empty lists', async () => {
    const { data } = await home();
    expect(Object.values(data)).toHaveLength(11);
    expect(Object.values(data).flat()).toEqual([]);
  });

  it('fills every section', async () => {
    await seedSampleData();
    const { data } = await home();
    for (const [name, list] of Object.entries(data)) expect(list.length, name).toBeGreaterThan(0);
    expect(data.rides.map((r) => r.label)).toEqual(['Available Now', 'Available Now', '5 Seater · AC']);
    expect(data.homes[0].tag).toBe('2 BHK · Family');
    expect(data.community[0]).toMatchObject({
      author: { name: 'Ramesh Babu' },
      likeCount: 0,
      commentCount: 2,
      likedByMe: false,
    });
  });

  it('says which posts the person asking has liked', async () => {
    await seedSampleData();
    const [sita, ravi] = [await member(), await member()];
    const ask = async (who) => (await who.get('/api/v1/home').expect(200)).body.data.community;
    const [{ id }] = await ask(sita);
    await sita.put(`/api/v1/posts/${id}/like`).expect(200);
    const mine = await ask(sita);
    expect(mine.filter((p) => p.likedByMe).map((p) => p.id)).toEqual([id]);
    expect((await ask(ravi)).some((p) => p.likedByMe)).toBe(false);
  });

  it('never leaks owners or emails', async () => {
    await seedSampleData();
    expect(JSON.stringify(await home())).not.toMatch(
      /phone":"\+(?!910000000000)|ownerId|authorId|@sample|isSample/,
    );
  });

  it('puts the chosen locality first and still fills the list', async () => {
    await seedSampleData();
    const { data } = await home({ locality: 'Kothapet' });
    expect(data.marketplace.map((i) => i.title)).toEqual([
      'Activa 6G (2023)',
      'Royal Enfield 350',
      'Teak study table',
      'Air cooler, 40 litres',
    ]);
  });

  it('shows only published, approved and current content', async () => {
    await seedSampleData();
    const past = new Date(Date.now() - 1000);
    await Promise.all([
      Post.updateMany({}, { status: 'hidden' }),
      Listing.updateMany({}, { status: 'closed' }),
      Place.updateMany({}, { status: 'pending' }),
      StreetFoodListing.updateMany({}, { status: 'pending' }),
      Event.updateMany({}, { endsAt: past }),
      Promotion.updateMany({}, { endsAt: past }),
    ]);
    expect(Object.values((await home()).data).flat()).toEqual([]);
  });

  it('skips posts whose author is gone', async () => {
    await seedSampleData();
    await User.deleteOne({ name: 'Ramesh Babu' });
    expect((await home()).data.community).toHaveLength(2);
  });

  it('caps long lists', async () => {
    const ownerId = (await User.create({ name: 'Shop', email: 's@example.com' }))._id;
    await Product.insertMany(
      Array.from({ length: 14 }, (_, i) => ({
        ownerId,
        title: `Item ${i}`,
        price: 10,
        phone: '+919876543210',
        condition: 'good',
        locality: i < 3 ? 'Morrispet' : 'Kothapet',
      })),
    );
    expect((await home({ locality: 'Morrispet' })).data.marketplace).toHaveLength(10);
  });

  it('labels a sponsored banner', async () => {
    await seedSampleData();
    await Promotion.updateMany({ placement: 'banner' }, { sponsored: true });
    expect((await home()).data.banners.every((b) => b.tag === 'Sponsored')).toBe(true);
  });

  it('refuses a locality that is not text', async () => {
    await (await member()).get('/api/v1/home?locality[$ne]=x&locality[$ne]=y').expect(200); // read as an unknown plain key
    await (await member()).get('/api/v1/home?locality=a&locality=b').expect(400);
  });
});
