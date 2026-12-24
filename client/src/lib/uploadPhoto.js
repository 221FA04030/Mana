import { ApiError, apiSend } from './api.js';
import { t } from '../i18n/t.js';

const MAX_BYTES = 10 * 1024 * 1024;

/** Sends one photo straight to Cloudinary with the server's permission; returns its id to save. */
export async function uploadPhoto(file, purpose) {
  if (!file.type.startsWith('image/')) throw new ApiError(t('common.chooseAPhoto'), 400);
  if (file.size > MAX_BYTES) throw new ApiError(t('common.chooseAPhotoSmallerThan'), 400);

  const { data } = await apiSend('POST', '/uploads/sign', { purpose });
  const form = new FormData();
  Object.entries(data.fields).forEach(([name, value]) => form.append(name, value));
  form.append('file', file);
  const response = await fetch(data.url, { method: 'POST', body: form }).catch(() => null);
  if (!response?.ok) throw new ApiError(t('common.thePhotoCouldNotBe'), response?.status ?? 0);
  return data.fields.public_id;
}
