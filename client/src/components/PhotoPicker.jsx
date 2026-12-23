import { useRef, useState } from 'react';
import { showError } from '../lib/toast.js';
import { uploadPhoto } from '../lib/uploadPhoto.js';
import { Button } from './Button.jsx';
import { Icon } from './Icon.jsx';

/** For what can appear in Home's hero, which shows the first photo. */
export const POSTER_HINT =
  'Add a wide poster or photo to appear at the top of Home. Without one it is only in the lists.';

/**
 * Photos for a form: `photos` is [{ id, url }], uploaded as they are chosen. `onBusy` lets the
 * form wait, so nothing is saved while a photo is still on its way.
 */
export function PhotoPicker({ purpose, max, photos, onChange, onBusy, hint }) {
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
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        aria-label="Choose photos"
        onChange={add}
      />
      <Button
        disabled={uploading > 0 || photos.length >= max}
        onClick={() => input.current.click()}
        variant="quiet"
        className="self-start"
      >
        {uploading ? `Uploading ${uploading}…` : 'Add photos'}
      </Button>
      {error && (
        <p role="alert" className="text-small font-semibold text-coral-red">
          {error.message}
        </p>
      )}
    </fieldset>
  );
}
