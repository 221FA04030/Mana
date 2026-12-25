/**
 * Where demo content may go: a database of its own, beside the real one on the same cluster.
 * The name is fixed here and replaces whichever one MONGODB_URI gives, so no setting can point the seed
 * at the real database.
 */
import mongoose from 'mongoose';
import { loadEnv } from '../../src/config/env.js';
import { connect } from '../../src/db/connect.js';
import { moveOldStalls } from '../../src/modules/streetfood/moveOldStalls.js';
import { User } from '../../src/modules/users/user.model.js';

export const DEMO_DATABASE = 'mana_demo';

/** Stops before the first write unless this is an empty database or one the seed made. */
export async function assertDemoDatabase(connection) {
  if (process.env.NODE_ENV === 'production') throw new Error('Demo content is never seeded in production.');
  if (connection.name !== DEMO_DATABASE) {
    throw new Error(`Refusing to seed "${connection.name}": demo content only goes to "${DEMO_DATABASE}".`);
  }
  if ((await User.exists({})) && !(await User.exists({ isSample: true }))) {
    throw new Error(`"${DEMO_DATABASE}" holds accounts that are not demo accounts. Nothing was changed.`);
  }
}

/** The settings from server/.env, or ends the command with a plain reason. */
export function demoConfig(source = process.env) {
  try {
    if (source.NODE_ENV === 'production') throw new Error('Demo content is never used in production.');
    return loadEnv(source);
  } catch (err) {
    console.error(`${err.message}\nSettings are read from server/.env; server/.env.example lists them.`);
    process.exit(1);
  }
}

/** Connects to the demo database, or ends the command with a plain reason. */
export async function openDemoDatabase({ mongoUri }) {
  try {
    await connect(mongoUri, { dbName: DEMO_DATABASE });
    await assertDemoDatabase(mongoose.connection);
    await moveOldStalls(); // from a seed made before street food had its own collection
  } catch (err) {
    console.error(`Could not open the demo database: ${err.message}`);
    if (err.name === 'MongooseServerSelectionError') {
      console.error(
        'Check your internet connection, MONGODB_URI in server/.env, and the IP access list in Atlas.',
      );
    }
    await mongoose.disconnect();
    process.exit(1);
  }
}
