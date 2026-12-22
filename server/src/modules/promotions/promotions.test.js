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

  const alone = (extra) =>
    body({
      targetType: undefined,
      targetId: undefined,
      businessName: 'Ravi Snacks',
      locality: 'Bose Road',
      phone: '98765 43210',
      ...extra,
    });

  it('needs no place of your own, and works out the discount', async () => {
    const offer = await create(alone({ originalPrice: 400, offerPrice: 300, discountPercent: 90 }));
    expect(offer).toMatchObject({
      businessName: 'Ravi Snacks',
      phone: '+919876543210',
      discountPercent: 25,
      module: 'offers',
      target: null,
    });
    await approve(offer);
    expect(await offers()).toMatchObject([{ originalPrice: 400, offerPrice: 300, discountPercent: 25 }]);
  });

  it('says what is wrong with a phone number', async () => {
    const { body: answer } = await owner.client
      .post(PROMOTIONS)
      .send(alone({ phone: '12' }))
      .expect(400);
    expect(answer.error.details).toEqual([{ field: 'phone', message: 'Enter a 10-digit phone number' }]);
  });

  it('clears what an edit leaves out', async () => {
    const { id } = await create(alone({ originalPrice: 400, offerPrice: 300 }));
    const { body: saved } = await owner.client.put(`${PROMOTIONS}/${id}`).send(body()).expect(200);
    expect(saved.data).toMatchObject({ businessName: null, offerPrice: null, targetName: 'Sai Spice' });
  });

  it.each([
    [{ businessName: '' }, 'businessName'],
    [{ locality: undefined }, 'locality'],
    [{ phone: '' }, 'phone'],
    [{ originalPrice: 300, offerPrice: 300 }, 'offerPrice'],
    [{ discountPercent: 101 }, 'discountPercent'],
    [{ targetType: 'place' }, 'targetId'],
  ])('points at what is wrong in %j', async (extra, field) => {
    const { body: answer } = await owner.client.post(PROMOTIONS).send(alone(extra)).expect(400);
    expect(answer.error.details.map((d) => d.field)).toContain(field);
  });

  it.each(['javascript:alert(1)', 'http://example.com', 'nonsense'])('refuses the link %s', async (link) => {
    const ad = { ...alone({ placement: 'banner', link }), code: undefined, locality: undefined };
    await owner.client.post(PROMOTIONS).send(ad).expect(400);
  });
});
