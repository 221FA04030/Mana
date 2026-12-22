import { KINDS } from '../content/kinds.js';
import { Favourite, SAVED_KINDS } from '../favourites/favourite.model.js';
import { Comment } from '../posts/comment.model.js';
import { Post } from '../posts/post.model.js';
import { PostLike } from '../posts/postLike.model.js';

/** Only what the Saved page shows: something sold, hidden or taken down does not count until it is back. */
async function countSaved(userId) {
  const saved = await Favourite.find({ userId }).select('kind targetId').lean();
  const counts = await Promise.all(
    SAVED_KINDS.map((kind) => {
      const ids = saved.filter((one) => one.kind === kind).map((one) => one.targetId);
      const { Model, live } = KINDS[kind];
      return ids.length ? Model.countDocuments({ _id: { $in: ids }, status: live }) : 0;
    }),
  );
  return counts.reduce((sum, count) => sum + count, 0);
}

/** How much a person has done: posts written, likes given, things saved and comments written. */
export async function countActivity(userId) {
  const [posts, likes, saved, comments] = await Promise.all([
    Post.countDocuments({ authorId: userId, status: KINDS.post.live }),
    PostLike.countDocuments({ userId }),
    countSaved(userId),
    Comment.countDocuments({ authorId: userId }),
  ]);
  return { posts, likes, saved, comments };
}
