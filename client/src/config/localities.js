import { words } from '../i18n/t.js';

export const ALL_TENALI = 'All Tenali';

/** Places people can choose in the header. Confirm or extend this list with local knowledge. */
export const LOCALITIES = [
  ALL_TENALI,
  'Morrispet',
  'Chenchupet',
  'Kothapet',
  'Nazirpet',
  'Gandhi Chowk',
  'Bose Road',
];

const NAMES = words({
  [ALL_TENALI]: 'localities.allTenali',
  Morrispet: 'localities.morrispet',
  Chenchupet: 'localities.chenchupet',
  Kothapet: 'localities.kothapet',
  Nazirpet: 'localities.nazirpet',
  'Gandhi Chowk': 'localities.gandhiChowk',
  'Bose Road': 'localities.boseRoad',
  Tenali: 'localities.tenali',
});

/** What to show for a locality. The API, addresses and maps keep the name in LOCALITIES in every language. */
export const localityName = (name) => NAMES[name] ?? name;
