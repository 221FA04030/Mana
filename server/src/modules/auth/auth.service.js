import { AppError } from '../../utils/AppError.js';
import { User } from '../users/user.model.js';
import { hashPassword, verifyPassword } from './password.js';
import { PasswordReset } from './passwordReset.model.js';
import { Session } from './session.model.js';
import { endAllSessions, endOtherSessions } from './sessions.js';

const DUPLICATE_KEY = 11000;

/** Said only to someone who proved the account is theirs. */
function assertNotSuspended(user) {
  if (user.status === 'suspended') {
    throw AppError.forbidden(
      'This account is suspended. Contact Mana Tenali if you think this is a mistake.',
    );
  }
  return user;
}

const assertOpen = ({ registration }) => {
  if (!registration) throw AppError.forbidden('New accounts are not being accepted right now.');
};

export async function register({ name, email, gender, password }, settings) {
  assertOpen(settings);
  const passwordHash = await hashPassword(password);
  try {
    return await User.create({ name, email, gender, passwordHash });
  } catch (err) {
    if (err.code !== DUPLICATE_KEY) throw err;
    const message = 'An account with this email already exists. Sign in instead.';
    throw AppError.conflict(message, [{ field: 'email', message }]);
  }
}

export async function signIn({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!(await verifyPassword(password, user?.passwordHash))) {
    throw AppError.signedOut('The email or password is not right.');
  }
  return assertNotSuspended(user);
}

export async function signInWithGoogle({ googleId, email, name }, settings) {
  const known = await User.findOne({ googleId });
  if (known) return assertNotSuspended(known);

  const sameEmail = await User.findOne({ email: email.toLowerCase() }).select('+googleId');
  if (!sameEmail) {
    assertOpen(settings);
    return User.create({
      name: (name ?? email.split('@')[0]).slice(0, 60),
      email,
      googleId,
      emailVerified: true,
    });
  }
  assertNotSuspended(sameEmail);
  if (sameEmail.googleId) throw AppError.conflict('This email is linked to a different Google account.');
  // Nobody ever proved they own this address, so whoever set the password may not be its owner.
  // Google has now proved it: drop that password and sign its devices out.
  if (!sameEmail.emailVerified) {
    sameEmail.passwordHash = undefined;
    await endAllSessions(sameEmail._id);
  }
  sameEmail.set({ googleId, emailVerified: true });
  return sameEmail.save();
}

const checkOwnPassword = async (userId, password) => {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user.passwordHash) {
    throw AppError.invalid('This account signs in with Google. Sign out and in again to confirm it is you.');
  }
  if (!(await verifyPassword(password, user.passwordHash))) {
    const message = 'That is not your password.';
    throw AppError.invalid(message, [{ field: 'password', message }]);
  }
  return user;
};

const RECENT_MS = 15 * 60 * 1000;

/** Before the account goes for good: the password again or, with Google only, a sign-in a moment ago. */
export async function proveOwnAccount(user, session, password) {
  const account = await User.findById(user._id).select('+passwordHash');
  if (account.passwordHash) return checkOwnPassword(user._id, password);
  if (Date.now() - new Date(session.createdAt).getTime() > RECENT_MS)
    throw AppError.invalid('Sign out and in again with Google, then delete your account within 15 minutes.');
  return account;
}

/** The person at the keyboard proves again that the account is theirs. */
export async function confirmPassword(user, session, password) {
  await checkOwnPassword(user._id, password);
  await Session.updateOne({ _id: session._id }, { confirmedAt: new Date() });
}

/** Signs out every other device: whoever knew the old password is out. */
export async function changePassword(user, session, { password, newPassword }) {
  const account = await checkOwnPassword(user._id, password);
  account.passwordHash = await hashPassword(newPassword);
  await account.save();
  await PasswordReset.deleteMany({ userId: user._id }); // an emailed link must not undo this
  await endOtherSessions(user._id, session._id);
  await Session.updateOne({ _id: session._id }, { confirmedAt: new Date() });
}
