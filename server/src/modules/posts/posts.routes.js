import { Router } from 'express';
import { z } from 'zod';
import { objectId, validBody, validIds, validQuery } from '../../middleware/validate.js';
import { pageField } from '../../utils/pages.js';
import { requireUser } from '../auth/sessions.js';
import { ownPhotos } from '../uploads/ownPhotos.js';
import * as posts from './posts.service.js';

const locality = z.string().trim().min(1).max(60).optional();
const listQuery = z.object({ ...pageField, locality, author: objectId.optional() });
const message = (max, empty) =>
  z.string(empty).trim().min(1, empty).max(max, `Use at most ${max} characters`);
const postBody = z.strictObject({
  text: message(1000, 'Write something'),
  locality,
  photoIds: z.array(z.string().max(200)).max(4, 'Use at most 4 photos').default([]),
});
const commentBody = z.strictObject({ text: message(500, 'Write a comment') });

export function postsRoutes({ config, limits }) {
  const router = Router();
  const write = [requireUser, limits.write];
  const id = (req) => req.valid.params.id;

  router.get('/', validQuery(listQuery), async (req, res) => {
    res.json(await posts.listPosts(req.valid.query, req.user, config));
  });
  router.post('/', write, validBody(postBody), ownPhotos('post'), async (req, res) => {
    res.status(201).json({ data: await posts.createPost(req.valid.body, req.user, config) });
  });
  router.get('/:id', validIds('id'), async (req, res) => {
    res.json({ data: await posts.getPost(id(req), req.user, config) });
  });
  router.delete('/:id', requireUser, validIds('id'), async (req, res) => {
    await posts.deletePost(id(req), req.user, config);
    res.status(204).end();
  });

  router.put('/:id/like', requireUser, validIds('id'), async (req, res) => {
    res.json({ data: await posts.setLike(id(req), req.user, true) });
  });
  router.delete('/:id/like', requireUser, validIds('id'), async (req, res) => {
    res.json({ data: await posts.setLike(id(req), req.user, false) });
  });

  router.get('/:id/comments', validIds('id'), validQuery(z.object(pageField)), async (req, res) => {
    res.json(await posts.listComments(id(req), req.valid.query, req.user, config));
  });
  router.post('/:id/comments', write, validIds('id'), validBody(commentBody), async (req, res) => {
    const comment = await posts.addComment(id(req), req.valid.body.text, req.user, config);
    res.status(201).json({ data: comment });
  });
  router.delete('/:id/comments/:commentId', requireUser, validIds('id', 'commentId'), async (req, res) => {
    await posts.deleteComment(id(req), req.valid.params.commentId, req.user);
    res.status(204).end();
  });

  return router;
}
