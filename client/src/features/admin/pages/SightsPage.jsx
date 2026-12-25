import { useEffect, useRef, useState } from 'react';
import { Badge } from '../../../components/Badge.jsx';
import { Button } from '../../../components/Button.jsx';
import { DeleteButton } from '../../../components/DeleteButton.jsx';
import { Dialog } from '../../../components/Dialog.jsx';
import { Field, FormError } from '../../../components/Field.jsx';
import { Icon } from '../../../components/Icon.jsx';
import { Notice } from '../../../components/Notice.jsx';
import { StateCard } from '../../../components/StateCard.jsx';
import { cardClass } from '../../../components/surfaces.js';
import { can } from '../../../lib/access.js';
import { apiSend } from '../../../lib/api.js';
import { formatDay } from '../../../lib/format.js';
import { uploadPhoto } from '../../../lib/uploadPhoto.js';
import { useAuthOptions, useMe } from '../../auth/useAuth.js';
import { SightSlide } from '../../home/components/SightSlide.jsx';
import { AdminHead, Loaded, Pager } from '../ui/parts.jsx';
import { useAdmin, useAdminAction, useListQuery } from '../useAdmin.jsx';
import { t } from '../../../i18n/t.js';

const FRAME = 'relative aspect-hero overflow-hidden rounded-card bg-tile-green';

/** The address of a chosen file for as long as it is the chosen one. */
function useFileUrl(file) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!file) return undefined;
    const made = URL.createObjectURL(file);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address has to be given back afterwards
    setUrl(made);
    return () => {
      URL.revokeObjectURL(made);
      setUrl(null);
    };
  }, [file]);
  return url;
}

/**
 * A name and a photograph. The photograph is sent only when the form is, so one that is changed or given up
 * never reaches the store of photographs.
 */
function SightDialog({ sight, onClose }) {
  const hasUploads = useAuthOptions()?.uploads;
  const input = useRef(null);
  const sent = useRef(null); // a photo already uploaded is not uploaded again when the rest is tried again
  const [name, setName] = useState(sight?.name ?? '');
  const [file, setFile] = useState(null);
  const [missing, setMissing] = useState({});
  const chosen = useFileUrl(file);
  const save = useAdminAction(
    async () => {
      if (file && sent.current?.file !== file) sent.current = { file, id: await uploadPhoto(file, 'sight') };
      const body = { name: name.trim(), ...(file && { photoId: sent.current.id }) };
      return sight
        ? apiSend('PATCH', `/admin/sights/${sight.id}`, body)
        : apiSend('POST', '/admin/sights', body);
    },
    sight ? undefined : t('admin.placePublished'),
  );
  const errors = { ...save.error?.fields, ...missing };
  const imageUrl = chosen ?? sight?.imageUrl;

  function onSubmit(event) {
    event.preventDefault();
    const left = {
      ...(name.trim().length < 2 && { name: t('admin.enterThePlaceName') }),
      ...(!file && !sight && { photoId: t('admin.addAPhotoOfThePlace') }),
    };
    setMissing(left);
    if (!Object.keys(left).length) save.mutate(undefined, { onSuccess: onClose });
  }

  return (
    <Dialog
      title={sight ? t('admin.editThisPlace') : t('admin.addPlace')}
      onClose={() => !save.isPending && onClose()}
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-3">
        <Field
          label={t('admin.placeName')}
          name="name"
          maxLength={80}
          autoFocus
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={errors.name}
        />
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-body font-bold">{t('admin.placePhoto')}</legend>
          {imageUrl ? (
            <div className={FRAME}>
              <SightSlide name={name.trim() || t('admin.placeName')} imageUrl={imageUrl} />
            </div>
          ) : (
            hasUploads && (
              <button
                type="button"
                onClick={() => input.current.click()}
                className="flex aspect-hero w-full flex-col items-center justify-center gap-1 rounded-control border-2 border-dashed border-brand-green bg-tile-green/50 text-body font-bold text-brand-green transition-colors hover:bg-tile-green"
              >
                <Icon name="photo_camera" size={32} />
                {t('admin.chooseAPhotoOfThePlace')}
              </button>
            )
          )}
          <input
            ref={input}
            type="file"
            accept="image/*"
            hidden
            aria-label={t('admin.placePhoto')}
            onChange={(event) => {
              const [picked] = event.target.files;
              event.target.value = '';
              if (!picked) return;
              setFile(picked);
              setMissing(({ name: noName }) => (noName ? { name: noName } : {}));
            }}
          />
          {imageUrl && hasUploads && (
            <Button
              variant="quiet"
              className="self-start"
              disabled={save.isPending}
              onClick={() => input.current.click()}
            >
              {t('admin.changeThePhoto')}
            </Button>
          )}
          {errors.photoId && (
            <p role="alert" className="text-small font-semibold text-coral-red">
              {errors.photoId}
            </p>
          )}
          {hasUploads === false && <Notice>{t('admin.photosCannotBeUploadedNow')}</Notice>}
        </fieldset>
        <FormError error={save.error} />
        <Button type="submit" size="lg" isBusy={save.isPending}>
          {sight ? t('common.saveChanges') : t('admin.publish')}
        </Button>
      </form>
    </Dialog>
  );
}

function SightCard({ sight, user, onEdit }) {
  const path = `/admin/sights/${sight.id}`;
  const show = useAdminAction((isActive) => apiSend('PATCH', path, { isActive }));
  const remove = useAdminAction(() => apiSend('DELETE', path), t('admin.placeDeleted'));
  const isBusy = show.isPending || remove.isPending;
  return (
    <article aria-label={sight.name} className={`flex h-full flex-col gap-3 p-3 ${cardClass}`}>
      <div className={FRAME}>
        <SightSlide name={sight.name} imageUrl={sight.imageUrl} />
      </div>
      <p className="flex items-center justify-between gap-2 text-small text-ink-muted">
        <Badge tone={sight.isActive ? 'green' : 'gray'}>
          {sight.isActive ? t('admin.published') : t('admin.notPublished')}
        </Badge>
        {formatDay(sight.createdAt)}
      </p>
      <div className="mt-auto flex flex-wrap gap-2">
        {can(user, 'sights.update') && (
          <>
            <Button variant="quiet" disabled={isBusy} onClick={onEdit}>
              {t('admin.edit')}
            </Button>
            <Button
              variant="quiet"
              isBusy={show.isPending}
              disabled={isBusy}
              onClick={() => show.mutate(!sight.isActive)}
            >
              {sight.isActive ? t('admin.unpublish') : t('admin.publish')}
            </Button>
          </>
        )}
        {can(user, 'sights.delete') && (
          <DeleteButton
            what={sight.name}
            isBusy={remove.isPending}
            disabled={isBusy}
            onConfirm={() => remove.mutate()}
          />
        )}
      </div>
    </article>
  );
}

/** "Places": photographs of Tenali for the top of Home when there is nothing to promote. The API calls them sights. */
export function SightsPage() {
  const { user } = useMe();
  const [values, set] = useListQuery([]);
  const query = useAdmin('/sights', values);
  const [open, setOpen] = useState(null); // 'new', or the one being edited
  return (
    <>
      <AdminHead title={t('admin.places')} about={t('admin.placesAbout')}>
        {can(user, 'sights.create') && <Button onClick={() => setOpen('new')}>{t('admin.addPlace')}</Button>}
      </AdminHead>
      <Loaded query={query} title={t('admin.places')}>
        {(data, { meta }) => (
          <>
            {data.length ? (
              <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {data.map((sight) => (
                  <li key={sight.id} className="min-w-0">
                    <SightCard sight={sight} user={user} onEdit={() => setOpen(sight)} />
                  </li>
                ))}
              </ul>
            ) : (
              <StateCard icon="photo_camera" title={t('admin.noPlacesYet')} />
            )}
            <Pager meta={meta} onPage={(page) => set({ page })} />
          </>
        )}
      </Loaded>
      {open && <SightDialog sight={open === 'new' ? null : open} onClose={() => setOpen(null)} />}
    </>
  );
}
