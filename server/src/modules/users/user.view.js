import { photoUrl } from '../uploads/cloudinary.js';

/** What a person sees about their own account. Everyone else gets only toAuthor. */
export const toPrivateUser = (user, config) => ({
  id: String(user._id),
  name: user.name,
  email: user.email,
  role: user.role,
  locality: user.locality ?? null,
  avatarUrl: photoUrl(config, user.avatarId, { width: 160, height: 160 }),
});

export const toAuthor = (user, config) => ({
  id: String(user._id),
  name: user.name,
  avatarUrl: photoUrl(config, user.avatarId, { width: 80, height: 80 }),
});

/** The public profile. Never the email. */
export const toProfile = (user, config) => ({
  ...toAuthor(user, config),
  avatarUrl: photoUrl(config, user.avatarId, { width: 160, height: 160 }),
  locality: user.locality ?? null,
  joinedAt: user.createdAt,
});
