import { AppError } from '../../utils/AppError.js';
import { User } from '../users/user.model.js';
import { hashPassword, verifyPassword } from './password.js';
import { endAllSessions } from './sessions.js';

const DUPLICATE_KEY = 11000;

export async function register({ name, email, password }) {
  const passwordHash = await hashPassword(password);
  try {
    return await User.create({ name, email, passwordHash });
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
  return user;
}

export async function signInWithGoogle({ googleId, email, name }) {
  const known = await User.findOne({ googleId });
  if (known) return known;

  const sameEmail = await User.findOne({ email: email.toLowerCase() }).select('+googleId');
  if (!sameEmail) {
    return User.create({
      name: (name ?? email.split('@')[0]).slice(0, 60),
      email,
      googleId,
      emailVerified: true,
    });
  }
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
