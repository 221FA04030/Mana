import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { DetailState } from '../../components/DetailState.jsx';
import { Field, FormError } from '../../components/Field.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { PhotoPicker } from '../../components/PhotoPicker.jsx';
import { pillButton, StateCard } from '../../components/StateCard.jsx';
import { TextArea } from '../../components/TextArea.jsx';
import { TypeChoice } from '../../components/TypeChoice.jsx';
import { PLACE_TYPES } from '../../config/placeTypes.js';
import { apiSend } from '../../lib/api.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { useAction, useAuthOptions } from '../auth/useAuth.js';
import { usePlace } from './PlacePage.jsx';

function toBody(form, typeKey, photos) {
  const body = Object.fromEntries(new FormData(form));
  for (const { name, type } of PLACE_TYPES[typeKey].fields) {
    if (type === 'number') body[name] = body[name] === '' ? undefined : Number(body[name]);
  }
  return { ...body, type: typeKey, photoIds: photos.map((photo) => photo.id) };
}

/** Adds a place, or edits the given one. Either way it goes to review. */
function PlaceForm({ typeKey, place }) {
  const type = PLACE_TYPES[typeKey];
  const navigate = useNavigate();
  const options = useAuthOptions();
  const [photos, setPhotos] = useState(place?.photos ?? []);
  const [isUploading, setUploading] = useState(false);
  const save = useAction(
    (body) => (place ? apiSend('PUT', `/places/${place.id}`, body) : apiSend('POST', '/places', body)),
    { refresh: [['places'], ['place'], ['home']] },
  );
  const errors = save.error?.fields ?? {};
  const bound = (name) => ({ name, defaultValue: place?.[name] ?? undefined, error: errors[name] });

  function onSubmit(event) {
    event.preventDefault();
    save.mutate(toBody(event.currentTarget, typeKey, photos), {
      onSuccess: ({ data }) => navigate(`/places/${data.id}`, { replace: true }),
    });
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex max-w-lg flex-col gap-3">
      <p className="text-[13px] text-ink-muted">
        {place
          ? 'Your changes are checked before others can see them. Until then the place is not shown.'
          : 'We check every place before others can see it.'}
      </p>
      <Field label="Name" maxLength={100} {...bound('name')} />
      <Field label="Kind" maxLength={60} hint={type.categoryHint} {...bound('category')} />
      <LocalitySelect defaultValue={place?.locality} emptyLabel="Choose a locality" error={errors.locality} />
      {type.fields.map(({ name, ...field }) => (
        <Field key={name} {...field} {...bound(name)} />
      ))}
      <Field
        label="Opening hours (optional)"
        maxLength={120}
        hint="For example: 6 AM to 11 AM, closed on Sunday"
        {...bound('hours')}
      />
      <TextArea
        label="About (optional)"
        name="description"
        maxLength={2000}
        defaultValue={place?.description ?? undefined}
      />
      {options?.uploads && (
        <PhotoPicker purpose="place" max={8} photos={photos} onChange={setPhotos} onBusy={setUploading} />
      )}
      <FormError error={save.error} />
      <button
        type="submit"
        disabled={save.isPending || isUploading}
        className={`${pillButton} h-11 disabled:opacity-60`}
      >
        {save.isPending ? 'Sending…' : 'Send for approval'}
      </button>
    </form>
  );
}

export function NewPlacePage() {
  const [params] = useSearchParams();
  const typeKey = params.get('type') ?? '';
  const type = Object.hasOwn(PLACE_TYPES, typeKey) ? PLACE_TYPES[typeKey] : null;
  return (
    <SignedIn
      title={type?.action ?? 'What would you like to add?'}
      icon={type?.icon ?? 'storefront'}
      reason="Sign in to add your place."
    >
      {() =>
        type ? (
          <PlaceForm key={typeKey} typeKey={typeKey} />
        ) : (
          <TypeChoice types={PLACE_TYPES} base="/places/new" />
        )
      }
    </SignedIn>
  );
}

function EditForm({ id }) {
  return (
    <DetailState
      query={usePlace(id)}
      icon="storefront"
      missing="This place is no longer here"
      back={{ to: '/activity?tab=places', label: 'Your places' }}
    >
      {(data) =>
        data.isMine ? (
          <PlaceForm key={data.id} typeKey={data.type} place={data} />
        ) : (
          <StateCard icon="storefront" title="Only its owner can edit this place" />
        )
      }
    </DetailState>
  );
}

export function EditPlacePage() {
  const { id } = useParams();
  return (
    <SignedIn title="Edit place" icon="storefront" reason="Sign in to edit your place.">
      {() => <EditForm id={id} />}
    </SignedIn>
  );
}
