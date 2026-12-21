import { Router } from 'express';
import { z } from 'zod';
import { objectId, validBody } from '../../middleware/validate.js';
import { AppError } from '../../utils/AppError.js';
import { requireUser } from '../auth/sessions.js';
import { KIND_NAMES, KINDS } from '../content/kinds.js';
import { Report, REPORT_REASONS } from './report.model.js';

const reportBody = z.strictObject({
  kind: z.enum(KIND_NAMES),
  targetId: objectId,
  reason: z.enum(REPORT_REASONS, 'Choose a reason'),
  note: z.string().trim().max(500, 'Use at most 500 characters').optional(),
});

export function reportsRoutes({ limits }) {
  const router = Router();
  router.post('/', requireUser, limits.write, validBody(reportBody), async (req, res) => {
    const { kind, targetId, reason, note } = req.valid.body;
    const { Model, live } = KINDS[kind];
    if (!(await Model.exists({ _id: targetId, status: live }))) throw AppError.notFound();
    // One report per person per item; reporting again updates it.
    const key = { reporterId: req.user._id, targetId };
    await Report.updateOne(key, { kind, reason, note, status: 'open' }, { upsert: true });
    res.status(204).end();
  });
  return router;
}
