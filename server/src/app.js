import express from 'express';
import helmet from 'helmet';
import { errorHandler, notFound } from './middleware/errors.js';
import { healthRoutes } from './modules/health/health.routes.js';

/** Builds the app without listening, so tests can use it directly. */
export function createApp() {
  const app = express();
  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));

  app.use('/api/v1/health', healthRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
