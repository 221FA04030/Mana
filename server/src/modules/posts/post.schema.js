import { z } from 'zod';
import { localityFilter, photoList, requiredText } from '../../utils/inputs.js';

export const postBody = z.strictObject({
  text: requiredText(1000, 'Write something'),
  locality: localityFilter,
  photoIds: photoList(4),
});
