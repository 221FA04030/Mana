import { z } from 'zod';
import { localityFilter, photoList, requiredText } from '../../utils/inputs.js';
import { POST_TOPICS } from './post.model.js';

export const postBody = z.strictObject({
  text: requiredText(1000, 'Write something'),
  locality: localityFilter,
  topic: z.enum(POST_TOPICS, 'Choose a topic').optional(),
  photoIds: photoList(4),
});
