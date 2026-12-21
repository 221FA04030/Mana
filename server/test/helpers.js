import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, inject } from 'vitest';
import { createApp } from '../src/app.js';
import { connect } from '../src/db/connect.js';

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
