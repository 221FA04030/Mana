import { words } from '../i18n/t.js';

/** Who someone is to everyone else, by the API's names, and how their badge looks. The API decides which; see RoleBadge. */
const NAMES = words({
  user: 'common.roleMember',
  creator: 'common.roleCreator',
  trusted: 'common.roleTrusted',
  business_owner: 'common.roleBusiness',
  moderator: 'common.roleModerator',
  admin: 'common.roleAdmin',
  official: 'common.roleOfficial',
});
const POSTED_BY = words({
  user: 'common.postedByMember',
  creator: 'common.postedByCreator',
  trusted: 'common.postedByTrusted',
  business_owner: 'common.postedByBusiness',
  moderator: 'common.postedByModerator',
  admin: 'common.postedByAdmin',
  official: 'common.postedByOfficial',
});
const LOOKS = {
  user: { tone: 'gray' },
  creator: { tone: 'green', icon: 'edit' },
  trusted: { tone: 'amber', icon: 'verified_user' },
  business_owner: { tone: 'solid', icon: 'storefront' },
  moderator: { tone: 'sky', icon: 'shield_person' },
  admin: { tone: 'forest', icon: 'shield_lock' },
  official: { tone: 'official', icon: 'verified_fill' },
};

/** { name, tone, icon }, or undefined when the API did not say who the person is. */
export const publicRole = (role) => LOOKS[role] && { ...LOOKS[role], name: NAMES[role] };

/** "Posted by Creator", in the person's language. */
export const postedBy = (person) => POSTED_BY[person?.role];

/** The roles on an account that are only a badge, as the admin pages list them. */
export const BADGE_ROLES = words({
  user: 'common.roleMember',
  creator: 'common.roleCreator',
  trusted: 'common.roleTrusted',
  owner: 'common.roleBusiness',
  official: 'common.roleOfficial',
});
