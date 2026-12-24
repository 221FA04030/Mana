import { words } from '../i18n/t.js';

/** What a post can be about. The keys are the API's. */
export const TOPICS = words({
  question: 'common.questions',
  update: 'options.localUpdates',
  recommend: 'common.recommendations',
  help: 'options.helpNeeded',
  lost_found: 'options.lostAndFound',
  culture: 'options.culture',
});
export const TOPIC_ICONS = {
  question: 'help',
  update: 'campaign',
  recommend: 'star_fill',
  help: 'volunteer_activism',
  lost_found: 'person_search',
  culture: 'theater_comedy',
};
