/** `npm run dev:sample`: the real API on a throwaway in-memory database filled with sample data. */
import { MongoMemoryServer } from 'mongodb-memory-server';
import { loadEnv } from '../src/config/env.js';
import { connect } from '../src/db/connect.js';
import { start } from '../src/start.js';
import { seedSampleData } from './sampleData.js';

const mongo = await MongoMemoryServer.create();
// Whatever server/.env says, sample data only ever goes to the throwaway database.
const config = loadEnv({ ...process.env, NODE_ENV: 'development', MONGODB_URI: mongo.getUri('mana_sample') });
await connect(config.mongoUri);
await seedSampleData();
start({ ...config, isSample: true }, () => mongo.stop());
