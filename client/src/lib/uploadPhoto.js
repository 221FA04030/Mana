import { ApiError, apiSend } from './api.js';

const MAX_BYTES = 10 * 1024 * 1024;
const FAILED = 'The photo could not be uploaded. Please try again.';

/** Sends one photo straight to Cloudinary with the server's permission; returns its id to save. */
export async function uploadPhoto(file, purpose) {
  if (!file.type.startsWith('image/')) throw new ApiError('Choose a photo.', 400);
  if (file.size > MAX_BYTES) throw new ApiError('Choose a photo smaller than 10 MB.', 400);

  const { data } = await apiSend('POST', '/uploads/sign', { purpose });
  const form = new FormData();
  Object.entries(data.fields).forEach(([name, value]) => form.append(name, value));
  form.append('file', file);
  const response = await fetch(data.url, { method: 'POST', body: form }).catch(() => null);
  if (!response?.ok) throw new ApiError(FAILED, response?.status ?? 0);
  return data.fields.public_id;
}
