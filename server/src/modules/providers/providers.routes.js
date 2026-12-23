import { Router } from 'express';
import { z } from 'zod';
import { validBody, validIds, validQuery } from '../../middleware/validate.js';
import { optionalText } from '../../utils/inputs.js';
import { pageField } from '../../utils/pages.js';
import { requireUser } from '../auth/sessions.js';
import * as engagement from './engagement.service.js';

/** Strict: counts and averages are worked out here, never sent in. */
const reviewBody = z.strictObject({
  rating: z.number('Choose how many stars').int('Choose how many stars').min(1).max(5),
  text: optionalText(1000),
});

/** Likes and reviews of service providers, under /places/:id. */
export function providersRoutes({ config, limits }) {
  const router = Router();
  const id = (req) => req.valid.params.id;
  const reviewId = (req) => req.valid.params.reviewId;
  const engage = [requireUser, limits.engage];
  const withId = validIds('id');
  const withReview = validIds('id', 'reviewId');

  router.get('/:id/like', requireUser, withId, async (req, res) => {
    res.json({ data: await engagement.getLike(id(req), req.user) });
  });
  router.put('/:id/like', engage, withId, async (req, res) => {
    res.json({ data: await engagement.setLike(id(req), req.user, true) });
  });
  router.delete('/:id/like', engage, withId, async (req, res) => {
    res.json({ data: await engagement.setLike(id(req), req.user, false) });
  });

  router.get('/:id/reviews', withId, validQuery(z.object(pageField)), async (req, res) => {
    res.json(await engagement.listReviews(id(req), req.valid.query, req.user, config));
  });
  router.get('/:id/reviews/summary', withId, async (req, res) => {
    res.json({ data: await engagement.getSummary(id(req)) });
  });
  router.post('/:id/reviews', engage, withId, validBody(reviewBody), async (req, res) => {
    const data = await engagement.addReview(id(req), req.valid.body, req.user, config);
    res.status(201).json({ data });
  });
  router.put('/:id/reviews/:reviewId', engage, withReview, validBody(reviewBody), async (req, res) => {
    const { body } = req.valid;
    res.json({ data: await engagement.updateReview(id(req), reviewId(req), body, req.user, config) });
  });
  router.delete('/:id/reviews/:reviewId', engage, withReview, async (req, res) => {
    await engagement.deleteReview(id(req), reviewId(req), req.user);
    res.status(204).end();
  });

  return router;
}
