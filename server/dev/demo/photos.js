/**
 * Puts the demo photos in Cloudinary, which is the only place the site shows photos from. Each record gets
 * its own copy in its owner's folder. Photos already there are left alone, and nothing is overwritten.
 */
import { SOURCES } from './photoSources.js';

const AT_ONCE = 6;

const api = ({ cloudName, apiKey, apiSecret }) => {
  const headers = { Authorization: `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString('base64')}` };
  return async (path, options = {}) => {
    const url = `https://api.cloudinary.com/v1_1/${cloudName}/${path}`;
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(60_000), ...options });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error?.message ?? `Cloudinary answered ${response.status}`);
    return body;
  };
};

/** The ids of the demo photos stored so far. */
async function storedIds(call) {
  const ids = new Set();
  let cursor;
  do {
    const query = new URLSearchParams({ prefix: 'mana/', max_results: '500' });
    if (cursor) query.set('next_cursor', cursor);
    const page = await call(`resources/image/upload?${query}`);
    for (const { public_id: id } of page.resources) ids.add(id);
    cursor = page.next_cursor;
  } while (cursor);
  return ids;
}

/** Runs the jobs a few at a time; one that fails is noted and does not stop the rest. */
async function runAll(jobs, work, failed) {
  const waiting = [...jobs];
  const worker = async () => {
    for (let job = waiting.shift(); job; job = waiting.shift()) {
      await work(job).catch((err) => failed.push(`${job.id}: ${err.message}`));
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
}

export async function uploadPhotos(cloudinary, photos) {
  const call = api(cloudinary);
  const stored = await storedIds(call);
  const failed = [];
  const upload = async ({ id, file }) => {
    const body = new URLSearchParams({
      file,
      public_id: id,
      overwrite: 'false',
      transformation: 'c_limit,h_1600,q_auto,w_1600',
    });
    await call('image/upload', { method: 'POST', body });
    stored.add(id);
  };

  const wanted = photos.filter(({ id }) => !stored.has(id));
  // Each source is fetched from its website once; the records' copies are then made inside Cloudinary.
  const master = (photo) => `mana/demo/${photo}`;
  const masters = [...new Set(wanted.map(({ photo }) => photo))]
    .map((photo) => ({ id: master(photo), file: SOURCES[photo].file }))
    .filter(({ id }) => !stored.has(id));
  await runAll(masters, upload, failed);

  const copies = wanted
    .filter(({ photo }) => stored.has(master(photo)))
    .map(({ id, photo }) => ({
      id,
      file: `https://res.cloudinary.com/${cloudinary.cloudName}/image/upload/${master(photo)}`,
    }));
  await runAll(copies, upload, failed);
  return { added: copies.filter(({ id }) => stored.has(id)).length, failed };
}
