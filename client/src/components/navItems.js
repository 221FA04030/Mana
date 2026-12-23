const HOME = { to: '/', label: 'Home', icon: 'home' };
const EXPLORE = { to: '/explore', label: 'Explore', icon: 'explore' };
/** `isSection`: it stays lit on the pages under it, like Create Post. */
const COMMUNITY = { to: '/community', label: 'Community', icon: 'groups', isSection: true };
const PROFILE = { to: '/profile', label: 'Profile', icon: 'person' };

export const ACTIVITY = { to: '/activity', label: 'Activity', icon: 'receipt_long' };
/** The floating bar's middle button. */
export const CREATE = { to: '/community/new', label: 'Create post', icon: 'add' };

/** Either side of Create in the floating bar on phones and tablets. */
export const BAR_BEFORE = [HOME, { ...ACTIVITY, label: 'My Activity' }];
export const BAR_AFTER = [COMMUNITY, PROFILE];

/** The header on wide screens, which has room for Activity; elsewhere it is in the menu and on Profile. */
export const HEADER_ITEMS = [HOME, EXPLORE, COMMUNITY, ACTIVITY, PROFILE];

const MORE = [
  { to: '/photo-credits', label: 'Photo Credits', icon: 'photo_camera' },
  { to: '/help', label: 'Help & Support', icon: 'help' },
  { to: '/about', label: 'About Mana Tenali', icon: 'info' },
];
/** Where the menu's words differ from the module's own, and the lists that belong to it under other addresses. */
const IN_MENU = {
  promotions: { within: ['/events', '/offers', '/ads'] },
  businesses: { label: 'Local Businesses' },
};
const DISCOVER = ['community', 'marketplace'];

/** The menu's parts. `modules` are those switched on. */
export function menuGroups(modules) {
  const items = modules.map(({ key, path, label, icon }) => ({
    key,
    to: path,
    label,
    icon,
    ...IN_MENU[key],
  }));
  return [
    { title: 'Discover', items: [HOME, ...items.filter(({ key }) => DISCOVER.includes(key))] },
    { title: 'Explore', items: items.filter(({ key }) => !DISCOVER.includes(key)) },
    {
      title: 'Your activity',
      items: [
        ACTIVITY,
        { to: '/activity?tab=saved', label: 'Saved', icon: 'bookmark' },
        { to: '/activity?tab=posts', label: 'My Posts', icon: 'article' },
      ],
    },
    { title: 'More', items: MORE },
  ];
}

const OWN_TABS = ['saved', 'posts']; // Activity's tabs with a row of their own

/** Whether the page on show belongs to a menu item. */
export function isCurrent({ to, within = [] }, { pathname, search }) {
  const [path, query] = to.split('?');
  if (path === '/activity') {
    const tab = new URLSearchParams(search).get('tab');
    const own = new URLSearchParams(query).get('tab');
    return pathname === path && (own ? tab === own : !OWN_TABS.includes(tab));
  }
  if (path === '/') return pathname === path;
  return [path, ...within].some((base) => pathname === base || pathname.startsWith(`${base}/`));
}
