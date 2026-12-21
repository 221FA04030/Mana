import { reviewedRoutes } from '../review/review.routes.js';
import { promotionBody, listQuery } from './promotion.schema.js';
import { promotions } from './promotions.service.js';

export const promotionsRoutes = (deps) =>
  reviewedRoutes(deps, { content: promotions, listQuery, body: promotionBody, purpose: 'promotion' });
