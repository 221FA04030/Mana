import { createHash, randomBytes, randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, inject } from 'vitest';
import { createApp } from '../src/app.js';
import { connect } from '../src/db/connect.js';
import { Session } from '../src/modules/auth/session.model.js';
import { User } from '../src/modules/users/user.model.js';

export const ORIGIN = 'http://localhost:5180';
export const config = {
  isProduction: false,
  appOrigin: ORIGIN,
  trustProxy: 0,
  cloudinary: { cloudName: 'demo', apiKey: 'key', apiSecret: 'top-secret' },
};

/** Connects this file to a fresh database and empties it before each test. */
export function useDatabase() {
  beforeAll(() => connect(inject('mongoUri'), { dbName: `t_${randomUUID().slice(0, 8)}` }));
  beforeEach(() => Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany({}))));
  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
}

/** A browser-like client that keeps cookies. */
export const browser = (overrides, deps) =>
  request.agent(createApp({ ...config, ...overrides }, deps)).set('Origin', ORIGIN);

export const RAVI = { name: 'Ravi Teja', email: 'ravi@example.com', password: 'correct horse' };

/** Signs up a new person; `data` is what the API said about them. */
export async function signUp(name = 'Ravi Teja', overrides) {
  const client = browser(overrides);
  const email = `${name.toLowerCase().replace(/\W/g, '.')}@example.com`;
  const { body } = await client
    .post('/api/v1/auth/register')
    .send({ ...RAVI, name, email })
    .expect(201);
  return { client, ...body.data };
}

export async function signUpAdmin() {
  const { client, id } = await signUp('Admin One');
  await User.updateOne({ _id: id }, { role: 'admin' });
  return client;
}

/**
 * A signed-in member who owns nothing: what "anyone" sees, now that only members see Mana Tenali.
 * The session is written directly, which skips the slow password hashing of a real sign-up.
 */
export async function member(overrides) {
  const user = await User.create({ name: 'Mira Member', email: `${randomUUID()}@example.com` });
  const token = randomBytes(32).toString('base64url');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  await Session.create({ tokenHash, userId: user._id, expiresAt: new Date(Date.now() + 3_600_000) });
  return browser(overrides).set('Cookie', `mana=${token}`);
}
