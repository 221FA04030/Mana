import { Router } from 'express';
import { z } from 'zod';
import { validBody, validIds } from '../../middleware/validate.js';
import { AppError } from '../../utils/AppError.js';
import { isStaff } from '../access/access.js';
import { recordAudit } from '../audit/audit.js';
import { proveOwnAccount } from '../auth/auth.service.js';
import { requireUser } from '../auth/sessions.js';
import { deletePhotos, ownsPhoto } from '../uploads/cloudinary.js';
import { countActivity } from './activity.js';
import * as blocks from './blocks.service.js';
import { eraseAccount } from './erase.js';
import { User } from './user.model.js';
import { toPrivateUser, toProfile } from './user.view.js';

// Strict: an attempt to set anything else (a role, say) is refused, not ignored.
const updateBody = z.strictObject({
  name: z.string().trim().min(2, 'Enter your name').max(60, 'Use at most 60 characters').optional(),
  locality: z.string().trim().max(60).nullable().optional(),
  avatarId: z.string().max(200).nullable().optional(),
});

const deleteBody = z.strictObject({ password: z.string().max(128).default('') });

export function usersRoutes({ config, sessions, limits }) {
  const router = Router();
  const withId = validIds('id');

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

  /** The person's own account, for good, with everything they published. */
  router.delete('/me', requireUser, limits.confirm, validBody(deleteBody), async (req, res) => {
    const { user, session } = req;
    const wasStaff = isStaff(user);
    const account = await proveOwnAccount(user, session, req.valid.body.password);
    await eraseAccount(account, config);
    if (wasStaff) {
      const target = {
        targetKind: 'user',
        targetId: user._id,
        targetUserId: user._id,
        targetName: user.name,
      };
      await recordAudit(user, { ...target, action: 'user.delete' });
    }
    await sessions.end(req, res);
    res.status(204).end();
  });

  router.get('/blocked', requireUser, async (req, res) => {
    res.json({ data: await blocks.listBlocked(req.user, config) });
  });
  router.put('/:id/block', requireUser, withId, async (req, res) => {
    await blocks.block(req.user, req.valid.params.id);
    res.status(204).end();
  });
  router.delete('/:id/block', requireUser, withId, async (req, res) => {
    await blocks.unblock(req.user, req.valid.params.id);
    res.status(204).end();
  });

  router.get('/:id', withId, async (req, res) => {
    const user = await User.findById(req.valid.params.id).lean();
    if (!user) throw AppError.notFound();
    const isBlocked = await blocks.hasBlocked(req.user._id, user._id);
    res.json({ data: { ...toProfile(user, config), isBlocked } });
  });

  return router;
}
