import { Router } from 'express';
import { isOn } from '../settings/settings.js';
import { getHero } from './hero.service.js';

export function heroRoutes({ config }) {
  const router = Router();
  router.get('/', async (req, res) => {
    res.json({
      data: await getHero(config, {
        events: isOn(req.settings, 'events'),
        promotions: isOn(req.settings, 'offers'),
      }),
    });
  });
  return router;
}
