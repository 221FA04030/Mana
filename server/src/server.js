import { loadEnv } from './config/env.js';
import { connect } from './db/connect.js';
import { start } from './start.js';

const config = loadEnv();
await connect(config.mongoUri);
start(config);
