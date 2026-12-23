import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckGroup, Field, TextArea } from '../../components/Field.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { PhotoPicker } from '../../components/PhotoPicker.jsx';
import { TypeChoice } from '../../components/TypeChoice.jsx';
import { PLACE_TYPES } from '../../config/placeTypes.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { useAuthOptions } from '../auth/useAuth.js';
import { KINDS } from '../review/kinds.js';
import { EditReviewed, ReviewedForm } from '../review/ReviewedForm.jsx';
import { useSaveReviewed } from '../review/useReviewed.js';
import { afterSaving } from '../submissions/submission.js';

function toBody(form, typeKey, photos) {
  const data = new FormData(form);
  const body = Object.fromEntries(data);
  for (const { name, type, kind } of PLACE_TYPES[typeKey].fields) {
    if (kind === 'many') body[name] = data.getAll(name);
    if (type === 'number') body[name] = body[name] === '' ? undefined : Number(body[name]);
  }
  return { ...body, type: typeKey, photoIds: photos.map((photo) => photo.id) };
}

function PlaceForm({ typeKey, place }) {
  const type = PLACE_TYPES[typeKey];
  const navigate = useNavigate();
  const options = useAuthOptions();
  const [photos, setPhotos] = useState(place?.photos ?? []);
  const [isUploading, setUploading] = useState(false);
  const save = useSaveReviewed(KINDS.place, place);
  const errors = save.error?.fields ?? {};
  const bound = (name) => ({ name, defaultValue: place?.[name] ?? undefined, error: errors[name] });

  function onSubmit(event) {
    event.preventDefault();
    save.mutate(toBody(event.currentTarget, typeKey, photos), {
      onSuccess: ({ data }) => {
        const [to, state] = afterSaving('place', data, !place);
        navigate(to, { replace: true, state });
      },
    });
  }

  return (
    <ReviewedForm save={save} isEditing={Boolean(place)} isUploading={isUploading} onSubmit={onSubmit}>
      <Field label="Name" maxLength={100} {...bound('name')} />
      <Field label="Kind" maxLength={60} hint={type.categoryHint} {...bound('category')} />
      <LocalitySelect defaultValue={place?.locality} emptyLabel="Choose a locality" error={errors.locality} />
      {type.fields.map(({ name, kind, isLong, ...field }) => {
        if (kind === 'many')
          return <CheckGroup key={name} name={name} {...field} defaultValue={place?.[name]} />;
        const Box = isLong ? TextArea : Field;
        return <Box key={name} {...field} {...bound(name)} />;
      })}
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
    </ReviewedForm>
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

export const EditPlacePage = () => (
  <EditReviewed kind={KINDS.place} icon="storefront">
    {(place) => <PlaceForm key={place.id} typeKey={place.type} place={place} />}
  </EditReviewed>
);
