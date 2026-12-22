/** `npm run clear:demo`: removes the demo records from the demo database, and nothing else. See README. */
import mongoose from 'mongoose';
import { clearDemo } from './demo/clear.js';
import { DEMO_DATABASE, demoConfig, openDemoDatabase } from './demo/database.js';

await openDemoDatabase(demoConfig());
try {
  console.log(`Database: ${DEMO_DATABASE}. Removed:`);
  console.table(await clearDemo());
} finally {
  await mongoose.disconnect();
}
console.log('Photos stay in Cloudinary, ready for the next `npm run seed:demo`.');
