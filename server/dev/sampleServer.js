/** `npm run dev:sample`: the real API on a throwaway in-memory database filled with sample data. */
import { MongoMemoryServer } from 'mongodb-memory-server';
import { loadEnv } from '../src/config/env.js';
import { connect } from '../src/db/connect.js';
import { start } from '../src/start.js';
import { seedMoreSampleData } from './moreSampleData.js';
import { seedSampleData } from './sampleData.js';

const mongo = await MongoMemoryServer.create();
// Whatever server/.env says, sample data only ever goes to the throwaway database.
const config = loadEnv({ ...process.env, NODE_ENV: 'development', MONGODB_URI: mongo.getUri('mana_sample') });
await connect(config.mongoUri);
await seedSampleData();
await seedMoreSampleData();
// SITE_DIR: also serve a built client, as production does (e2e/site.mjs).
start({ ...config, isSample: true, siteDir: process.env.SITE_DIR }, () => mongo.stop());
