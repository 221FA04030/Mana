import { Router } from 'express';
import { validQuery } from '../../middleware/validate.js';
import { providersRoutes } from '../providers/providers.routes.js';
import { reviewedRoutes } from '../review/review.routes.js';
import { categoriesQuery, listQuery, placeBody } from './place.schema.js';
import { places } from './places.service.js';

export function placesRoutes(deps) {
  const router = Router();
  router.get('/categories', validQuery(categoriesQuery), async (req, res) => {
    res.json({ data: await places.categories(req.valid.query) });
  });
  router.use(providersRoutes(deps));
  router.use(reviewedRoutes(deps, { content: places, listQuery, body: placeBody, purpose: 'place' }));
  return router;
}
