import { Router } from 'express';
import { z } from 'zod';
import { objectId, validBody, validParams, validQuery } from '../../middleware/validate.js';
import { requiredText } from '../../utils/inputs.js';
import { pageField } from '../../utils/pages.js';
import { requirePermission, requireStaff } from '../access/access.js';
import { KIND_NAMES } from '../content/kinds.js';
import { listCases, settleCase } from '../reports/cases.service.js';
import * as moderation from './moderation.service.js';

const target = validParams(z.object({ kind: z.enum(KIND_NAMES), id: objectId }));
const hideBody = z.strictObject({ note: requiredText(300, 'Tell the owner why') });

export function moderationRoutes({ config }) {
  const router = Router();
  router.use(requireStaff);

  router.get('/summary', async (_req, res) => {
    res.json({ data: await moderation.getSummary() });
  });
  router.get(
    '/reports',
    requirePermission('reports.view'),
    validQuery(z.object(pageField)),
    async (req, res) => {
      res.json(await listCases(req.valid.query, config));
    },
  );
  router.post('/:kind/:id/hide', target, validBody(hideBody), async (req, res) => {
    const { kind, id } = req.valid.params;
    await moderation.hide(kind, id, req.valid.body.note, req.user);
    res.status(204).end();
  });
  router.post('/:kind/:id/restore', target, async (req, res) => {
    const { kind, id } = req.valid.params;
    await moderation.restore(kind, id, req.user);
    res.status(204).end();
  });
  /** Nothing wrong with it: closes its reports. */
  router.post('/:kind/:id/keep', requirePermission('reports.resolve'), target, async (req, res) => {
    await settleCase(req.valid.params, { status: 'rejected' }, req.user);
    res.status(204).end();
  });

  return router;
}
