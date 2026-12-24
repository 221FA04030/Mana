import { useRef, useState } from 'react';
import { Badge } from './Badge.jsx';
import { Icon } from './Icon.jsx';
import { NoPhoto } from './NoPhoto.jsx';
import { Photo } from './Photo.jsx';
import { t } from '../i18n/t.js';

/** A detail page's photos: one at a time, swiped or stepped through, with thumbnails below, or `hasDots` instead. */
export function Gallery({ photos, name, type, hasDots = false }) {
  const strip = useRef(null);
  const [shown, setShown] = useState(0);
  const round = hasDots ? 'rounded-panel' : 'rounded-card';
  const shape = `aspect-4/3 w-full ${round}`;
  if (!photos.length) return <NoPhoto icon={type.icon} className={`h-44 w-full md:h-72 ${round}`} />;

  const go = (i) => strip.current.scrollTo({ left: strip.current.clientWidth * i, behavior: 'smooth' });
  const step = (icon, label, i, side) =>
    photos[i] && (
      <button
        type="button"
        aria-label={label}
        onClick={() => go(i)}
        className={`absolute top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-surface text-brand-green shadow-card ${side}`}
      >
        <Icon name={icon} size={22} />
      </button>
    );

  return (
    <div
      role="group"
      aria-label={t('common.photosOfName', { name })}
      className="flex min-w-0 flex-col gap-2.5"
    >
      <div className="relative">
        <ul
          ref={strip}
          onScroll={({ currentTarget: { scrollLeft, clientWidth } }) =>
            clientWidth && setShown(Math.round(scrollLeft / clientWidth))
          }
          className={`no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain ${round}`}
        >
          {photos.map(({ id, url }, i) => (
            <li key={id} className="w-full shrink-0 snap-start snap-always">
              <a href={url} target="_blank" rel="noreferrer" className="block -outline-offset-4">
                <Photo
                  src={url}
                  alt={i ? t('common.namePhotoI', { name, i: i + 1 }) : name}
                  icon={type.icon}
                  iconSize={72}
                  tile={type.tile}
                  isMain={i === 0}
                  className={shape}
                />
              </a>
            </li>
          ))}
        </ul>
        {step('chevron_left', t('common.previousPhoto'), shown - 1, 'left-3')}
        {step('chevron_right', t('common.nextPhoto'), shown + 1, 'right-3')}
        {photos.length > 1 && (
          <span className={`absolute right-3 flex ${hasDots ? 'top-3' : 'bottom-3'}`}>
            <Badge tone={hasDots ? 'dark' : 'leaf'}>
              {shown + 1} / {photos.length}
            </Badge>
          </span>
        )}
      </div>
      {hasDots && photos.length > 1 && (
        <ul className="flex justify-center">
          {photos.map(({ id }, i) => (
            <li key={id}>
              <button
                type="button"
                aria-label={t('common.showPhotoI', { i: i + 1 })}
                aria-current={i === shown}
                onClick={() => go(i)}
                className="group/dot inline-flex h-7 w-6 items-center justify-center"
              >
                <span
                  className={`h-2 w-2 rounded-full transition-colors ${i === shown ? 'bg-brand-green' : 'bg-border-strong group-hover/dot:bg-ink-muted'}`}
                />
              </button>
            </li>
          ))}
        </ul>
      )}
      {!hasDots && photos.length > 1 && (
        <ul className="no-scrollbar relative flex gap-2 overflow-x-auto p-0.5">
          {photos.map(({ id, url }, i) => (
            <li key={id} className="shrink-0">
              <button
                type="button"
                aria-label={t('common.showPhotoI', { i: i + 1 })}
                aria-current={i === shown}
                onClick={() => go(i)}
                className={`block overflow-hidden rounded-control border-2 ${i === shown ? 'border-brand-green' : 'border-border'}`}
              >
                <Photo src={url} icon={type.icon} tile={type.tile} className="h-16 w-20" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
