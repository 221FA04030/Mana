import { Router } from 'express';
import { z } from 'zod';
import { validBody } from '../../middleware/validate.js';
import { AppError } from '../../utils/AppError.js';
import { toPrivateUser } from '../users/user.view.js';
import * as auth from './auth.service.js';
import { endAllSessions, requireUser } from './sessions.js';

const email = z.string('Enter your email').trim().toLowerCase().max(254).pipe(z.email('Enter a valid email'));

const registerBody = z.object({
  name: z.string('Enter your name').trim().min(2, 'Enter your name').max(60, 'Use at most 60 characters'),
  email,
  password: z
    .string('Choose a password')
    .min(8, 'Use at least 8 characters')
    .max(128, 'Use at most 128 characters'),
  remember: z.boolean().optional(),
});
const signInBody = z.object({
  email,
  password: z.string('Enter your password').min(1, 'Enter your password').max(128),
  remember: z.boolean().optional(),
});
const googleBody = z.object({ credential: z.string().min(1).max(4096) });

export function authRoutes({ config, sessions, limits, verifyGoogle }) {
  const router = Router();

  async function welcome(res, user, status = 200, { remember } = {}) {
    await sessions.start(res, user._id, { remember });
    res.status(status).json({ data: toPrivateUser(user, config) });
  }

  router.get('/options', (_req, res) => {
    res.json({
      data: {
        googleClientId: config.googleClientId ?? null,
        uploads: Boolean(config.cloudinary),
        sample: Boolean(config.isSample),
      },
    });
  });

  router.get('/me', (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({ data: req.user ? toPrivateUser(req.user, config) : null });
  });

  router.post('/register', limits.auth, validBody(registerBody), async (req, res) => {
    await welcome(res, await auth.register(req.valid.body), 201, req.valid.body);
  });

  router.post('/login', limits.auth, validBody(signInBody), limits.account, async (req, res) => {
    await welcome(res, await auth.signIn(req.valid.body), 200, req.valid.body);
  });

  router.post('/google', limits.auth, validBody(googleBody), async (req, res) => {
    if (!verifyGoogle) throw AppError.unavailable('Google sign-in is not available.');
    await welcome(res, await auth.signInWithGoogle(await verifyGoogle(req.valid.body.credential)));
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

  return router;
}
