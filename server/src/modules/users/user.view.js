import { photoUrl } from '../uploads/cloudinary.js';

/** For staff: what the admin pages may show and do. The API checks every request again by itself. */
const accessOf = (user) => {
  const { role, permissions } = user.$locals ?? {};
  return { roleName: role?.name ?? null, permissions: [...(permissions ?? [])] };
};

/** What a person sees about their own account. Everyone else gets only toAuthor. */
export const toPrivateUser = (user, config) => ({
  id: String(user._id),
  name: user.name,
  email: user.email,
  role: user.role,
  ...accessOf(user),
  locality: user.locality ?? null,
  avatarUrl: photoUrl(config, user.avatarId, { width: 160, height: 160 }),
  lastLoginAt: user.lastLoginAt ?? null,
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
