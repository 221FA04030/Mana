import { describe, expect, it } from 'vitest';
import { browser, RAVI, useDatabase } from '../../../test/helpers.js';
import { User } from '../users/user.model.js';
import { Session } from './session.model.js';

useDatabase();
const me = async (client) => (await client.get('/api/v1/auth/me').expect(200)).body.data;
const register = (client, extra) => client.post('/api/v1/auth/register').send({ ...RAVI, ...extra });
const login = (client, extra) =>
  client.post('/api/v1/auth/login').send({ email: RAVI.email, password: RAVI.password, ...extra });

describe('email sign-in', () => {
  it('registers, stays signed in, signs out and back in', async () => {
    const client = browser();
    expect(await me(client)).toBeNull();
    const res = await register(client, { email: ' Ravi@Example.com ' }).expect(201);
    expect(res.body.data).toMatchObject({ name: 'Ravi Teja', email: 'ravi@example.com', role: 'user' });
    expect(JSON.stringify(res.body)).not.toMatch(/password|hash/i);
    expect(res.headers['set-cookie'][0]).toMatch(/HttpOnly; SameSite=Lax/);
    expect((await me(client)).name).toBe('Ravi Teja');
    await client.post('/api/v1/auth/logout').expect(204);
    expect(await me(client)).toBeNull();
    await login(client).expect(200);
    expect((await me(client)).email).toBe('ravi@example.com');
  });

  it('stores neither the password nor the session token', async () => {
    const res = await register(browser());
    const token = res.headers['set-cookie'][0].match(/mana=([^;]+)/)[1];
    const user = await User.findOne().select('+passwordHash').lean();
    expect(user.passwordHash).toMatch(/^scrypt\$/);
    expect(JSON.stringify([user, await Session.find().lean()])).not.toMatch(
      new RegExp(`${RAVI.password}|${token}`),
    );
  });

  it('signs in with the mobile number, however it is written', async () => {
    await register(browser(), { phone: '98765 43210', gender: 'female' }).expect(201);
    const saved = await User.findOne().lean();
    expect(saved).toMatchObject({ phone: '+919876543210', gender: 'female' });
    const byPhone = (phone, password = RAVI.password) =>
      browser().post('/api/v1/auth/login').send({ phone, password });
    for (const phone of ['9876543210', '+91 98765-43210', '09876543210']) await byPhone(phone).expect(200);
    await login(browser()).expect(200);
    const wrong = await byPhone('9876543210', 'nope nope').expect(401);
    const unknown = await byPhone('9876500000').expect(401);
    expect(wrong.body).toEqual(unknown.body);
    await byPhone({ $gt: '' }).expect(400);
    await byPhone('12345').expect(400);
  });

  it('allows one account per mobile number, and many without one', async () => {
    const phone = '9876543210';
    await register(browser(), { phone }).expect(201);
    const again = await register(browser(), { phone, email: 'b@example.com' }).expect(409);
    expect(again.body.error.details[0].field).toBe('phone');
    await register(browser(), { email: 'c@example.com' }).expect(201);
    await register(browser(), { email: 'd@example.com' }).expect(201);
  });

  it('never shows a mobile number or gender to other people', async () => {
    const client = browser();
    const { id } = (await register(client, { phone: '9876543210', gender: 'male' })).body.data;
    const profile = await client.get(`/api/v1/users/${id}`).expect(200);
    expect(JSON.stringify(profile.body)).not.toMatch(/9876543210|gender/);
  });

  it('stops guessing one mobile number after ten wrong passwords', async () => {
    const client = browser();
    await register(client, { phone: '9876543210' });
    const guess = (phone) => client.post('/api/v1/auth/login').send({ phone, password: 'wrong wrong' });
    for (let i = 0; i < 10; i += 1) await guess(i % 2 ? '9876543210' : '+919876543210').expect(401);
    await guess('9876543210').expect(429);
  }, 20_000);

  it('remembers the device for 30 days, or only until the browser closes', async () => {
    await register(browser());
    const remembered = await login(browser()).expect(200);
    expect(remembered.headers['set-cookie'][0]).toMatch(/Max-Age=2592000/);

    const once = await login(browser(), { remember: false }).expect(200);
    expect(once.headers['set-cookie'][0]).not.toMatch(/Max-Age|Expires/);
    const newest = await Session.findOne().sort({ createdAt: -1 }).lean();
    const hoursLeft = (newest.expiresAt - Date.now()) / 3_600_000;
    expect(hoursLeft).toBeGreaterThan(11.9);
    expect(hoursLeft).toBeLessThanOrEqual(12);
  });

  it('signs nobody in with an expired session', async () => {
    const client = browser();
    await register(client).expect(201);
    await Session.updateMany({}, { expiresAt: new Date(Date.now() - 1000) });
    expect(await me(client)).toBeNull();
    await client.get('/api/v1/home').expect(401);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    await register(browser());
    const wrong = await login(browser(), { password: 'nope nope' }).expect(401);
    const unknown = await login(browser(), { email: 'nobody@example.com' }).expect(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it('allows one account per email, even at the same moment', async () => {
    const results = await Promise.all([register(browser()), register(browser())]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  });

  it.each([
    ['name', { name: ' ' }],
    ['email', { email: 'nope' }],
    ['email', { email: { $gt: '' } }],
    ['phone', { phone: '12345' }],
    ['gender', { gender: 'x' }],
    ['password', { password: 'short' }],
  ])('points at a bad %s', async (field, extra) => {
    const res = await register(browser(), extra).expect(400);
    expect(res.body.error.details[0].field).toBe(field);
  });

  it('ignores a role sent with registration', async () => {
    expect((await register(browser(), { role: 'admin' })).body.data.role).toBe('user');
  });

  it('stops guessing one account after ten wrong passwords', async () => {
    const client = browser();
    await register(client);
    for (let i = 0; i < 10; i += 1) await login(client, { password: 'wrong wrong' }).expect(401);
    await login(client).expect(429);
  }, 20_000); // each try costs a real password hash

  it('uses a locked-down cookie in production', async () => {
    const res = await register(browser({ isProduction: true }));
    expect(res.headers['set-cookie'][0]).toMatch(/^__Host-mana=.*Path=\/;.*Secure/);
  });
});

describe('sessions', () => {
  it('signs out every device', async () => {
    const [phone, laptop] = [browser(), browser()];
    await register(phone);
    await login(laptop).expect(200);
    await phone.post('/api/v1/auth/logout-all').expect(204);
    expect(await me(laptop)).toBeNull();
  });

  it('refuses an expired session', async () => {
    const client = browser();
    await register(client);
    await Session.updateMany({}, { expiresAt: new Date(Date.now() - 1000) });
    expect(await me(client)).toBeNull();
  });
});

describe('Google sign-in', () => {
  const identity = { googleId: 'g-1', email: RAVI.email, name: 'Ravi G' };
  const withGoogle = () => browser({}, { verifyGoogle: async () => identity });
  const google = (client) => client.post('/api/v1/auth/google').send({ credential: 'signed-token' });

  it('creates an account once', async () => {
    const first = await google(withGoogle()).expect(200);
    const second = await google(withGoogle()).expect(200);
    expect(second.body.data.id).toBe(first.body.data.id);
  });

  it('takes an unproven password account back from whoever registered the email', async () => {
    const stranger = browser();
    await register(stranger);
    await google(withGoogle()).expect(200);
    expect(await me(stranger)).toBeNull();
    await login(browser()).expect(401);
    expect(await User.countDocuments()).toBe(1);
  });

  it('refuses a token Google did not sign', async () => {
    await google(browser({ googleClientId: 'our-client' })).expect(401);
  });

  it('says so when it is not set up', async () => {
    await google(browser()).expect(503);
    const { body } = await browser().get('/api/v1/auth/options');
    expect(body.data).toEqual({
      googleClientId: null,
      uploads: true,
      sample: false,
      registration: true,
      maintenance: false,
      switchedOff: [],
    });
  });
});
