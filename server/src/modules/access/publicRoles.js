/**
 * Who someone is to everyone else: the badge beside their name and "Posted by Creator". It is always worked out from
 * the role on their account when something is shown, never stored with a post and never taken from a request.
 */
export const PUBLIC_ROLES = Object.freeze({
  user: 'Member',
  creator: 'Creator',
  trusted: 'Trusted Contributor',
  business_owner: 'Business',
  moderator: 'Moderator',
  admin: 'Admin',
  official: 'Official',
});

/** Roles whose name on the account is another than the one shown. */
const SHOWN_AS = { owner: 'business_owner', super_admin: 'admin' };

/** Every other staff role is a matter for the admin pages: to the public its holder is a member. */
export function publicRoleOf(role) {
  const shown = SHOWN_AS[role] ?? role;
  return Object.hasOwn(PUBLIC_ROLES, shown) ? shown : 'user';
}

export const attributionOf = (role) => `Posted by ${PUBLIC_ROLES[publicRoleOf(role)]}`;
