import { createHash, randomUUID } from 'node:crypto';

const FORMATS = 'jpg,jpeg,png,webp,heic,heif';
// Applied as the photo arrives: phone photos shrink, and location data in them is dropped.
const ON_ARRIVAL = 'c_limit,h_1600,q_auto,w_1600';

const folderFor = (purpose, userId) => `mana/${purpose}/${userId}/`;

/** What a photo is for; each has its own folder. */
export const PHOTO_PURPOSES = Object.freeze([
  'avatar',
  'post',
  'listing',
  'place',
  'event',
  'promotion',
  'job',
  'stall',
  'announcement',
  'sight',
]);

const seconds = (now) => String(Math.floor(now / 1000));

function sign(params, apiSecret) {
  const text = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return createHash('sha1')
    .update(text + apiSecret)
    .digest('hex');
}

/** Everything the browser needs to upload one photo straight to Cloudinary. The secret stays here. */
export function signUpload({ cloudName, apiKey, apiSecret }, purpose, userId, now = Date.now()) {
  const params = {
    allowed_formats: FORMATS,
    public_id: folderFor(purpose, userId) + randomUUID(),
    timestamp: seconds(now),
    transformation: ON_ARRIVAL,
  };
  return {
    url: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    fields: { ...params, api_key: apiKey, signature: sign(params, apiSecret) },
  };
}

/**
 * Deletes photos nobody uses any more. The content is already gone by now, so a failure is
 * logged for clean-up and never shown to the person.
 */
export async function deletePhotos({ cloudinary }, publicIds) {
  if (!cloudinary) return;
  const { cloudName, apiKey, apiSecret } = cloudinary;
  const url = `https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`;
  await Promise.all(
    publicIds.filter(Boolean).map(async (publicId) => {
      const params = { invalidate: 'true', public_id: publicId, timestamp: seconds(Date.now()) };
      const body = new URLSearchParams({ ...params, api_key: apiKey, signature: sign(params, apiSecret) });
      const request = { method: 'POST', body, signal: AbortSignal.timeout(10_000) };
      const response = await fetch(url, request).catch(() => null);
      if (!response?.ok) console.error(`Photo not deleted: ${publicId}`);
    }),
  );
}

export const ownsPhoto = (publicId, purpose, userId) => {
  const folder = folderFor(purpose, userId);
  return publicId.startsWith(folder) && /^[\w-]+$/.test(publicId.slice(folder.length));
};

/** A cropped, compressed address for a stored photo; null when there is none to show. */
export function photoUrl(config, publicId, { width, height }) {
  if (!publicId || !config.cloudinary) return null;
  return `https://res.cloudinary.com/${config.cloudinary.cloudName}/image/upload/c_fill,g_auto,w_${width},h_${height},f_auto,q_auto/${publicId}`;
}

/** Photos for a detail page: whole, not cropped. `id` lets the owner keep one while editing. */
export const largePhotos = (config, publicIds) =>
  config.cloudinary
    ? publicIds.map((id) => ({
        id,
        url: `https://res.cloudinary.com/${config.cloudinary.cloudName}/image/upload/c_limit,w_1200,h_900,f_auto,q_auto/${id}`,
      }))
    : [];
