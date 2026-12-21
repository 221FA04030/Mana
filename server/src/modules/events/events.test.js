import { describe, expect, it } from 'vitest';
import { signUp, signUpAdmin, useDatabase, member } from '../../../test/helpers.js';
import { Event } from './event.model.js';

useDatabase();
const EVENTS = '/api/v1/events';
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const from = (ms) => new Date(Date.now() + ms).toISOString();
const body = (extra) => ({
  name: 'Kuchipudi Evening',
  startsAt: from(DAY),
  endsAt: from(DAY + 3 * HOUR),
  venue: 'Kaviraja Park',
  locality: 'Morrispet',
  ...extra,
});
const names = async (query) =>
  (await (await member()).get(EVENTS).query(query).expect(200)).body.data.map((e) => e.name);

describe('events', () => {
  it('shows an event with its registration details once approved', async () => {
    const { client } = await signUp();
    const admin = await signUpAdmin();
    const sent = body({ price: 0, registrationUrl: 'forms.gle/abc', phone: '98765 43210' });
    const { data } = (await client.post(EVENTS).send(sent).expect(201)).body;
    expect(data.review.status).toBe('pending');
    await (await member()).get(`${EVENTS}/${data.id}`).expect(404);
    const decision = { decision: 'approved', version: data.review.version };
    await admin.patch(`${EVENTS}/${data.id}/review`).send(decision).expect(200);
    const seen = (await (await member()).get(`${EVENTS}/${data.id}`).expect(200)).body.data;
    expect(seen).toMatchObject({
      price: 0,
      registrationUrl: 'https://forms.gle/abc',
      phone: '+919876543210',
      description: null,
      review: null,
    });
    expect(await names()).toEqual(['Kuchipudi Evening']);
  });

  it.each([
    ['endsAt', { endsAt: from(HOUR) }],
    ['endsAt', { startsAt: from(-2 * DAY), endsAt: from(-DAY) }],
    ['endsAt', { endsAt: from(90 * DAY) }],
    ['startsAt', { startsAt: '' }],
    ['startsAt', { startsAt: from(500 * DAY), endsAt: from(501 * DAY) }],
    ['registrationUrl', { registrationUrl: 'javascript:alert(1)' }],
    ['registrationUrl', { registrationUrl: 'http://example.com' }],
    ['registrationUrl', { registrationUrl: 'not a page' }],
    ['price', { price: -5 }],
  ])('points at a bad %s', async (field, extra) => {
    const { client } = await signUp();
    const res = await client.post(EVENTS).send(body(extra)).expect(400);
    expect(res.body.error.details[0].field).toBe(field);
  });

  it('lists what is on now and to come, soonest first', async () => {
    const { id } = await signUp();
    const row = (name, starts, ends, extra) => ({
      ...body({ name, startsAt: from(starts), endsAt: from(ends) }),
      ownerId: id,
      status: 'approved',
      ...extra,
    });
    await Event.insertMany([
      row('Next month', 40 * DAY, 41 * DAY),
      row('In ten days', 10 * DAY, 11 * DAY, { price: 0 }),
      row('On now', -HOUR, HOUR, { locality: 'Kothapet', price: 100 }),
      row('Over', -2 * DAY, -DAY),
      row('Waiting', DAY, 2 * DAY, { status: 'pending' }),
    ]);
    expect(await names()).toEqual(['On now', 'In ten days', 'Next month']);
    expect(await names({ when: 'today' })).toEqual(['On now']);
    expect(await names({ when: 'month' })).toEqual(['On now', 'In ten days']);
    expect(await names({ price: 'free' })).toEqual(['In ten days']);
    expect(await names({ locality: 'Kothapet' })).toEqual(['On now']);
    expect(await names({ q: 'ten' })).toEqual(['In ten days']);
  });
});
