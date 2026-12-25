import { deletePhotos } from '../uploads/cloudinary.js';
import { KINDS } from './kinds.js';

/** Stalls that were once places keep their photos in that folder. */
const FOLDERS = { stall: ['stall', 'place'] };

/** Of these photos, the ones something published still shows. Each kind's photos are in a folder named after it. */
async function stillUsed(photos) {
  const used = await Promise.all(
    Object.entries(KINDS).map(([kind, { Model }]) => {
      const ids = photos.filter((photo) =>
        (FOLDERS[kind] ?? [kind]).some((folder) => photo.startsWith(`mana/${folder}/`)),
      );
      return ids.length ? Model.distinct('photoIds', { photoIds: { $in: ids } }) : [];
    }),
  );
  return new Set(used.flat());
}

/**
 * After a change or a delete is saved: removes the photos it dropped, but not one that another item still shows.
 * When that cannot be told, the photos stay: one left over does less harm than one missing.
 */
export async function dropPhotos(config, photoIds) {
  if (!photoIds.length) return;
  try {
    const used = await stillUsed(photoIds);
    await deletePhotos(
      config,
      photoIds.filter((photo) => !used.has(photo)),
    );
  } catch (err) {
    console.error('Photos not cleaned up:', err);
  }
}
