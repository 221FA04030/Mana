import { AppError } from '../../utils/AppError.js';
import { canContent } from '../access/access.js';
import { recordAudit } from '../audit/audit.js';
import { assertMayRemove, isOwner, mayRemove } from '../../utils/owner.js';
import { getPage } from '../../utils/pages.js';
import { WORD_FIELDS, wordFilter } from '../../utils/search.js';
import { forgetContent } from '../content/forget.js';
import { dropPhotos } from '../content/photos.js';
import { assertMayUsePhotos } from '../uploads/ownPhotos.js';
import { assertNotBlockedBy, hasBlocked, withoutBlocked } from '../users/blocks.service.js';
import { AUTHOR_FIELDS } from '../users/user.view.js';
import { Comment } from './comment.model.js';
import { Post } from './post.model.js';
import { toComment, toPost } from './post.view.js';
import { PostLike } from './postLike.model.js';

const AUTHOR = { path: 'authorId', select: AUTHOR_FIELDS };
const NEWEST = { createdAt: -1, _id: -1 };
const MOST_LIKED = { likeCount: -1, commentCount: -1, _id: -1 };
/** "Popular" is about now: a month-old favourite must not stay on top for ever. */
const POPULAR_FOR = 30 * 24 * 60 * 60 * 1000;
const LIVE = { status: 'published' };
const DUPLICATE_KEY = 11000;
const gone = () => AppError.notFound('This post is no longer here.');

/** The ids of those of `posts` that `viewer` has liked. */
export async function likedIds(posts, viewer) {
  const postId = { $in: posts.map((post) => post._id) };
  const likes = viewer ? await PostLike.find({ userId: viewer._id, postId }).lean() : [];
  return new Set(likes.map((like) => String(like.postId)));
}

async function present(posts, viewer, config) {
  const liked = await likedIds(posts, viewer);
  return posts.map((post) =>
    toPost(post, config, {
      likedByMe: liked.has(String(post._id)),
      canEdit: isOwner(viewer, post.authorId._id),
      canDelete: mayRemove(viewer, post.authorId._id, 'post'),
    }),
  );
}

export async function listPosts({ page, q, locality, author, topic, sort }, viewer, config) {
  const blocked = await withoutBlocked(viewer, 'authorId');
  const filter = { ...LIVE, ...wordFilter(q, WORD_FIELDS.post), ...blocked };
  if (locality) filter.locality = locality;
  if (author) filter.authorId = { $eq: author, ...blocked.authorId };
  if (topic) filter.topic = topic;
  const isPopular = sort === 'popular';
  if (isPopular) filter.createdAt = { $gte: new Date(Date.now() - POPULAR_FOR) };
  const { docs, meta } = await getPage(
    Post.find(filter)
      .sort(isPopular ? MOST_LIKED : NEWEST)
      .populate(AUTHOR),
    page,
  );
  const withAuthor = docs.filter((post) => post.authorId);
  return { data: await present(withAuthor, viewer, config), meta };
}

/** The person's own, with any a moderator hid: that one has no page any more, but can still be deleted. */
export async function listMine(user, { page }, config) {
  const { docs, meta } = await getPage(Post.find({ authorId: user._id }).sort(NEWEST).populate(AUTHOR), page);
  return { data: await present(docs, user, config), meta };
}

export async function getPost(id, viewer, config) {
  const post = await Post.findOne({ _id: id, ...(!canContent(viewer, 'view', 'post') && LIVE) })
    .populate(AUTHOR)
    .lean();
  if (!post?.authorId) throw gone();
  if (viewer && !canContent(viewer, 'view', 'post') && (await hasBlocked(viewer._id, post.authorId._id)))
    throw gone();
  return (await present([post], viewer, config))[0];
}

export async function createPost(input, author, config) {
  const post = await Post.create({ ...input, authorId: author._id });
  return getPost(post._id, author, config);
}

/** Only its author changes a post; staff hide or delete one. Replaces every field, so an optional one can be cleared. */
export async function updatePost(id, input, user, config) {
  const post = await Post.findOne({ _id: id, ...LIVE });
  if (!post) throw gone();
  if (!isOwner(user, post.authorId)) throw AppError.forbidden();
  assertMayUsePhotos(input.photoIds, { kept: post.photoIds, purpose: 'post', user });
  const dropped = post.photoIds.filter((photo) => !input.photoIds.includes(photo));
  post.set({ locality: undefined, topic: undefined, ...input });
  if (post.isModified()) post.editedAt = new Date();
  await post.save();
  await dropPhotos(config, dropped);
  return getPost(id, user, config);
}

export async function deletePost(id, user, config) {
  const post = await Post.findById(id).lean();
  if (!post) throw gone();
  assertMayRemove(user, post.authorId, 'post');
  await Post.deleteOne({ _id: id });
  await Promise.all([
    PostLike.deleteMany({ postId: id }),
    Comment.deleteMany({ postId: id }),
    forgetContent(id),
  ]);
  await dropPhotos(config, post.photoIds);
  if (!isOwner(user, post.authorId)) {
    const target = { targetKind: 'post', targetId: post._id, targetName: post.text };
    await recordAudit(user, { action: 'content.delete', ...target, targetUserId: post.authorId });
  }
}

async function findLive(id) {
  const post = await Post.findOne({ _id: id, ...LIVE })
    .select('authorId')
    .lean();
  if (!post) throw gone();
  return post;
}

async function addToCount(postId, field, amount) {
  const options = { returnDocument: 'after', timestamps: false };
  const post = await Post.findByIdAndUpdate(postId, { $inc: { [field]: amount } }, options).lean();
  if (!post) throw gone();
  return post[field];
}

/** True when the like is new, false when it was already there. */
const addLike = (like) =>
  PostLike.create(like).then(
    () => true,
    (err) => {
      if (err.code === DUPLICATE_KEY) return false;
      throw err;
    },
  );

/** The count moves only when a like is really added or removed, so double taps are harmless. */
export async function setLike(postId, user, liked) {
  const post = await findLive(postId);
  if (liked) await assertNotBlockedBy(post.authorId, user);
  const like = { postId, userId: user._id };
  let change = 0;
  if (liked && (await addLike(like))) change = 1;
  if (!liked) change = -(await PostLike.deleteOne(like)).deletedCount;
  const likeCount = await addToCount(postId, 'likeCount', change);
  return { likedByMe: liked, likeCount };
}

export async function listComments(postId, { page }, viewer, config) {
  await findLive(postId);
  const filter = { postId, ...(await withoutBlocked(viewer, 'authorId')) };
  const { docs, meta } = await getPage(Comment.find(filter).sort(NEWEST).populate(AUTHOR), page);
  const data = docs
    .filter((comment) => comment.authorId)
    .map((comment) =>
      toComment(comment, config, {
        canEdit: isOwner(viewer, comment.authorId._id),
        canDelete: mayRemove(viewer, comment.authorId._id, 'post'),
      }),
    );
  return { data, meta };
}

/** For staff: every comment, newest first, with the post it is under. */
export async function listAllComments({ page, q, post }, config) {
  const filter = { ...wordFilter(q, WORD_FIELDS.comment), ...(post && { postId: post }) };
  const found = Comment.find(filter)
    .sort(NEWEST)
    .populate(AUTHOR)
    .populate({ path: 'postId', select: 'text' });
  const { docs, meta } = await getPage(found, page);
  const data = docs
    .filter((comment) => comment.authorId && comment.postId)
    .map((comment) => ({
      ...toComment(comment, config, { canEdit: false, canDelete: true }),
      post: { id: String(comment.postId._id), text: comment.postId.text.slice(0, 120) },
    }));
  return { data, meta };
}

export async function addComment(postId, text, author, config) {
  const post = await findLive(postId);
  await assertNotBlockedBy(post.authorId, author);
  const comment = await Comment.create({ postId, text, authorId: author._id });
  await addToCount(postId, 'commentCount', 1);
  return toComment({ ...comment.toObject(), authorId: author }, config, { canEdit: true, canDelete: true });
}

/** Only its writer changes a comment; staff may delete one. */
export async function updateComment(postId, commentId, text, user, config) {
  await findLive(postId);
  const comment = await Comment.findOne({ _id: commentId, postId });
  if (!comment) throw AppError.notFound('This comment is no longer here.');
  if (!isOwner(user, comment.authorId)) throw AppError.forbidden();
  comment.text = text;
  if (comment.isModified()) comment.editedAt = new Date();
  await comment.save();
  return toComment({ ...comment.toObject(), authorId: user }, config, { canEdit: true, canDelete: true });
}

export async function deleteComment(postId, commentId, user) {
  const comment = await Comment.findOne({ _id: commentId, postId }).lean();
  if (!comment) throw AppError.notFound();
  assertMayRemove(user, comment.authorId, 'post');
  const { deletedCount } = await Comment.deleteOne({ _id: commentId });
  if (!deletedCount) return;
  await addToCount(postId, 'commentCount', -1);
  await forgetContent(commentId);
  if (!isOwner(user, comment.authorId)) {
    const target = { targetKind: 'comment', targetId: comment._id, targetName: comment.text };
    await recordAudit(user, { action: 'comment.delete', ...target, targetUserId: comment.authorId });
  }
}
