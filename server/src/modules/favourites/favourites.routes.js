import { Router } from 'express';
import { z } from 'zod';
import { objectId, validParams, validQuery } from '../../middleware/validate.js';
import { AppError } from '../../utils/AppError.js';
import { getPage, pageField } from '../../utils/pages.js';
import { requireUser } from '../auth/sessions.js';
import { KINDS, loadTargets } from '../content/kinds.js';
import { Favourite, SAVED_KINDS } from './favourite.model.js';

const target = z.object({ kind: z.enum(SAVED_KINDS), id: objectId });

export function favouritesRoutes({ config }) {
  const router = Router();
  router.use(requireUser);

  /** Newest first. What has been sold, hidden or taken down is left out until it is back. */
  router.get('/', validQuery(z.object(pageField)), async (req, res) => {
    const saved = Favourite.find({ userId: req.user._id }).sort({ createdAt: -1, _id: -1 });
    const { docs, meta } = await getPage(saved, req.valid.query.page);
    const targetOf = await loadTargets(docs);
    const data = docs.flatMap(({ kind, targetId }) => {
      const doc = targetOf(targetId);
      if (doc?.status !== KINDS[kind].live) return [];
      return [{ id: String(targetId), kind, card: KINDS[kind].toCard(doc, config) }];
    });
    res.json({ data, meta });
  });

  router.put('/:kind/:id', validParams(target), async (req, res) => {
    const { kind, id } = req.valid.params;
    const { Model, live } = KINDS[kind];
    if (!(await Model.exists({ _id: id, status: live }))) throw AppError.notFound('This is no longer here.');
    await Favourite.updateOne({ userId: req.user._id, targetId: id }, { kind }, { upsert: true });
    res.json({ data: { isSaved: true } });
  });
  router.delete('/:kind/:id', validParams(target), async (req, res) => {
    await Favourite.deleteOne({ userId: req.user._id, targetId: req.valid.params.id });
    res.json({ data: { isSaved: false } });
  });

  return router;
}
