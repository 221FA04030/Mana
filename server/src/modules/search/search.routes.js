import { Router } from 'express';
import { z } from 'zod';
import { validQuery } from '../../middleware/validate.js';
import { isOn } from '../settings/settings.js';
import { search } from './search.service.js';

const query = z.object({ q: z.string().trim().max(80, 'Use at most 80 characters').default('') });

export function searchRoutes({ config, limits }) {
  const router = Router();
  router.get('/', limits.search, validQuery(query), async (req, res) => {
    res.json({
      data: await search(req.valid.query.q, config, {
        isShown: (key) => isOn(req.settings, key),
        viewer: req.user,
      }),
    });
  });
  return router;
}
