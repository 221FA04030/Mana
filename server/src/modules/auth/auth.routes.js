import { Router } from 'express';
import { z } from 'zod';
import { validBody, validIds } from '../../middleware/validate.js';
import { AppError } from '../../utils/AppError.js';
import { isStaff, loadAccess } from '../access/access.js';
import { count } from '../analytics/track.js';
import { recordAudit } from '../audit/audit.js';
import { GENDERS, User } from '../users/user.model.js';
import { toPrivateUser } from '../users/user.view.js';
import * as auth from './auth.service.js';
import { resetPassword, sendResetLink } from './passwordReset.service.js';
import { Session } from './session.model.js';
import { endAllSessions, endOtherSessions, requireUser } from './sessions.js';

const email = z.string('Enter your email').trim().toLowerCase().max(254).pipe(z.email('Enter a valid email'));

const newPassword = z
  .string('Choose a password')
  .min(8, 'Use at least 8 characters')
  .max(128, 'Use at most 128 characters');
const password = z.string('Enter your password').min(1, 'Enter your password').max(128);
const confirmBody = z.strictObject({ password });
const passwordBody = z.strictObject({ password, newPassword });

const registerBody = z.object({
  name: z.string('Enter your name').trim().min(2, 'Enter your name').max(60, 'Use at most 60 characters'),
  email,
  gender: z.enum(GENDERS, 'Choose one').optional(),
  password: newPassword,
  remember: z.boolean().optional(),
});
const signInBody = z.object({ email, password, remember: z.boolean().optional() });
const forgotBody = z.strictObject({ email });
const resetBody = z.strictObject({ token: z.string().min(20).max(100), password: newPassword });
const googleBody = z.object({ credential: z.string().min(1).max(4096) });

export function authRoutes({ config, sessions, limits, verifyGoogle, sendMail }) {
  const router = Router();

  async function welcome(req, res, user, status = 200, { remember } = {}) {
    await sessions.start(res, user._id, { remember, device: req.get('user-agent') });
    await User.updateOne({ _id: user._id }, { lastLoginAt: new Date() }, { timestamps: false });
    await loadAccess(user);
    count('login');
    res.status(status).json({ data: toPrivateUser(user, config) });
  }

  router.get('/options', (req, res) => {
    const { settings } = req;
    res.json({
      data: {
        googleClientId: config.googleClientId ?? null,
        passwordReset: Boolean(sendMail),
        uploads: Boolean(config.cloudinary) && settings.uploads,
        supportEmail: config.supportEmail ?? null,
        sample: Boolean(config.isSample),
        registration: settings.registration,
        maintenance: settings.maintenance ? settings.maintenanceMessage || true : false,
        switchedOff: Object.keys(settings.features).filter((name) => settings.features[name] === false),
      },
    });
  });

  router.get('/me', (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({ data: req.user ? toPrivateUser(req.user, config) : null });
  });

  router.post('/register', limits.auth, validBody(registerBody), async (req, res) => {
    await welcome(req, res, await auth.register(req.valid.body, req.settings), 201, req.valid.body);
  });

  router.post('/login', limits.auth, validBody(signInBody), limits.account, async (req, res) => {
    await welcome(req, res, await auth.signIn(req.valid.body), 200, req.valid.body);
  });

  // The same answer at the same speed for every address, so nobody can find out who has an account.
  router.post('/forgot-password', limits.auth, validBody(forgotBody), limits.reset, (req, res) => {
    if (!sendMail) throw AppError.unavailable('Password reset emails are not available right now.');
    res.status(202).json({ data: { sent: true } });
    sendResetLink(req.valid.body.email, { appOrigin: config.appOrigin, sendMail }).catch((err) =>
      console.error('Password reset email not sent:', err.message),
    );
  });

  router.post('/reset-password', limits.auth, validBody(resetBody), async (req, res) => {
    const user = await resetPassword(req.valid.body);
    await loadAccess(user);
    if (isStaff(user)) await recordAudit(user, { action: 'account.password' });
    res.status(204).end();
  });

  router.post('/google', limits.auth, validBody(googleBody), async (req, res) => {
    if (!verifyGoogle) throw AppError.unavailable('Google sign-in is not available.');
    const identity = await verifyGoogle(req.valid.body.credential);
    await welcome(req, res, await auth.signInWithGoogle(identity, req.settings));
  });

  router.post('/logout', async (req, res) => {
    await sessions.end(req, res);
    res.status(204).end();
  });

  router.post('/logout-all', requireUser, async (req, res) => {
    await endAllSessions(req.user._id);
    await sessions.end(req, res);
    res.status(204).end();
  });

  router.post('/confirm', requireUser, limits.confirm, validBody(confirmBody), async (req, res) => {
    await auth.confirmPassword(req.user, req.session, req.valid.body.password);
    res.status(204).end();
  });
  router.post('/password', requireUser, limits.confirm, validBody(passwordBody), async (req, res) => {
    await auth.changePassword(req.user, req.session, req.valid.body);
    if (isStaff(req.user)) await recordAudit(req.user, { action: 'account.password' });
    res.status(204).end();
  });

  router.get('/sessions', requireUser, async (req, res) => {
    const live = { userId: req.user._id, expiresAt: { $gt: new Date() } };
    const found = await Session.find(live).sort({ createdAt: -1 }).limit(50).lean();
    const data = found.map(({ _id, device, createdAt, expiresAt }) => ({
      id: String(_id),
      device: device ?? null,
      createdAt,
      expiresAt,
      isThis: String(_id) === String(req.session._id),
    }));
    res.json({ data });
  });
  router.post('/sessions/end-others', requireUser, async (req, res) => {
    await endOtherSessions(req.user._id, req.session._id);
    res.status(204).end();
  });
  router.delete('/sessions/:id', requireUser, validIds('id'), async (req, res) => {
    await Session.deleteOne({ _id: req.valid.params.id, userId: req.user._id });
    res.status(204).end();
  });

  return router;
}
