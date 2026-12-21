import { Router } from 'express';
import mongoose from 'mongoose';

export const healthRoutes = Router();

healthRoutes.get('/', (_req, res) => {
  const ready = mongoose.connection.readyState === mongoose.ConnectionStates.connected;
  res.status(ready ? 200 : 503).json({ data: { status: ready ? 'ok' : 'database_unavailable' } });
});
