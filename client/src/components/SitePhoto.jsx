import { PHOTOS, photoSources } from '../config/photos.js';

/** One of the site's own photographs (config/photos.js). `sizes` says how wide it is shown, as in HTML. */
export function SitePhoto({ name, sizes, className = '', isMain = false, alt = PHOTOS[name].alt }) {
  const { avif, webp, src, width, height } = photoSources(name);
  return (
    <picture className="contents *:[source]:hidden">
      {avif && <source type="image/avif" srcSet={avif} sizes={sizes} />}
      <source type="image/webp" srcSet={webp} sizes={sizes} />
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={isMain ? 'eager' : 'lazy'}
        fetchPriority={isMain ? 'high' : undefined}
        decoding="async"
        className={`object-cover ${className}`}
      />
    </picture>
  );
}
