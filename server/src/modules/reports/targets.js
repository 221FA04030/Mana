import { KINDS } from '../content/kinds.js';
import { Comment } from '../posts/comment.model.js';
import { User } from '../users/user.model.js';
import { AUTHOR_FIELDS, toAuthor } from '../users/user.view.js';

const AUTHOR = { path: 'authorId', select: AUTHOR_FIELDS };

/** Everything that can be reported: what people publish, what they write under it, and people themselves. */
export const TARGETS = {
  ...KINDS,
  comment: {
    Model: Comment,
    owner: 'authorId',
    name: (d) => d.text,
    toCard: (d, config) => ({
      id: String(d._id),
      postId: String(d.postId),
      text: d.text,
      author: d.authorId?.name ? toAuthor(d.authorId, config) : null,
    }),
  },
  user: { Model: User, owner: '_id', name: (d) => d.name, toCard: toAuthor },
};
export const TARGET_KINDS = Object.freeze(Object.keys(TARGETS));

/** Reads reported things, one query per kind. Answers a lookup by id; what is gone is missing from it. */
export async function loadReported(refs) {
  const found = new Map();
  await Promise.all(
    TARGET_KINDS.map(async (kind) => {
      const ids = refs.filter((ref) => ref.kind === kind).map((ref) => ref.targetId);
      if (!ids.length) return;
      const query = TARGETS[kind].Model.find({ _id: { $in: ids } });
      if (['post', 'comment'].includes(kind)) query.populate(AUTHOR);
      for (const doc of await query.lean()) {
        if (kind !== 'post' || doc.authorId) found.set(String(doc._id), doc);
      }
    }),
  );
  return (id) => found.get(String(id));
}
