import { useRef, useState } from 'react';
import { showError } from '../lib/toast.js';
import { uploadPhoto } from '../lib/uploadPhoto.js';
import { Button } from './Button.jsx';
import { IconLabel } from './Field.jsx';
import { Icon } from './Icon.jsx';
import { Spinner } from './Spinner.jsx';

/** For what can appear in Home's hero, which shows the first photo. */
export const POSTER_HINT =
  'Add a wide poster or photo to appear at the top of Home. Without one it is only in the lists.';

/** One square for each photo there may be: the photo with its way off, one on its way, or room for another. */
const PhotoSlots = ({ max, photos, uploading, onAdd, onRemove, children }) => (
  <fieldset className="flex flex-col gap-2">
    <legend className="mb-2 text-body font-bold">
      <IconLabel icon="image">
        Photos <span className="font-normal text-ink-muted">(up to {max})</span>
      </IconLabel>
    </legend>
    <ul className="grid grid-cols-4 gap-2">
      {Array.from({ length: max }, (_, i) => {
        const photo = photos[i];
        const isComing = !photo && i < photos.length + uploading;
        return (
          <li key={photo?.id ?? i} className="relative aspect-square">
            {photo && (
              <>
                <img
                  src={photo.url}
                  alt={`Photo ${i + 1}`}
                  className="h-full w-full rounded-control border border-border object-cover"
                />
                <button
                  type="button"
                  disabled={uploading > 0}
                  aria-label={`Remove photo ${i + 1}`}
                  onClick={() => onRemove(photo.id)}
                  className="absolute -top-1.5 -right-1.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-ink text-surface shadow-card before:absolute before:-inset-1.5"
                >
                  <Icon name="close" size={16} />
                </button>
              </>
            )}
            {isComing && (
              <span
                role="status"
                aria-label="Uploading"
                className="flex h-full w-full items-center justify-center rounded-control bg-tile-green text-brand-green"
              >
                <Spinner size="sm" />
              </span>
            )}
            {i === photos.length + uploading && (
              <button
                type="button"
                disabled={uploading > 0}
                onClick={onAdd}
                className="flex h-full w-full flex-col items-center justify-center gap-0.5 rounded-control border-2 border-dashed border-brand-green bg-tile-green/50 px-1 text-caption leading-tight font-bold text-brand-green transition-colors hover:bg-tile-green"
              >
                <Icon name="add" size={24} />
                Add Photos
              </button>
            )}
            {i > photos.length + uploading && (
              <span
                aria-hidden="true"
                className="flex h-full w-full items-center justify-center rounded-control border border-border bg-surface-soft text-border-strong"
              >
                <Icon name="image" size={24} />
              </span>
            )}
          </li>
        );
      })}
    </ul>
    {children}
  </fieldset>
);

/**
 * Photos for a form: `photos` is [{ id, url }], uploaded as they are chosen. `onBusy` lets the
 * form wait, so nothing is saved while a photo is still on its way. `hasSlots` shows a place for each photo.
 */
export function PhotoPicker({ purpose, max, photos, onChange, onBusy, hint, hasSlots = false }) {
  const input = useRef(null);
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState(null);

  async function add(event) {
    const files = [...event.target.files].slice(0, max - photos.length);
    event.target.value = '';
    if (!files.length) return;
    setError(null);
    setUploading(files.length);
    onBusy(true);
    const results = await Promise.allSettled(files.map((file) => uploadPhoto(file, purpose)));
    const added = results.flatMap(({ status, value }, i) =>
      status === 'fulfilled' ? [{ id: value, url: URL.createObjectURL(files[i]) }] : [],
    );
    onChange([...photos, ...added]);
    const failure = results.find((result) => result.status === 'rejected')?.reason ?? null;
    setError(failure);
    if (failure) showError(failure);
    setUploading(0);
    onBusy(false);
  }

  const file = (
    <input
      ref={input}
      type="file"
      accept="image/*"
      multiple
      hidden
      aria-label="Choose photos"
      onChange={add}
    />
  );
  const problem = error && (
    <p role="alert" className="text-small font-semibold text-coral-red">
      {error.message}
    </p>
  );
  if (hasSlots) {
    return (
      <PhotoSlots
        max={max}
        photos={photos}
        uploading={uploading}
        onAdd={() => input.current.click()}
        onRemove={(id) => onChange(photos.filter((photo) => photo.id !== id))}
      >
        {file}
        {problem}
      </PhotoSlots>
    );
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-body font-bold">
        Photos <span className="font-normal text-ink-muted">(up to {max})</span>
      </legend>
      {hint && <p className="text-small text-ink-muted">{hint}</p>}
      {photos.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {photos.map(({ id, url }, i) => (
            <li key={id} className="relative">
              <img src={url} alt={`Photo ${i + 1}`} className="h-20 w-20 rounded-control object-cover" />
              <button
                type="button"
                disabled={uploading > 0}
                aria-label={`Remove photo ${i + 1}`}
                onClick={() => onChange(photos.filter((photo) => photo.id !== id))}
                className="absolute -top-1.5 -right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-ink text-surface"
              >
                <Icon name="close" size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {file}
      <Button
        disabled={uploading > 0 || photos.length >= max}
        onClick={() => input.current.click()}
        variant="quiet"
        className="self-start"
      >
        {uploading ? `Uploading ${uploading}…` : 'Add photos'}
      </Button>
      {problem}
    </fieldset>
  );
}
