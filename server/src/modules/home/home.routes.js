import { Router } from 'express';
import { z } from 'zod';
import { validQuery } from '../../middleware/validate.js';
import { getHome } from './home.service.js';

const homeQuery = z.object({ locality: z.string().trim().min(1).max(60).optional() });

export function homeRoutes({ config }) {
  const router = Router();
  router.get('/', validQuery(homeQuery), async (req, res) => {
    const { data, isSample } = await getHome(req.valid.query, config);
    res.set('Cache-Control', 'public, max-age=30'); // the same for everyone: nothing here is personal
    res.json({ data, meta: { sample: isSample } });
  });
  return router;
}
