import { Router } from 'express';
import { z } from 'zod';
import { validBody, validIds, validQuery } from '../../middleware/validate.js';
import { pageField } from '../../utils/pages.js';
import { requireAdmin, requireUser } from '../auth/sessions.js';
import { reviewBody } from '../review/review.routes.js';
import { ownPhotos } from '../uploads/ownPhotos.js';
import { listingBody, listQuery, rentalsQuery, statusBody } from './listing.schema.js';
import * as listings from './listings.service.js';
import * as rentals from './rentals.service.js';

export function listingsRoutes({ config, limits }) {
  const router = Router();
  const page = validQuery(z.object(pageField));
  const withId = validIds('id');
  const id = (req) => req.valid.params.id;
  const withListing = [requireUser, limits.write, validBody(listingBody)];

  router.get('/', validQuery(listQuery), async (req, res) => {
    res.json(await listings.listListings(req.valid.query, config));
  });
  router.get('/mine', requireUser, page, async (req, res) => {
    res.json(await listings.listMine(req.user, req.valid.query, config));
  });
  router.get('/rentals/counts', async (_req, res) => {
    res.json({ data: await rentals.countAvailable() });
  });
  router.get('/rentals/stats', requireAdmin, async (_req, res) => {
    res.json({ data: await rentals.getStats() });
  });
  router.get('/rentals', requireAdmin, validQuery(rentalsQuery), async (req, res) => {
    res.json(await rentals.listRentals(req.valid.query, config));
  });
  router.post('/', withListing, ownPhotos('listing'), async (req, res) => {
    res.status(201).json({ data: await listings.createListing(req.valid.body, req.user, config) });
  });
  router.get('/:id', withId, async (req, res) => {
    res.json({ data: await listings.getListing(id(req), req.user, config) });
  });
  router.put('/:id', withId, withListing, async (req, res) => {
    res.json({ data: await listings.updateListing(id(req), req.valid.body, req.user, config) });
  });
  router.patch('/:id/status', requireUser, withId, validBody(statusBody), async (req, res) => {
    res.json({ data: await listings.setStatus(id(req), req.valid.body.status, req.user, config) });
  });
  router.patch('/:id/review', requireAdmin, withId, validBody(reviewBody), async (req, res) => {
    await rentals.reviewRental(id(req), req.valid.body, req.user);
    res.json({ data: await listings.getListing(id(req), req.user, config) });
  });
  router.delete('/:id', requireUser, withId, async (req, res) => {
    await listings.deleteListing(id(req), req.user, config);
    res.status(204).end();
  });
  router.post('/:id/contact', requireUser, limits.contact, withId, async (req, res) => {
    res.set('Cache-Control', 'no-store').json({ data: await listings.getContact(id(req)) });
  });

  return router;
}
