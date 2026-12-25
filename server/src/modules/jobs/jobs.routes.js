import { Router } from 'express';
import { z } from 'zod';
import { validBody, validIds, validQuery } from '../../middleware/validate.js';
import { pageField } from '../../utils/pages.js';
import { requireUser } from '../auth/sessions.js';
import { reviewedRoutes } from '../review/review.routes.js';
import { apply, listApplications, withdraw } from './applications.service.js';
import { applicationBody, jobBody, listQuery, stateBody } from './job.schema.js';
import { jobs } from './jobs.service.js';

export function jobsRoutes(deps) {
  const { config, limits } = deps;
  const router = Router();
  const withId = validIds('id');
  const id = (req) => req.valid.params.id;

  router.use(requireUser);
  router.patch('/:id/state', withId, validBody(stateBody), async (req, res) => {
    res.json({ data: await jobs.setState(id(req), req.valid.body.state, req.user, config) });
  });
  router.get('/:id/applications', withId, validQuery(z.object(pageField)), async (req, res) => {
    res.json(await listApplications(id(req), req.user, req.valid.query.page));
  });
  router.post('/:id/applications', withId, limits.write, validBody(applicationBody), async (req, res) => {
    res.status(201).json({ data: await apply(id(req), req.valid.body, req.user) });
  });
  router.delete('/:id/applications/mine', withId, async (req, res) => {
    await withdraw(id(req), req.user);
    res.status(204).end();
  });
  router.use(reviewedRoutes(deps, { content: jobs, listQuery, body: jobBody, purpose: 'job' }));
  return router;
}
