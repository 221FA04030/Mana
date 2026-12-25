import { Router } from 'express';
import { z } from 'zod';
import { validBody, validIds, validQuery } from '../../middleware/validate.js';
import { pageField } from '../../utils/pages.js';
import { requireUser } from '../auth/sessions.js';
import { ownPhotos } from '../uploads/ownPhotos.js';
import { listingBody, listQuery, statusBody } from './listing.schema.js';
import * as listings from './listings.service.js';
import * as rentals from './rentals.service.js';

export function listingsRoutes({ config, limits }) {
  const router = Router();
  const mine = validQuery(z.object({ ...pageField, group: z.enum(['sale', 'rental']).optional() }));
  const withId = validIds('id');
  const id = (req) => req.valid.params.id;
  const withListing = [requireUser, limits.write, validBody(listingBody)];

  router.get('/', validQuery(listQuery), async (req, res) => {
    res.json(await listings.listListings(req.valid.query, req.user, config, req.settings));
  });
  router.get('/mine', requireUser, mine, async (req, res) => {
    res.json(await listings.listMine(req.user, req.valid.query, config));
  });
  router.get('/rentals/counts', async (req, res) => {
    res.json({ data: await rentals.countAvailable(req.settings) });
  });
  router.post('/', withListing, ownPhotos('listing'), async (req, res) => {
    const data = await listings.createListing(req.valid.body, req.user, config, req.settings);
    res.status(201).json({ data });
  });
  router.get('/:id', withId, async (req, res) => {
    res.json({ data: await listings.getListing(id(req), req.user, config) });
  });
  router.put('/:id', withId, withListing, async (req, res) => {
    res.json({ data: await listings.updateListing(id(req), req.valid.body, req.user, config, req.settings) });
  });
  router.patch('/:id/status', requireUser, withId, validBody(statusBody), async (req, res) => {
    res.json({ data: await listings.setStatus(id(req), req.valid.body.status, req.user, config) });
  });
  router.delete('/:id', requireUser, withId, async (req, res) => {
    await listings.deleteListing(id(req), req.user, config);
    res.status(204).end();
  });
  router.post('/:id/contact', requireUser, limits.contact, withId, async (req, res) => {
    res.set('Cache-Control', 'no-store').json({ data: await listings.getContact(id(req), req.user) });
  });

  return router;
}
