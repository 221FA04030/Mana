import { beforeEach, describe, expect, it } from 'vitest';
import { config, member, signUp, signUpAdmin, useDatabase } from '../../../test/helpers.js';
import { Event } from '../events/event.model.js';
import { Place } from '../places/place.model.js';
import { Promotion } from '../promotions/promotion.model.js';
import { getHero, MOST_SLIDES } from './hero.service.js';

useDatabase();
const DAY = 86_400_000;
const from = (days) => new Date(Date.now() + days * DAY);
const day = (n) => from(n).toISOString().slice(0, 10);

let owner;
let admin;
beforeEach(async () => {
  [owner, admin] = await Promise.all([signUp(), signUpAdmin()]);
});

const photo = (kind) => `mana/${kind}/${owner.id}/poster-1`;
const post = async (path, body) =>
  (await owner.client.post(`/api/v1/${path}`).send(body).expect(201)).body.data;
const decide = (path, { id, review }, decision = 'approved', note) =>
  admin.patch(`/api/v1/${path}/${id}/review`).send({ decision, note, version: review.version }).expect(200);
const hero = async () => (await (await member()).get('/api/v1/hero').expect(200)).body.data;
const titles = async () => (await hero()).map(({ title }) => title);

const EVENT = () => ({
  name: 'Sankranti Sambaralu',
  startsAt: from(3).toISOString(),
  endsAt: from(4).toISOString(),
  venue: 'Kaviraja Park',
  locality: 'Morrispet',
  organizer: 'Town youth club',
  photoIds: [photo('event')],
});
const OFFER = () => ({
  placement: 'offer',
  title: 'Biryani for two',
  subtitle: 'Weekday lunch',
  businessName: 'Sai Spice',
  locality: 'Bose Road',
  phone: '9876543210',
  originalPrice: 400,
  offerPrice: 300,
  startsAt: day(-1),
  endsAt: day(10),
  photoIds: [photo('promotion')],
});
const AD = () => ({
  placement: 'banner',
  title: 'New silk collection',
  subtitle: 'Now open on Main Road',
  businessName: 'Venkateswara Silks',
  link: 'example.com/silks',
  ctaText: 'Shop now',
  startsAt: day(-1),
  endsAt: day(10),
  photoIds: [photo('promotion')],
});

/** Stored directly, for what the API would not accept, such as something already over. */
const stored = (Model, extra) =>
  Model.create({
    ownerId: owner.id,
    status: 'approved',
    startsAt: from(-2),
    endsAt: from(2),
    photoIds: ['p'],
    ...(Model === Event
      ? { name: extra.title, venue: 'Park', locality: 'Morrispet' }
      : { placement: 'offer', subtitle: 'Text', sponsored: true }),
    ...extra,
  });

describe('the hero', () => {
  it.each([
    [
      'events',
      EVENT,
      { type: 'event', title: 'Sankranti Sambaralu', text: 'Kaviraja Park', cta: 'See event' },
    ],
    ['promotions', OFFER, { type: 'offer', title: 'Biryani for two', cta: 'View offer' }],
    ['promotions', AD, { type: 'ad', title: 'New silk collection', cta: 'Shop now' }],
  ])('shows what is sent to %s once it is approved, and not before', async (path, body, slide) => {
    const sent = await post(path, body());
    expect(await hero()).toEqual([]);
    await decide(path, sent);
    const [shown, ...more] = await hero();
    expect(shown).toMatchObject({ ...slide, id: sent.id });
    expect(shown.imageUrl).toContain(body().photoIds[0]);
    expect(more).toEqual([]);
  });

  it('drops what is sent back, hidden, edited or deleted', async () => {
    await decide('events', await post('events', EVENT()), 'rejected', 'Wrong date');
    expect(await hero()).toEqual([]);

    const event = await post('events', EVENT());
    await decide('events', event);
    expect(await hero()).toHaveLength(1);
    const edited = await owner.client.put(`/api/v1/events/${event.id}`).send(EVENT()).expect(200);
    expect(await hero()).toEqual([]);
    await decide('events', edited.body.data);
    const { body } = await admin.get(`/api/v1/events/${event.id}`);
    await decide('events', body.data, 'hidden', 'Cancelled');
    expect(await hero()).toEqual([]);

    const offer = await post('promotions', OFFER());
    await decide('promotions', offer);
    expect(await hero()).toHaveLength(1);
    await admin.delete(`/api/v1/promotions/${offer.id}`).expect(204);
    expect(await hero()).toEqual([]);
  });

  it('leaves out what is over, not started, pending or without a photo', async () => {
    await stored(Event, { title: 'Over', endsAt: from(-1) });
    await stored(Promotion, { title: 'Old offer', endsAt: from(-1) });
    await stored(Promotion, { title: 'Old ad', placement: 'banner', endsAt: from(-1) });
    await stored(Promotion, { title: 'Later', startsAt: from(1) });
    await stored(Promotion, { title: 'Waiting', status: 'pending' });
    await stored(Event, { title: 'No photo', photoIds: [] });
    await stored(Event, { title: 'On now' });
    expect(await titles()).toEqual(['On now']);
  });

  it('disappears at the moment it ends', async () => {
    const { endsAt } = await stored(Promotion, { title: 'Ends soon' });
    expect(await getHero(config, {}, new Date(endsAt - 1))).toHaveLength(1);
    expect(await getHero(config, {}, endsAt)).toEqual([]);
  });

  it('puts promotions first, then offers, then events; in each, featured, then priority, then the newest', async () => {
    const old = await stored(Event, { title: 'Old record', createdAt: from(-9) });
    const unset = { isFeatured: 1, carouselPriority: 1 };
    await Event.collection.updateOne({ _id: old._id }, { $unset: unset });
    await stored(Promotion, { title: 'Plain', createdAt: from(-5) });
    await stored(Promotion, { title: 'Newest', createdAt: from(-1) });
    await stored(Event, { title: 'Priority 9', carouselPriority: 9, createdAt: from(-8) });
    await stored(Promotion, { title: 'Featured', isFeatured: true, createdAt: from(-8) });
    await stored(Event, { title: 'Featured 5', isFeatured: true, carouselPriority: 5, createdAt: from(-8) });
    await stored(Promotion, { title: 'Oldest ad', placement: 'banner', createdAt: from(-20) });
    expect(await titles()).toEqual([
      'Oldest ad',
      'Featured',
      'Newest',
      'Plain',
      'Featured 5',
      'Priority 9',
      'Old record',
    ]);
  });

  it('keeps an advertisement in, however many offers there are', async () => {
    const offer = { isFeatured: true, carouselPriority: 100 };
    await Promise.all(
      Array.from({ length: 45 }, (_, i) => stored(Promotion, { title: `Offer ${i}`, ...offer })),
    );
    await stored(Promotion, { title: 'Ad', placement: 'banner', createdAt: from(-20) });
    expect((await titles())[0]).toBe('Ad');
  });

  it('keeps to the days an admin chose', async () => {
    await stored(Event, { title: 'Not yet', carouselFrom: from(1) });
    await stored(Event, { title: 'No longer', carouselUntil: from(-1) });
    await stored(Event, { title: 'Now', carouselFrom: from(-1), carouselUntil: from(1) });
    expect(await titles()).toEqual(['Now']);
  });

  it('leaves out a promotion whose place is hidden, and shows ten at most', async () => {
    const place = await Place.create({
      ownerId: owner.id,
      type: 'restaurant',
      name: 'Closed',
      category: 'Dining',
      locality: 'Bose Road',
      status: 'hidden',
    });
    const target = { targetType: 'place', targetId: place._id };
    await stored(Promotion, { title: 'Nowhere to go', isFeatured: true, ...target });
    for (let i = 0; i < MOST_SLIDES + 2; i += 1) await stored(Event, { title: `Event ${i}` });
    const shown = await titles();
    expect(shown).toHaveLength(MOST_SLIDES);
    expect(shown).not.toContain('Nowhere to go');
  });

  it('never lets members feature their own', async () => {
    for (const extra of [{ isFeatured: true }, { carouselPriority: 100 }, { carouselFrom: day(0) }]) {
      await owner.client
        .post('/api/v1/events')
        .send({ ...EVENT(), ...extra })
        .expect(400);
      await owner.client
        .post('/api/v1/promotions')
        .send({ ...OFFER(), ...extra })
        .expect(400);
    }
  });
});
