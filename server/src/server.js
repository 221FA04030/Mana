import { loadEnv } from './config/env.js';
import { connect } from './db/connect.js';
import { keepAwake } from './keepAwake.js';
import { moveOldStalls } from './modules/streetfood/moveOldStalls.js';
import { start } from './start.js';

const config = loadEnv();
await connect(config.mongoUri);
try {
  const moved = await moveOldStalls();
  if (moved) console.log(`Moved ${moved} street food places to their own collection.`);
} catch (err) {
  console.error('Old street food not moved; trying again at the next start:', err); // the rest of the site still works
}
start(config);
keepAwake(config.keepAwakeUrl);
