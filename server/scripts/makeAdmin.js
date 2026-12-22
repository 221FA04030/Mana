/**
 * Gives an existing account admin access, for whoever runs the server:
 *   npm run make-super-admin -w server -- someone@example.com   full access, including roles and settings
 *   npm run make-admin -w server -- someone@example.com         the restricted Admin role
 * The first Super Admin can only be made here: no page or API gives that role to anyone until there is one.
 */
import mongoose from 'mongoose';
import { loadEnv } from '../src/config/env.js';
import { connect } from '../src/db/connect.js';
import { SUPER_ADMIN } from '../src/modules/access/permissions.js';
import { recordAudit } from '../src/modules/audit/audit.js';
import { endAllSessions } from '../src/modules/auth/sessions.js';
import { ROLES, User } from '../src/modules/users/user.model.js';

const words = process.argv.slice(2);
const isSuper = words.includes('--super');
const email = words
  .find((word) => !word.startsWith('--'))
  ?.trim()
  .toLowerCase();
if (!email) {
  console.error('Give the email of an existing account.');
  process.exit(1);
}
const role = isSuper ? SUPER_ADMIN : ROLES.ADMIN;
await connect(loadEnv().mongoUri);
const before = await User.findOne({ email });
if (before) {
  if (before.role === SUPER_ADMIN && !isSuper) {
    console.error(
      'This account is a Super Admin. Change its role on the admin pages, where the last one is kept.',
    );
    await mongoose.disconnect();
    process.exit(1);
  }
  await User.updateOne({ _id: before._id }, { role });
  await endAllSessions(before._id); // a device signed in earlier must not gain access by itself
  await recordAudit(before, {
    action: 'role.assign',
    targetKind: 'user',
    targetId: before._id,
    targetUserId: before._id,
    targetName: before.name,
    note: 'From the server command line',
    detail: { from: before.role, to: role },
  });
}
await mongoose.disconnect();
if (!before) {
  console.error('No account has that email. Sign up on the site first.');
  process.exit(1);
}
console.log(
  `${before.name} (joined ${before.createdAt.toISOString().slice(0, 10)}) is now ${isSuper ? 'a Super Admin' : 'an admin'}. Sign in again to use it.`,
);
