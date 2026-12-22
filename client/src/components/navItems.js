const HOME = { to: '/', label: 'Home', icon: 'home' };
const DISCOVER = { to: '/explore', label: 'Discover', icon: 'explore' };
const COMMUNITY = { to: '/community', label: 'Community', icon: 'forum' };
const PROFILE = { to: '/profile', label: 'Profile', icon: 'person' };

export const ACTIVITY = { to: '/activity', label: 'Activity', icon: 'receipt_long' };
/** The floating bar's middle button. */
export const CREATE = { to: '/community/new', label: 'Create post', icon: 'add' };

/** Either side of Create in the floating bar on phones and tablets. */
export const BAR_BEFORE = [HOME, DISCOVER];
export const BAR_AFTER = [COMMUNITY, PROFILE];

/** The header on wide screens, which has room for Activity; elsewhere it is in the menu and on Profile. */
export const HEADER_ITEMS = [HOME, DISCOVER, COMMUNITY, ACTIVITY, PROFILE];
