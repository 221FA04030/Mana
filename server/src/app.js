import express from 'express';
import compression from 'compression';
import { errorHandler, notFound } from './middleware/errors.js';
import { createRateLimits } from './middleware/rateLimits.js';
import { trustProxies } from './middleware/trustProxies.js';
import { sameOrigin } from './middleware/sameOrigin.js';
import { securityHeaders } from './middleware/securityHeaders.js';
import { adminRoutes } from './modules/admin/admin.routes.js';
import { countUse } from './modules/analytics/track.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { createGoogleVerifier } from './modules/auth/google.js';
import { createSessions, requireUser } from './modules/auth/sessions.js';
import { favouritesRoutes } from './modules/favourites/favourites.routes.js';
import { healthRoutes } from './modules/health/health.routes.js';
import { heroRoutes } from './modules/hero/hero.routes.js';
import { homeRoutes } from './modules/home/home.routes.js';
import { eventsRoutes } from './modules/events/events.routes.js';
import { jobsRoutes } from './modules/jobs/jobs.routes.js';
import { listingsRoutes } from './modules/listings/listings.routes.js';
import { moderationRoutes } from './modules/moderation/moderation.routes.js';
import { notificationsRoutes } from './modules/notifications/notifications.routes.js';
import { placesRoutes } from './modules/places/places.routes.js';
import { postsRoutes } from './modules/posts/posts.routes.js';
import { promotionsRoutes } from './modules/promotions/promotions.routes.js';
import { reportsRoutes } from './modules/reports/reports.routes.js';
import { searchRoutes } from './modules/search/search.routes.js';
import {
  createSettings,
  refuseInMaintenance,
  requireFeature,
  withSettings,
} from './modules/settings/settings.js';
import { searchEngineRoutes, siteFiles, siteRoutes } from './modules/site/site.routes.js';
import { streetFoodRoutes } from './modules/streetfood/streetFood.routes.js';
import { uploadsRoutes } from './modules/uploads/uploads.routes.js';
import { usersRoutes } from './modules/users/users.routes.js';
import { createMailer } from './utils/mailer.js';

const FEATURE_PATHS = {
  posts: 'post',
  listings: 'listing',
  places: 'place',
  events: 'event',
  promotions: 'promotion',
  jobs: 'job',
  'street-food': 'stall',
};

/** Builds the app without connecting or listening, so tests can use it directly. */
export function createApp(
  config,
  { verifyGoogle = createGoogleVerifier(config.googleClientId), sendMail = createMailer(config.mail) } = {},
) {
  const sessions = createSessions(config);
  const limits = createRateLimits();
  const settings = createSettings(config);
  const deps = { config, sessions, limits, settings, verifyGoogle, sendMail };

  const app = express();
  app.set('trust proxy', trustProxies(config.trustProxy));
  app.use(securityHeaders(config));
  app.use(compression());
  app.use('/api/v1/health', healthRoutes); // before the limits: hosting platforms ask often
  if (config.siteDir) app.use(siteFiles(config.siteDir));

  app.use(limits.all);
  app.use(sameOrigin(config.appOrigin));
  app.use(express.json({ limit: '100kb' }));

  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'private, no-cache'); // answers may be personal; public ones say so themselves
    next();
  });
  app.use('/api/v1', sessions.load, withSettings(settings));
  app.use('/api/v1/auth', authRoutes(deps)); // signing in, up and out: the only API open to everyone
  // Mana Tenali is for signed-in members: everything below answers 401 without a live session.
  app.use('/api/v1', requireUser, limits.change, refuseInMaintenance, countUse);
  // A feature that is switched off neither lists nor accepts anything; its admin pages still work.
  for (const [path, kind] of Object.entries(FEATURE_PATHS)) {
    const isOpen = requireFeature(kind, (req) => req.query.type ?? req.body?.type);
    app.get(`/api/v1/${path}`, isOpen);
    app.post(`/api/v1/${path}`, isOpen);
  }
  app.use('/api/v1/admin', adminRoutes(deps));
  app.use('/api/v1/home', homeRoutes(deps));
  app.use('/api/v1/hero', heroRoutes(deps));
  app.use('/api/v1/search', searchRoutes(deps));
  app.use('/api/v1/users', usersRoutes(deps));
  app.use('/api/v1/posts', postsRoutes(deps));
  app.use('/api/v1/listings', listingsRoutes(deps));
  app.use('/api/v1/places', placesRoutes(deps));
  app.use('/api/v1/events', eventsRoutes(deps));
  app.use('/api/v1/promotions', promotionsRoutes(deps));
  app.use('/api/v1/jobs', jobsRoutes(deps));
  app.use('/api/v1/street-food', streetFoodRoutes(deps));
  app.use('/api/v1/reports', reportsRoutes(deps));
  app.use('/api/v1/saved', favouritesRoutes(deps));
  app.use('/api/v1/notifications', notificationsRoutes(deps));
  app.use('/api/v1/moderation', moderationRoutes(deps));
  app.use('/api/v1/uploads', uploadsRoutes(deps));

  app.use(searchEngineRoutes(deps));
  if (config.siteDir) {
    app.use('/api', notFound);
    app.use(siteRoutes(deps));
  }
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
