import { Router } from 'express';
import { z } from 'zod';
import { validBody, validIds, validQuery } from '../../middleware/validate.js';
import { pageField } from '../../utils/pages.js';
import { requireAdmin, requireUser } from '../auth/sessions.js';
import { ownPhotos } from '../uploads/ownPhotos.js';
import { listQuery, placeBody, reviewBody } from './place.schema.js';
import * as places from './places.service.js';

export function placesRoutes({ config, limits }) {
  const router = Router();
  const page = validQuery(z.object(pageField));
  const withId = validIds('id');
  const id = (req) => req.valid.params.id;
  const withPlace = [requireUser, limits.write, validBody(placeBody), ownPhotos('place')];

  router.get('/', validQuery(listQuery), async (req, res) => {
    res.json(await places.listPlaces(req.valid.query, config));
  });
  router.get('/mine', requireUser, page, async (req, res) => {
    res.json(await places.listMine(req.user, req.valid.query, config));
  });
  router.get('/waiting', requireAdmin, page, async (req, res) => {
    res.json(await places.listWaiting(req.valid.query, config));
  });
  router.post('/', withPlace, async (req, res) => {
    res.status(201).json({ data: await places.createPlace(req.valid.body, req.user, config) });
  });
  router.get('/:id', withId, async (req, res) => {
    res.json({ data: await places.getPlace(id(req), req.user, config) });
  });
  router.put('/:id', withId, withPlace, async (req, res) => {
    res.json({ data: await places.updatePlace(id(req), req.valid.body, req.user, config) });
  });
  router.patch('/:id/review', requireAdmin, withId, validBody(reviewBody), async (req, res) => {
    res.json({ data: await places.reviewPlace(id(req), req.valid.body, req.user, config) });
  });
  router.delete('/:id', requireUser, withId, async (req, res) => {
    await places.deletePlace(id(req), req.user, config);
    res.status(204).end();
  });

  return router;
}
