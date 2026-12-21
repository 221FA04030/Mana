import { reviewedRoutes } from '../review/review.routes.js';
import { placeBody, listQuery } from './place.schema.js';
import { places } from './places.service.js';

export const placesRoutes = (deps) =>
  reviewedRoutes(deps, { content: places, listQuery, body: placeBody, purpose: 'place' });
