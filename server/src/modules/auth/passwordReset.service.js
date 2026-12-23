import { createHash, randomBytes } from 'node:crypto';
import { AppError } from '../../utils/AppError.js';
import { User } from '../users/user.model.js';
import { hashPassword } from './password.js';
import { PasswordReset } from './passwordReset.model.js';
import { endAllSessions } from './sessions.js';

const LIFETIME_MINUTES = 30;
const hash = (token) => createHash('sha256').update(token).digest('hex');
const escapeHtml = (text) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const message = ({ name, email }, link) => ({
  to: { name, email },
  subject: 'Reset your ManaTenali password',
  text: `Hello ${name},

Someone asked to reset the password of your ManaTenali account. To choose a new one, open this link within ${LIFETIME_MINUTES} minutes. It works once.

${link}

If this was not you, ignore this email: your password stays the same.`,
  html: `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#202820;max-width:480px">
<p>Hello ${escapeHtml(name)},</p>
<p>Someone asked to reset the password of your ManaTenali account. To choose a new one, press the button within ${LIFETIME_MINUTES} minutes. It works once.</p>
<p><a href="${link}" style="display:inline-block;background:#087c32;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:24px">Choose a new password</a></p>
<p>If the button does not work, copy this address into your browser:<br>${link}</p>
<p>If this was not you, ignore this email: your password stays the same.</p>
</div>`,
});

/** Emails a link when the address has an account. The caller must not say, or show by its timing, whether it does. */
export async function sendResetLink(email, { appOrigin, sendMail }) {
  const user = await User.findOne({ email, status: { $ne: 'suspended' } });
  if (!user) return;
  const token = randomBytes(32).toString('base64url');
  await PasswordReset.create({
    tokenHash: hash(token),
    userId: user._id,
    expiresAt: new Date(Date.now() + LIFETIME_MINUTES * 60_000),
  });
  // After the #, so the token is never sent to a server or written in its logs.
  await sendMail(message(user, `${appOrigin}/reset-password#token=${token}`));
}

/** Sets the new password, uses up every link of that person and signs out all their devices. */
export async function resetPassword({ token, password }) {
  const passwordHash = await hashPassword(password);
  const reset = await PasswordReset.findOneAndDelete({
    tokenHash: hash(token),
    expiresAt: { $gt: new Date() },
  });
  // The link reached their inbox, so the address is proved to be theirs.
  const user =
    reset &&
    (await User.findByIdAndUpdate(
      reset.userId,
      { passwordHash, emailVerified: true },
      { returnDocument: 'after' },
    ));
  if (!user) throw AppError.invalid('This link has expired or was already used. Ask for a new one.');
  await PasswordReset.deleteMany({ userId: user._id });
  await endAllSessions(user._id);
  return user;
}
