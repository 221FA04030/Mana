import { largePhotos, photoUrl } from '../uploads/cloudinary.js';
import { toAuthor } from '../users/user.view.js';

/** `authorId` must be populated. The same card for everyone: nothing personal in it. */
export const toPostCard = (post, config) => ({
  id: String(post._id),
  author: toAuthor(post.authorId, config),
  locality: post.locality,
  topic: post.topic ?? null,
  createdAt: post.createdAt,
  isEdited: Boolean(post.editedAt),
  text: post.text,
  imageUrl: photoUrl(config, post.photoIds[0], { width: 720, height: 480 }),
  photoCount: post.photoIds.length,
  likeCount: post.likeCount,
  commentCount: post.commentCount,
});

export const toPost = (post, config, { likedByMe, canEdit, canDelete }) => ({
  ...toPostCard(post, config),
  photos: largePhotos(config, post.photoIds),
  likedByMe,
  canEdit,
  canDelete,
  isHidden: post.status === 'hidden',
});

export const toComment = (comment, config, { canEdit, canDelete }) => ({
  id: String(comment._id),
  author: toAuthor(comment.authorId, config),
  createdAt: comment.createdAt,
  isEdited: Boolean(comment.editedAt),
  text: comment.text,
  canEdit,
  canDelete,
});
