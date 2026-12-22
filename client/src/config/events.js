export const EVENT_CATEGORIES = {
  festival: 'Festivals',
  culture: 'Music & dance',
  community: 'Community',
  education: 'Education',
  health: 'Health',
  sports: 'Sports',
  market: 'Fairs & markets',
};

export const EVENTS = {
  icon: 'celebration',
  tile: 'amber',
  when: { '': 'Any day', today: 'Today', week: 'Next 7 days', month: 'Next 30 days' },
  icons: {
    festival: 'festival',
    culture: 'theater_comedy',
    community: 'diversity_3',
    education: 'school',
    health: 'health_and_safety',
    sports: 'sports_cricket',
    market: 'storefront',
  },
  filters: [{ name: 'price', label: 'Entry', options: { free: 'Free' } }],
};
