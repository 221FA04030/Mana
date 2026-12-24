import { Router } from 'express';
import { z } from 'zod';
import { REVIEW } from '../../db/fields.js';
import { validBody, validIds, validQuery } from '../../middleware/validate.js';
import { optionalText } from '../../utils/inputs.js';
import { pageField } from '../../utils/pages.js';
import { requireStaff } from '../access/access.js';
import { requireUser } from '../auth/sessions.js';
import { ownPhotos } from '../uploads/ownPhotos.js';

/** `version` is the updatedAt the admin saw, so nobody approves words that changed meanwhile. */
const reviewBody = z
  .strictObject({
    decision: z.enum([REVIEW.APPROVED, REVIEW.REJECTED, REVIEW.HIDDEN]),
    note: optionalText(300),
    version: z.iso.datetime(),
  })
  .refine(({ decision, note }) => decision === REVIEW.APPROVED || note, {
    path: ['note'],
    message: 'Tell the owner why',
  });

/**
 * The routes every reviewed kind of content has. `content` comes from reviewedContent, plus its own
 * `list(query, config, viewer)`; `purpose` is the photo folder.
 */
export function reviewedRoutes({ config, limits }, { content, listQuery, body, purpose }) {
  const router = Router();
  const page = validQuery(z.object(pageField));
  const withId = validIds('id');
  const id = (req) => req.valid.params.id;
  const withBody = [requireUser, limits.write, validBody(body)];

  router.get('/', validQuery(listQuery), async (req, res) => {
    res.json(await content.list(req.valid.query, config, req.user));
  });
  router.get('/mine', requireUser, page, async (req, res) => {
    res.json(await content.listMine(req.user, req.valid.query, config));
  });
  router.get('/waiting', requireStaff, page, async (req, res) => {
    res.json(await content.listWaiting(req.user, req.valid.query, config));
  });
  router.post('/', withBody, ownPhotos(purpose), async (req, res) => {
    res.status(201).json({ data: await content.create(req.valid.body, req.user, config) });
  });
  router.get('/:id', withId, async (req, res) => {
    res.json({ data: await content.get(id(req), req.user, config) });
  });
  router.put('/:id', withId, withBody, async (req, res) => {
    res.json({ data: await content.update(id(req), req.valid.body, req.user, config) });
  });
  router.patch('/:id/review', requireStaff, withId, validBody(reviewBody), async (req, res) => {
    res.json({ data: await content.review(id(req), req.valid.body, req.user, config) });
  });
  router.delete('/:id', requireUser, withId, async (req, res) => {
    await content.remove(id(req), req.user, config);
    res.status(204).end();
  });

  return router;
}
