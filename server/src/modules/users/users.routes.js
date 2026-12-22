import { Router } from 'express';
import { z } from 'zod';
import { validBody, validIds } from '../../middleware/validate.js';
import { AppError } from '../../utils/AppError.js';
import { requireUser } from '../auth/sessions.js';
import { deletePhotos, ownsPhoto } from '../uploads/cloudinary.js';
import { countActivity } from './activity.js';
import { User } from './user.model.js';
import { toPrivateUser, toProfile } from './user.view.js';

// Strict: an attempt to set anything else (a role, say) is refused, not ignored.
const updateBody = z.strictObject({
  name: z.string().trim().min(2, 'Enter your name').max(60, 'Use at most 60 characters').optional(),
  locality: z.string().trim().max(60).nullable().optional(),
  avatarId: z.string().max(200).nullable().optional(),
});

export function usersRoutes({ config }) {
  const router = Router();

  router.patch('/me', requireUser, validBody(updateBody), async (req, res) => {
    const { user } = req;
    const changes = req.valid.body;
    if (changes.avatarId && !ownsPhoto(changes.avatarId, 'avatar', user._id)) {
      throw AppError.invalid('Choose a photo you uploaded.');
    }
    const replaced = 'avatarId' in changes && changes.avatarId !== user.avatarId ? user.avatarId : null;
    for (const [field, value] of Object.entries(changes)) user[field] = value ?? undefined;
    await user.save();
    await deletePhotos(config, [replaced]);
    res.json({ data: toPrivateUser(user, config) });
  });

  /** The numbers on the person's own profile. */
  router.get('/me/activity', requireUser, async (req, res) => {
    res.json({ data: await countActivity(req.user._id) });
  });

  router.get('/:id', validIds('id'), async (req, res) => {
    const user = await User.findById(req.valid.params.id).lean();
    if (!user) throw AppError.notFound();
    res.json({ data: toProfile(user, config) });
  });

  return router;
}
