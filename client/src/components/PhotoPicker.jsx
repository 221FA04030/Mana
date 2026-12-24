import { useRef, useState } from 'react';
import { showError } from '../lib/toast.js';
import { uploadPhoto } from '../lib/uploadPhoto.js';
import { Button } from './Button.jsx';
import { IconLabel } from './Field.jsx';
import { Icon } from './Icon.jsx';
import { Spinner } from './Spinner.jsx';
import { t } from '../i18n/t.js';

/** For what can appear in Home's hero, which shows the first photo. */
export const posterHint = () => t('common.addAWidePosterOr');

const shotButton =
  'absolute -right-1.5 inline-flex h-7 w-7 items-center justify-center rounded-full shadow-card before:absolute before:-inset-1.5';

/** A photo that fills its square, with its way off and a way to put another in its place. */
const ShotPhoto = ({ photo, number, isBusy, onRemove, onReplace }) => (
  <>
    <img
      src={photo.url}
      alt={t('common.photoNumber', { number })}
      className="h-full w-full rounded-control border border-border object-cover"
    />
    <button
      type="button"
      disabled={isBusy}
      aria-label={t('common.removePhotoNumber', { number })}
      onClick={() => onRemove(photo.id)}
      className={`-top-1.5 bg-scrim text-on-color ${shotButton}`}
    >
      <Icon name="close" size={16} />
    </button>
    <button
      type="button"
      disabled={isBusy}
      aria-label={t('common.replacePhotoNumber', { number })}
      onClick={() => onReplace(photo.id)}
      className={`-bottom-1.5 bg-surface text-brand-green ${shotButton}`}
    >
      <Icon name="edit" size={16} />
    </button>
  </>
);

/** Where a photo on its way will be. */
const Coming = () => (
  <span
    role="status"
    aria-label={t('common.uploading')}
    className="flex h-full w-full items-center justify-center rounded-control bg-tile-green text-brand-green"
  >
    <Spinner size="sm" />
  </span>
);

/** While another photo is on its way to its place, that shows instead. */
const Shot = ({ replacing, ...shot }) => (replacing === shot.photo.id ? <Coming /> : <ShotPhoto {...shot} />);

const addClass =
  'flex w-full flex-col items-center justify-center rounded-control border-2 border-dashed border-brand-green bg-tile-green/50 text-brand-green transition-colors hover:bg-tile-green';

/** A wide place to add the first photos, then the photos three to a row with room for the next. */
const PhotoGallery = ({ title, hint, max, photos, uploading, onAdd, children, ...shot }) => (
  <fieldset className="flex flex-col gap-3">
    <legend className="sr-only">{title}</legend>
    <div className="flex items-center justify-between gap-3">
      <p className="text-body text-ink-muted">{hint}</p>
      <span className="shrink-0 rounded-full bg-tile-green px-2.5 py-1 text-small font-bold text-brand-green-dark tabular-nums">
        {photos.length}/{max}
      </span>
    </div>
    {photos.length + uploading === 0 ? (
      <button type="button" onClick={onAdd} className={`gap-1 px-4 py-8 ${addClass}`}>
        <Icon name="photo_camera" size={32} />
        <span className="text-reading font-bold">{t('common.addTitle', { title: title.toLowerCase() })}</span>
        <span className="text-small text-ink-muted">{t('common.uploadClearPhotosFromDifferent')}</span>
      </button>
    ) : (
      <ul className="grid grid-cols-3 gap-2.5">
        {photos.map((photo, i) => (
          <li key={photo.id} className="relative aspect-square">
            <Shot photo={photo} number={i + 1} isBusy={uploading > 0 || Boolean(shot.replacing)} {...shot} />
          </li>
        ))}
        {Array.from({ length: uploading }, (_, i) => (
          <li key={i} className="aspect-square">
            <Coming />
          </li>
        ))}
        {photos.length + uploading < max && (
          <li className="aspect-square">
            <button
              type="button"
              disabled={uploading > 0 || Boolean(shot.replacing)}
              onClick={onAdd}
              className={`h-full gap-1 text-small font-bold ${addClass}`}
            >
              <Icon name="photo_camera" size={26} />
              {t('common.addPhoto')}
            </button>
          </li>
        )}
      </ul>
    )}
    {children}
  </fieldset>
);

/** One square for each photo there may be: the photo with its way off, one on its way, or room for another. */
const PhotoSlots = ({ max, photos, uploading, onAdd, children, ...shot }) => (
  <fieldset className="flex flex-col gap-2">
    <legend className="mb-2 text-body font-bold">
      <IconLabel icon="image">
        {t('common.photos2')}{' '}
        <span className="font-normal text-ink-muted">{t('common.upToMax', { max })}</span>
      </IconLabel>
    </legend>
    <ul className="grid grid-cols-4 gap-2">
      {Array.from({ length: max }, (_, i) => {
        const photo = photos[i];
        const isComing = !photo && i < photos.length + uploading;
        return (
          <li key={photo?.id ?? i} className="relative aspect-square">
            {photo && (
              <Shot
                photo={photo}
                number={i + 1}
                isBusy={uploading > 0 || Boolean(shot.replacing)}
                {...shot}
              />
            )}
            {isComing && <Coming />}
            {i === photos.length + uploading && (
              <button
                type="button"
                disabled={uploading > 0 || Boolean(shot.replacing)}
                onClick={onAdd}
                className="flex h-full w-full flex-col items-center justify-center gap-0.5 rounded-control border-2 border-dashed border-brand-green bg-tile-green/50 px-1 text-caption leading-tight font-bold text-brand-green transition-colors hover:bg-tile-green"
              >
                <Icon name="add" size={24} />
                {t('common.addPhotos')}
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
 * form wait, so nothing is saved while a photo is still on its way. `hasSlots` shows a place for each photo;
 * `galleryTitle` names them ("Vehicle photos") and shows a wide place to add them, then rows of three.
 */
export function PhotoPicker({
  purpose,
  max,
  photos,
  onChange,
  onBusy,
  hint,
  hasSlots = false,
  galleryTitle,
}) {
  const input = useRef(null);
  const other = useRef(null); // chooses the one photo that takes another's place
  const [replacing, setReplacing] = useState(null); // the id of the photo that is being replaced
  const toReplace = useRef(null);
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

  /** The old photo stays where it is if the new one does not arrive. */
  async function replace(event) {
    const [file] = event.target.files;
    event.target.value = '';
    if (!file) return;
    const old = toReplace.current;
    setError(null);
    setReplacing(old);
    onBusy(true);
    try {
      const id = await uploadPhoto(file, purpose);
      const url = URL.createObjectURL(file);
      onChange(photos.map((photo) => (photo.id === old ? { id, url } : photo)));
    } catch (failure) {
      setError(failure);
      showError(failure);
    }
    setReplacing(null);
    onBusy(false);
  }

  const shot = {
    replacing,
    onRemove: (id) => onChange(photos.filter((photo) => photo.id !== id)),
    onReplace: (id) => {
      toReplace.current = id;
      other.current.click();
    },
  };
  const file = (
    <>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        aria-label={t('common.choosePhotos')}
        onChange={add}
      />
      <input
        ref={other}
        type="file"
        accept="image/*"
        hidden
        aria-label={t('common.chooseAnotherPhoto')}
        onChange={replace}
      />
    </>
  );
  const problem = error && (
    <p role="alert" className="text-small font-semibold text-coral-red">
      {error.message}
    </p>
  );
  if (hasSlots || galleryTitle) {
    const Look = galleryTitle ? PhotoGallery : PhotoSlots;
    return (
      <Look
        title={galleryTitle}
        hint={hint}
        max={max}
        photos={photos}
        uploading={uploading}
        onAdd={() => input.current.click()}
        {...shot}
      >
        {file}
        {problem}
      </Look>
    );
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-body font-bold">
        {t('common.photos2')}{' '}
        <span className="font-normal text-ink-muted">{t('common.upToMax', { max })}</span>
      </legend>
      {hint && <p className="text-small text-ink-muted">{hint}</p>}
      {photos.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {photos.map((photo, i) => (
            <li key={photo.id} className="relative h-20 w-20">
              <Shot photo={photo} number={i + 1} isBusy={uploading > 0 || Boolean(replacing)} {...shot} />
            </li>
          ))}
        </ul>
      )}
      {file}
      <Button
        disabled={uploading > 0 || Boolean(replacing) || photos.length >= max}
        onClick={() => input.current.click()}
        variant="quiet"
        className="self-start"
      >
        {uploading ? t('common.uploadingUploading', { uploading }) : t('common.addPhotos2')}
      </Button>
      {problem}
    </fieldset>
  );
}
