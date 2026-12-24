import { useState } from 'react';
import { Button } from '../../components/Button.jsx';
import { FormError, inputClass } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Photo } from '../../components/Photo.jsx';
import { PhotoPicker } from '../../components/PhotoPicker.jsx';
import { cardClass } from '../../components/surfaces.js';
import { apiSend } from '../../lib/api.js';
import { useAction, useAuthOptions, useGuard, useMe } from '../auth/useAuth.js';
import { useJustShared } from './justShared.js';
import { t } from '../../i18n/t.js';
import { localityName } from '../../config/localities.js';

/** A short post, written on the spot under the topic that is open. Create Post has the full form. */
export function Composer({ topic }) {
  const { user } = useMe();
  const guard = useGuard();
  const { share } = useJustShared();
  const canUpload = useAuthOptions()?.uploads;
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState([]);
  const [hasPicker, setPicker] = useState(false);
  const [isUploading, setUploading] = useState(false);
  const create = useAction((body) => apiSend('POST', '/posts', body), {
    refresh: [['posts'], ['home']],
  });

  function onSubmit(event) {
    event.preventDefault();
    if (!text.trim() || create.isPending || isUploading) return;
    const body = {
      text,
      locality: user?.locality || undefined,
      topic,
      photoIds: photos.map(({ id }) => id),
    };
    guard(() =>
      create.mutate(body, {
        onSuccess: ({ data }) => {
          share(data);
          setText('');
          setPhotos([]);
          setPicker(false);
        },
      }),
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      aria-label={t('community.writeAPost')}
      className={`flex flex-col gap-3 p-3 ${cardClass}`}
    >
      <div className="flex items-center gap-2.5">
        <Photo
          src={user?.avatarUrl}
          icon="person_fill"
          iconSize={22}
          tile="green"
          className="h-10 w-10 rounded-full"
        />
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={1000}
          autoComplete="off"
          aria-label={t('community.yourPost')}
          placeholder={t('community.shareOrAskSomething')}
          className={`${inputClass} min-w-0 flex-1 placeholder:text-ink-muted`}
        />
        {canUpload && (
          <button
            type="button"
            aria-label={t('common.addPhotos2')}
            aria-expanded={hasPicker}
            disabled={photos.length > 0 || isUploading}
            onClick={() => setPicker(!hasPicker)}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-tile-green text-brand-green hover:bg-mint-hero"
          >
            <Icon name="photo_camera" size={22} />
          </button>
        )}
      </div>
      {hasPicker && (
        <PhotoPicker purpose="post" max={4} photos={photos} onChange={setPhotos} onBusy={setUploading} />
      )}
      {(text.trim() || photos.length > 0) && (
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 text-small text-ink-muted">
            {user?.locality &&
              t('community.shownWithYourLocalityLocality', { locality: localityName(user.locality) })}
          </p>
          <Button type="submit" isBusy={create.isPending} disabled={!text.trim() || isUploading}>
            {t('common.post')}
          </Button>
        </div>
      )}
      <FormError error={create.error} />
    </form>
  );
}
