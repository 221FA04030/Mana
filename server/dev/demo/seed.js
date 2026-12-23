import mongoose from 'mongoose';
import { Comment } from '../../src/modules/posts/comment.model.js';
import { Post } from '../../src/modules/posts/post.model.js';
import { PostLike } from '../../src/modules/posts/postLike.model.js';
import { recountAll } from '../../src/modules/providers/engagement.service.js';
import { assertDemoDatabase } from './database.js';

/** Checks a record against its model, then gives the plain document to store. */
async function toStored({ Model, key, doc }) {
  const record = new Model(doc);
  await record.validate();
  const stored = record.toObject({ depopulate: true, versionKey: false });
  // Found by something other than _id: let an existing copy keep the id it has.
  if (!key._id) delete stored._id;
  return { replaceOne: { filter: key, replacement: stored, upsert: true } };
}

/** People may like or comment on demo posts while trying the site; the counts must include them. */
export async function recount(which = { isSample: true }) {
  const posts = await Post.find(which).select('_id').lean();
  const ids = posts.map(({ _id }) => _id);
  const countBy = async (Model) => {
    const rows = await Model.aggregate([
      { $match: { postId: { $in: ids } } },
      { $group: { _id: '$postId', count: { $sum: 1 } } },
    ]);
    return new Map(rows.map(({ _id, count }) => [String(_id), count]));
  };
  const [likes, comments] = await Promise.all([countBy(PostLike), countBy(Comment)]);
  const counts = (_id) => ({
    likeCount: likes.get(String(_id)) ?? 0,
    commentCount: comments.get(String(_id)) ?? 0,
  });
  if (!ids.length) return;
  await Post.collection.bulkWrite(
    ids.map((_id) => ({ updateOne: { filter: { _id }, update: { $set: counts(_id) } } })),
  );
}

/**
 * Adds the demo records, or puts them back as they were if they are already there. Deletes nothing,
 * and never touches a record it did not make. Answers, for every feature, how many are new and how many were
 * there already and are up to date again.
 */
export async function seedDemo(records) {
  await assertDemoDatabase(mongoose.connection);
  const byFeature = Map.groupBy(records, ({ feature }) => feature);
  // Everything is checked before anything is written.
  const batches = await Promise.all(
    [...byFeature].map(async ([name, rows]) => [name, rows[0].Model, await Promise.all(rows.map(toStored))]),
  );
  const summary = {};
  for (const [name, Model, operations] of batches) {
    const { upsertedCount } = await Model.collection.bulkWrite(operations, { ordered: false });
    summary[name] = {
      records: operations.length,
      added: upsertedCount,
      updated: operations.length - upsertedCount,
    };
  }
  await recount();
  await recountAll();
  return summary;
}
