import { t } from '../i18n/t.js';

const HOME = {
  to: '/',
  get label() {
    return t('navigation.home');
  },
  icon: 'home',
};
const EXPLORE = {
  to: '/explore',
  get label() {
    return t('navigation.explore');
  },
  icon: 'explore',
};
/** `isSection`: it stays lit on the pages under it, like Create Post. */
const COMMUNITY = {
  to: '/community',
  get label() {
    return t('navigation.community');
  },
  icon: 'groups',
  isSection: true,
};
const PROFILE = {
  to: '/profile',
  get label() {
    return t('navigation.profile');
  },
  icon: 'person',
};

export const ACTIVITY = {
  to: '/activity',
  get label() {
    return t('navigation.activity');
  },
  icon: 'receipt_long',
};
/** The floating bar's middle button. */
export const CREATE = {
  to: '/community/new',
  get label() {
    return t('navigation.createPost');
  },
  icon: 'add',
};

/** Either side of Create in the floating bar on phones and tablets. */
export const BAR_BEFORE = [
  HOME,
  {
    ...ACTIVITY,
    get label() {
      return t('navigation.myActivity');
    },
  },
];
export const BAR_AFTER = [COMMUNITY, PROFILE];

/** The header on wide screens, which has room for Activity; elsewhere it is in the menu and on Profile. */
export const HEADER_ITEMS = [HOME, EXPLORE, COMMUNITY, ACTIVITY, PROFILE];

const MORE = [
  {
    to: '/photo-credits',
    get label() {
      return t('navigation.photoCredits');
    },
    icon: 'photo_camera',
  },
  {
    to: '/help',
    get label() {
      return t('navigation.help');
    },
    icon: 'help',
  },
  {
    to: '/about',
    get label() {
      return t('navigation.about');
    },
    icon: 'info',
  },
];
/** Where the menu's words differ from the module's own, and the lists that belong to it under other addresses. */
const IN_MENU = {
  promotions: { within: ['/events', '/offers', '/ads'] },
  businesses: {
    get label() {
      return t('navigation.localBusinesses');
    },
  },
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
    { title: t('navigation.discover'), items: [HOME, ...items.filter(({ key }) => DISCOVER.includes(key))] },
    { title: t('navigation.explore'), items: items.filter(({ key }) => !DISCOVER.includes(key)) },
    {
      title: t('navigation.yourActivity'),
      items: [
        ACTIVITY,
        { to: '/activity?tab=saved', label: t('common.saved'), icon: 'bookmark' },
        { to: '/activity?tab=posts', label: t('navigation.myPosts'), icon: 'article' },
      ],
    },
    { title: t('common.more'), items: MORE },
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
