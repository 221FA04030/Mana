import { Router } from 'express';
import { z } from 'zod';
import { validBody } from '../../middleware/validate.js';
import { AppError } from '../../utils/AppError.js';
import { requireUser } from '../auth/sessions.js';
import { signUpload } from './cloudinary.js';

/** What a photo is for. Each later module (posts, listings) adds its own. */
const signBody = z.object({ purpose: z.enum(['avatar']) });

export function uploadsRoutes({ config, limits }) {
  const router = Router();
  router.post('/sign', requireUser, limits.uploads, validBody(signBody), (req, res) => {
    if (!config.cloudinary) throw AppError.unavailable('Photo uploads are not available yet.');
    res.json({ data: signUpload(config.cloudinary, req.valid.body.purpose, req.user._id) });
  });
  return router;
}
