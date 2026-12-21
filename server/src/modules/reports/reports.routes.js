import { Router } from 'express';
import { z } from 'zod';
import { objectId, validBody } from '../../middleware/validate.js';
import { AppError } from '../../utils/AppError.js';
import { requireUser } from '../auth/sessions.js';
import { Event } from '../events/event.model.js';
import { Listing } from '../listings/listing.model.js';
import { Place } from '../places/place.model.js';
import { Post } from '../posts/post.model.js';
import { Promotion } from '../promotions/promotion.model.js';
import { Report, REPORT_REASONS } from './report.model.js';

const TARGETS = { post: Post, listing: Listing, place: Place, event: Event, promotion: Promotion };
const reportBody = z.strictObject({
  targetType: z.enum(Object.keys(TARGETS)),
  targetId: objectId,
  reason: z.enum(REPORT_REASONS, 'Choose a reason'),
  note: z.string().trim().max(500, 'Use at most 500 characters').optional(),
});

export function reportsRoutes({ limits }) {
  const router = Router();
  router.post('/', requireUser, limits.write, validBody(reportBody), async (req, res) => {
    const { targetType, targetId, reason, note } = req.valid.body;
    if (!(await TARGETS[targetType].exists({ _id: targetId }))) throw AppError.notFound();
    // One report per person per item; reporting again updates it.
    const key = { reporterId: req.user._id, targetType, targetId };
    await Report.updateOne(key, { reason, note, status: 'open' }, { upsert: true });
    res.status(204).end();
  });
  return router;
}
