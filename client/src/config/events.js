import { t, words } from '../i18n/t.js';

export const EVENT_CATEGORIES = words({
  festival: 'options.festivals',
  culture: 'options.musicAndDance',
  community: 'navigation.community',
  education: 'options.education',
  health: 'options.health',
  sports: 'options.sports',
  market: 'options.fairsAndMarkets',
});

export const EVENTS = {
  icon: 'celebration',
  tile: 'amber',
  when: words({
    '': 'options.anyDay',
    today: 'common.today',
    week: 'options.next7Days',
    month: 'options.next30Days',
  }),
  icons: {
    festival: 'festival',
    culture: 'theater_comedy',
    community: 'diversity_3',
    education: 'school',
    health: 'health_and_safety',
    sports: 'sports_cricket',
    market: 'storefront',
  },
  filters: [
    {
      name: 'price',
      get label() {
        return t('common.entry');
      },
      options: {
        get free() {
          return t('common.free');
        },
      },
    },
  ],
};
