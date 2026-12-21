import { beforeEach, describe, expect, it } from 'vitest';
import { signUp, signUpAdmin, useDatabase, member } from '../../../test/helpers.js';
import { Place } from '../places/place.model.js';

useDatabase();
const PROMOTIONS = '/api/v1/promotions';
const DAY = 86_400_000;
const day = (n) => new Date(Date.now() + n * DAY).toISOString().slice(0, 10);

let owner;
let admin;
let place;
beforeEach(async () => {
  owner = await signUp();
  admin = await signUpAdmin();
  place = await Place.create({
    ownerId: owner.id,
    type: 'restaurant',
    name: 'Sai Spice',
    category: 'Dining',
    locality: 'Bose Road',
    status: 'approved',
  });
});

const body = (extra) => ({
  placement: 'offer',
  title: '20% off lunch',
  subtitle: 'Weekdays until 3 PM',
  code: 'LUNCH20',
  targetType: 'place',
  targetId: String(place._id),
  startsAt: day(-1),
  endsAt: day(10),
  ...extra,
});
const banner = () => ({ ...body({ placement: 'banner', tone: 'blue' }), code: undefined });
const create = async (sent) => (await owner.client.post(PROMOTIONS).send(sent).expect(201)).body.data;
const approve = ({ id, review }) =>
  admin
    .patch(`${PROMOTIONS}/${id}/review`)
    .send({ decision: 'approved', version: review.version })
    .expect(200);
const offers = async () => (await (await member()).get(PROMOTIONS).expect(200)).body.data;
const home = async () => (await (await member()).get('/api/v1/home').expect(200)).body.data;

describe('promotions', () => {
  it('shows an approved offer, labelled and leading to its place', async () => {
    const offer = await create(body());
    expect(await offers()).toEqual([]);
    await approve(offer);
    const target = { type: 'place', id: String(place._id) };
    expect(await offers()).toMatchObject([{ title: '20% off lunch', sponsored: true, target }]);
    expect((await home()).offers).toMatchObject([{ code: 'LUNCH20', sponsored: true }]);
    const { body: seen } = await (await member()).get(`${PROMOTIONS}/${offer.id}`).expect(200);
    expect(seen.data).toMatchObject({ targetName: 'Sai Spice', module: 'restaurants', review: null });
  });

  it('shows an approved banner on Home, always as sponsored', async () => {
    await approve(await create(banner()));
    const { banners, offers: homeOffers } = await home();
    expect(banners).toMatchObject([{ tag: 'Sponsored', tone: 'blue' }]);
    expect(homeOffers).toEqual([]);
  });

  it('disappears when its place is hidden or deleted', async () => {
    const offer = await create(body());
    await approve(offer);
    await Place.updateOne({ _id: place._id }, { status: 'pending' });
    expect(await offers()).toEqual([]);
    expect((await home()).offers).toEqual([]);
    await (await member()).get(`${PROMOTIONS}/${offer.id}`).expect(404);
    const mine = (await owner.client.get(`${PROMOTIONS}/${offer.id}`).expect(200)).body.data;
    expect(mine.targetName).toBeNull();
  });

  it('waits for its first day', async () => {
    const offer = await create(body({ startsAt: day(3) }));
    await approve(offer);
    expect(await offers()).toEqual([]);
    await (await member()).get(`${PROMOTIONS}/${offer.id}`).expect(404);
  });

  it("refuses someone else's place, and one that is not approved", async () => {
    const { client } = await signUp('Sita Devi');
    const res = await client.post(PROMOTIONS).send(body()).expect(400);
    expect(res.body.error.details[0].field).toBe('targetId');
    await Place.updateOne({ _id: place._id }, { status: 'pending' });
    await owner.client.post(PROMOTIONS).send(body()).expect(400);
  });

  it.each([
    { endsAt: day(-2), startsAt: day(-3) },
    { endsAt: day(200) },
    { startsAt: day(5), endsAt: day(2) },
    { startsAt: 'soon' },
    { sponsored: false },
    { status: 'approved' },
    { module: 'houses' },
  ])('refuses %j', async (extra) => {
    await owner.client.post(PROMOTIONS).send(body(extra)).expect(400);
  });
});
