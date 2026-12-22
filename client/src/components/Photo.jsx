import { useState } from 'react';
import { TILE_CLASSES } from '../config/modules.js';
import { Icon } from './Icon.jsx';

/** A photo in a fixed frame. With no photo, or one that fails to load, the frame shows an icon. */
export function Photo({ src, alt = '', icon, iconSize = 32, tile = 'gray', className = '', isMain = false }) {
  const [failedSrc, setFailedSrc] = useState(null);
  if (!src || failedSrc === src) {
    return (
      <span
        aria-hidden="true"
        className={`flex shrink-0 items-center justify-center ${TILE_CLASSES[tile]} ${className}`}
      >
        <Icon name={icon} size={iconSize} className="opacity-60" />
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading={isMain ? 'eager' : 'lazy'}
      fetchPriority={isMain ? 'high' : undefined}
      decoding="async"
      onError={() => setFailedSrc(src)}
      className={`shrink-0 object-cover ${className}`}
    />
  );
}
