/**
 * `node --env-file=.env dev/demoPreview.js`: the demo content on a throwaway in-memory database. It writes to no
 * real database; the photos are the ones `npm run seed:demo` uploaded, only looked at.
 */
import { MongoMemoryServer } from 'mongodb-memory-server';
import { loadEnv } from '../src/config/env.js';
import { connect } from '../src/db/connect.js';
import { hashPassword } from '../src/modules/auth/password.js';
import { start } from '../src/start.js';
import { buildDemo } from './demo/build.js';

const mongo = await MongoMemoryServer.create();
const config = loadEnv({
  ...process.env,
  NODE_ENV: 'development',
  MONGODB_URI: mongo.getUri('mana_preview'),
});
await connect(config.mongoUri);
const { records } = buildDemo({ passwordHash: await hashPassword('preview only') });
for (const Model of new Set(records.map((record) => record.Model))) {
  await Model.insertMany(records.filter((record) => record.Model === Model).map(({ doc }) => doc));
}
start({ ...config, isSample: true }, () => mongo.stop());
