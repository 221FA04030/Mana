import { Router } from 'express';
import { z } from 'zod';
import { validQuery } from '../../middleware/validate.js';
import { isOn } from '../settings/settings.js';
import { getHome } from './home.service.js';

const homeQuery = z.object({ locality: z.string().trim().min(1).max(60).optional() });

export function homeRoutes({ config }) {
  const router = Router();
  router.get('/', validQuery(homeQuery), async (req, res) => {
    const isShown = (module) => isOn(req.settings, module);
    // Members only, so it keeps the API's "private, no-cache": the browser asks again every time, and
    // after signing out it gets 401 instead of a copy it kept.
    res.json({ data: await getHome(req.valid.query, req.user, config, { isShown }) });
  });
  return router;
}
