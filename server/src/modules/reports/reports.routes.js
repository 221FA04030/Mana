import { Router } from 'express';
import { z } from 'zod';
import { objectId, validBody } from '../../middleware/validate.js';
import { AppError } from '../../utils/AppError.js';
import { requireUser } from '../auth/sessions.js';
import { Report, REPORT_REASONS } from './report.model.js';
import { TARGET_KINDS, TARGETS } from './targets.js';

const reportBody = z.strictObject({
  kind: z.enum(TARGET_KINDS),
  targetId: objectId,
  reason: z.enum(REPORT_REASONS, 'Choose a reason'),
  note: z.string().trim().max(500, 'Use at most 500 characters').optional(),
});

export function reportsRoutes({ limits }) {
  const router = Router();
  router.post('/', requireUser, limits.write, validBody(reportBody), async (req, res) => {
    const { kind, targetId, reason, note } = req.valid.body;
    const { Model, live } = TARGETS[kind];
    if (!(await Model.exists({ _id: targetId, ...(live && { status: live }) }))) throw AppError.notFound();
    if (targetId === String(req.user._id)) throw AppError.invalid('You cannot report yourself.');
    // One report per person per item; reporting again updates it.
    const key = { reporterId: req.user._id, targetId };
    await Report.updateOne(key, { kind, reason, note, status: 'open' }, { upsert: true });
    res.status(204).end();
  });
  return router;
}
