/**
 * `npm run seed:demo`: fills the separate demo database with a complete, made-up town.
 * Safe to run again: it refreshes the dates and restores the demo records. See README.
 */
import mongoose from 'mongoose';
import { hashPassword } from '../src/modules/auth/password.js';
import { buildDemo } from './demo/build.js';
import { LOGINS } from './demo/content/people.js';
import { DEMO_DATABASE, demoConfig, openDemoDatabase } from './demo/database.js';
import { uploadPhotos } from './demo/photos.js';
import { seedDemo } from './demo/seed.js';

const password = process.env.DEMO_PASSWORD ?? '';
if (password.length < 8) {
  console.error('Set DEMO_PASSWORD (at least 8 characters) in server/.env: demo accounts sign in with it.');
  process.exit(1);
}
const config = demoConfig();
const { records, photos } = buildDemo({
  passwordHash: await hashPassword(password),
  withPhotos: Boolean(config.cloudinary),
});

await openDemoDatabase(config);
try {
  console.log(`Database: ${DEMO_DATABASE}`);
  console.table(await seedDemo(records));
} finally {
  await mongoose.disconnect();
}

if (config.cloudinary) {
  // The records are in place by now: without its photos the site still works, and shows icons.
  try {
    const { added, failed } = await uploadPhotos(config.cloudinary, photos);
    console.log(`Photos: ${photos.length} in use, ${added} uploaded now, ${failed.length} failed.`);
    for (const problem of failed) console.error(`  ${problem}`);
  } catch (err) {
    console.error(
      `Photos: could not be checked (${err.message}). Pages show icons for any that are missing.`,
    );
  }
} else {
  console.log('Photos: skipped, because CLOUDINARY_* is not set. Pages show icons instead.');
}
console.log(`Sign in with DEMO_PASSWORD as ${Object.values(LOGINS).join(', ')}.`);
