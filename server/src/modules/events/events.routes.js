import { reviewedRoutes } from '../review/review.routes.js';
import { eventBody, listQuery } from './event.schema.js';
import { events } from './events.service.js';

export const eventsRoutes = (deps) =>
  reviewedRoutes(deps, { content: events, listQuery, body: eventBody, purpose: 'event' });
