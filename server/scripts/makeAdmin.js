/** `npm run make-admin -w server -- someone@example.com`: lets an existing account approve businesses. */
import mongoose from 'mongoose';
import { loadEnv } from '../src/config/env.js';
import { connect } from '../src/db/connect.js';
import { ROLES, User } from '../src/modules/users/user.model.js';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('Give the email of an existing account.');
  process.exit(1);
}
await connect(loadEnv().mongoUri);
const user = await User.findOneAndUpdate({ email }, { role: ROLES.ADMIN });
await mongoose.disconnect();
if (!user) {
  console.error('No account has that email. Sign up on the site first.');
  process.exit(1);
}
console.log(`${user.name} is now an admin.`);
