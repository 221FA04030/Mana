import { Router } from 'express';
import { reviewedRoutes } from '../review/review.routes.js';
import { listQuery, stallBody } from './streetFood.schema.js';
import { streetFood } from './streetFood.service.js';

export function streetFoodRoutes(deps) {
  const router = Router();
  router.get('/popular', async (_req, res) => {
    // One short page, in the shape of every other list.
    res.json({ data: await streetFood.popular(deps.config), meta: { page: 1, hasMore: false } });
  });
  router.use(reviewedRoutes(deps, { content: streetFood, listQuery, body: stallBody, purpose: 'stall' }));
  return router;
}
