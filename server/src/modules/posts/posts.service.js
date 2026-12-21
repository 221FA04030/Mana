import { AppError } from '../../utils/AppError.js';
import { assertMayRemove, mayRemove } from '../../utils/owner.js';
import { getPage } from '../../utils/pages.js';
import { deletePhotos } from '../uploads/cloudinary.js';
import { Comment } from './comment.model.js';
import { Post } from './post.model.js';
import { toComment, toPost } from './post.view.js';
import { PostLike } from './postLike.model.js';

const AUTHOR = { path: 'authorId', select: 'name avatarId' };
const NEWEST = { createdAt: -1, _id: -1 };
const LIVE = { status: 'published' };
const DUPLICATE_KEY = 11000;
const gone = () => AppError.notFound('This post is no longer here.');

async function present(posts, viewer, config) {
  const postId = { $in: posts.map((post) => post._id) };
  const likes = viewer ? await PostLike.find({ userId: viewer._id, postId }).lean() : [];
  const liked = new Set(likes.map((like) => String(like.postId)));
  return posts.map((post) =>
    toPost(post, config, {
      likedByMe: liked.has(String(post._id)),
      canDelete: mayRemove(viewer, post.authorId._id),
    }),
  );
}

export async function listPosts({ page, locality, author }, viewer, config) {
  const filter = { ...LIVE, ...(locality && { locality }), ...(author && { authorId: author }) };
  const { docs, meta } = await getPage(Post.find(filter).sort(NEWEST).populate(AUTHOR), page);
  const withAuthor = docs.filter((post) => post.authorId);
  return { data: await present(withAuthor, viewer, config), meta };
}

export async function getPost(id, viewer, config) {
  const post = await Post.findOne({ _id: id, ...LIVE })
    .populate(AUTHOR)
    .lean();
  if (!post?.authorId) throw gone();
  return (await present([post], viewer, config))[0];
}

export async function createPost(input, author, config) {
  const post = await Post.create({ ...input, authorId: author._id });
  return getPost(post._id, author, config);
}

export async function deletePost(id, user, config) {
  const post = await Post.findById(id).lean();
  if (!post) throw gone();
  assertMayRemove(user, post.authorId);
  await Post.deleteOne({ _id: id });
  await Promise.all([PostLike.deleteMany({ postId: id }), Comment.deleteMany({ postId: id })]);
  await deletePhotos(config, post.photoIds);
}

async function assertLive(id) {
  if (!(await Post.exists({ _id: id, ...LIVE }))) throw gone();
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
  await assertLive(postId);
  const like = { postId, userId: user._id };
  let change = 0;
  if (liked && (await addLike(like))) change = 1;
  if (!liked) change = -(await PostLike.deleteOne(like)).deletedCount;
  return { likedByMe: liked, likeCount: await addToCount(postId, 'likeCount', change) };
}

export async function listComments(postId, { page }, viewer, config) {
  await assertLive(postId);
  const { docs, meta } = await getPage(Comment.find({ postId }).sort(NEWEST).populate(AUTHOR), page);
  const data = docs
    .filter((comment) => comment.authorId)
    .map((comment) => toComment(comment, config, { canDelete: mayRemove(viewer, comment.authorId._id) }));
  return { data, meta };
}

export async function addComment(postId, text, author, config) {
  await assertLive(postId);
  const comment = await Comment.create({ postId, text, authorId: author._id });
  await addToCount(postId, 'commentCount', 1);
  return toComment({ ...comment.toObject(), authorId: author }, config, { canDelete: true });
}

export async function deleteComment(postId, commentId, user) {
  const comment = await Comment.findOne({ _id: commentId, postId }).lean();
  if (!comment) throw AppError.notFound();
  assertMayRemove(user, comment.authorId);
  const { deletedCount } = await Comment.deleteOne({ _id: commentId });
  if (deletedCount) await addToCount(postId, 'commentCount', -1);
}
