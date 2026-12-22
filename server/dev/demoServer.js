/** `npm run dev:demo`: the real API on the demo database that `npm run seed:demo` fills. */
import { start } from '../src/start.js';
import { demoConfig, openDemoDatabase } from './demo/database.js';

const config = demoConfig();
await openDemoDatabase(config);
start({ ...config, isSample: true, siteDir: process.env.SITE_DIR });
