/** Our own Cloudinary addresses: how the photo is fitted, then its size. See server/src/modules/uploads/cloudinary.js. */
const SIZED = /(\/image\/upload\/c_(?:fill,g_auto|limit)),w_(\d+),h_(\d+),/;
const SMALLER = [320, 720];

/**
 * The same photo in smaller sizes, for the browser to choose the one that fits. The API gives one size, right for the
 * largest place a photo is shown. Undefined for photos from elsewhere, or already small.
 */
export function photoSrcSet(src) {
  const [, fit, w, h] = SIZED.exec(src) ?? [];
  // A whole photo's real width is not known, only its limit: just the thumbnail's size is safe.
  const widths = (fit?.endsWith('limit') ? [320] : SMALLER).filter((width) => width < w * 0.75);
  if (!widths.length) return undefined;
  const at = (width) => src.replace(SIZED, `$1,w_${width},h_${Math.round((h * width) / w)},`);
  return [...widths.map((width) => `${at(width)} ${width}w`), `${src} ${w}w`].join(', ');
}

/** Our own photo cut for a list's card, whatever small or wide size the API gave; any other address as it is. */
export const atCardSize = (src) => src.replace(SIZED, '/image/upload/c_fill,g_auto,w_560,h_373,');
