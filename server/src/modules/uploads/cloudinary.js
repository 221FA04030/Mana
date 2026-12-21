import { createHash, randomUUID } from 'node:crypto';

const FORMATS = 'jpg,jpeg,png,webp,heic,heif';
// Applied as the photo arrives: phone photos shrink, and location data in them is dropped.
const ON_ARRIVAL = 'c_limit,h_1600,q_auto,w_1600';

const folderFor = (purpose, userId) => `mana/${purpose}/${userId}/`;

/** Everything the browser needs to upload one photo straight to Cloudinary. The secret stays here. */
export function signUpload({ cloudName, apiKey, apiSecret }, purpose, userId, now = Date.now()) {
  const params = {
    allowed_formats: FORMATS,
    public_id: folderFor(purpose, userId) + randomUUID(),
    timestamp: String(Math.floor(now / 1000)),
    transformation: ON_ARRIVAL,
  };
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  const signature = createHash('sha1')
    .update(toSign + apiSecret)
    .digest('hex');
  return {
    url: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    fields: { ...params, api_key: apiKey, signature },
  };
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
