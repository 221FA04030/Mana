import { Router } from 'express';
import { z } from 'zod';
import { validBody, validIds, validQuery } from '../../middleware/validate.js';
import { pageField } from '../../utils/pages.js';
import { requireUser } from '../auth/sessions.js';
import { ownPhotos } from '../uploads/ownPhotos.js';
import { listingBody, listQuery, statusBody } from './listing.schema.js';
import * as listings from './listings.service.js';

export function listingsRoutes({ config, limits }) {
  const router = Router();
  const page = validQuery(z.object(pageField));
  const withId = validIds('id');
  const id = (req) => req.valid.params.id;
  const withListing = [requireUser, limits.write, validBody(listingBody), ownPhotos('listing')];

  router.get('/', validQuery(listQuery), async (req, res) => {
    res.json(await listings.listListings(req.valid.query, config));
  });
  router.get('/mine', requireUser, page, async (req, res) => {
    res.json(await listings.listMine(req.user, req.valid.query, config));
  });
  router.get('/saved', requireUser, page, async (req, res) => {
    res.json(await listings.listSaved(req.user, req.valid.query, config));
  });
  router.post('/', withListing, async (req, res) => {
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
  router.delete('/:id', requireUser, withId, async (req, res) => {
    await listings.deleteListing(id(req), req.user, config);
    res.status(204).end();
  });
  router.post('/:id/contact', requireUser, limits.contact, withId, async (req, res) => {
    res.set('Cache-Control', 'no-store').json({ data: await listings.getContact(id(req)) });
  });
  router.put('/:id/saved', requireUser, withId, async (req, res) => {
    res.json({ data: await listings.setSaved(id(req), req.user, true) });
  });
  router.delete('/:id/saved', requireUser, withId, async (req, res) => {
    res.json({ data: await listings.setSaved(id(req), req.user, false) });
  });

  return router;
}
