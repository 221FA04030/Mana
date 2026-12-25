/**
 * The site's API for pictures.mjs, as server/dev/demoPreview.js runs it: the demo content on a throwaway in-memory
 * database. Only what has a photo is there. Photos come from the ones `npm run seed:demo` uploaded and are only looked at.
 */
import { MongoMemoryServer } from 'mongodb-memory-server';
import { buildDemo } from '../../server/dev/demo/build.js';
import { loadEnv } from '../../server/src/config/env.js';
import { connect } from '../../server/src/db/connect.js';
import { hashPassword } from '../../server/src/modules/auth/password.js';
import { start } from '../../server/src/start.js';

const WITH_PHOTOS = ['listings', 'streetfoodlistings', 'places', 'events'];

const mongo = await MongoMemoryServer.create();
const config = loadEnv({
  ...process.env,
  NODE_ENV: 'development',
  MONGODB_URI: mongo.getUri('mana_pictures'),
});
await connect(config.mongoUri);
const { records, photos } = buildDemo({ passwordHash: await hashPassword('preview only') });
// Every record has its own copy of a photo; the originals are always there.
const original = new Map(photos.map(({ id, photo }) => [id, `mana/demo/${photo}`]));
for (const Model of new Set(records.map((record) => record.Model))) {
  const name = Model.collection.name;
  const docs = records
    .filter((record) => record.Model === Model)
    .map(({ doc }) =>
      name === 'streetfoodlistings' ? { ...doc, photoIds: doc.photoIds?.map((id) => original.get(id)) } : doc,
    )
    .filter((doc) => !WITH_PHOTOS.includes(name) || doc.photoIds?.length);
  await Model.insertMany(docs);
}
start(config, () => mongo.stop());
