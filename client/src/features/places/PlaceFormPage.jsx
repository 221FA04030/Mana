import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AskLabel } from '../../components/AskLabel.jsx';
import { CheckGroup, Field, TextArea } from '../../components/Field.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { PhotoPicker } from '../../components/PhotoPicker.jsx';
import { TypeChoice } from '../../components/TypeChoice.jsx';
import { PLACE_TYPES } from '../../config/placeTypes.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { useAuthOptions } from '../auth/useAuth.js';
import { CountedText, StepCard } from '../listings/StepParts.jsx';
import { KINDS } from '../review/kinds.js';
import { EditReviewed, ReviewedForm } from '../review/ReviewedForm.jsx';
import { useSaveReviewed } from '../review/useReviewed.js';
import { afterSaving } from '../submissions/submission.js';

/** The type's own fields that belong with its locality; the others are about what it offers. */
const WHERE = ['address', 'phone'];
const MARKS = { address: 'location_on', phone: 'call', knownFor: 'star' };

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

  /** One of the type's own fields. Every number among them is a price. */
  function ask({ name, kind, isLong, label, ...field }) {
    const words = <AskLabel>{label}</AskLabel>;
    if (kind === 'many')
      return <CheckGroup key={name} name={name} label={label} {...field} defaultValue={place?.[name]} />;
    if (isLong) return <TextArea key={name} label={words} rows={6} {...field} {...bound(name)} />;
    const mark = field.type === 'number' ? 'currency_rupee' : MARKS[name];
    return <Field key={name} label={words} mark={mark} {...field} {...bound(name)} />;
  }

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
      <StepCard icon={type.icon} title="Basic Details">
        <Field label={<AskLabel>Name</AskLabel>} maxLength={100} {...bound('name')} />
        <Field
          label={<AskLabel>Kind</AskLabel>}
          mark="category"
          maxLength={60}
          hint={type.categoryHint}
          {...bound('category')}
        />
        <CountedText
          label={<AskLabel>About (optional)</AskLabel>}
          name="description"
          maxLength={2000}
          defaultValue={place?.description ?? undefined}
          error={errors.description}
        />
      </StepCard>
      <StepCard icon="description" title={type.details ?? 'Opening Hours'}>
        {type.fields.filter(({ name }) => !WHERE.includes(name)).map(ask)}
        <Field
          label={<AskLabel>Opening hours (optional)</AskLabel>}
          mark="schedule"
          maxLength={120}
          hint="For example: 6 AM to 11 AM, closed on Sunday"
          {...bound('hours')}
        />
      </StepCard>
      <StepCard icon="location_on" title="Location & Contact">
        <LocalitySelect
          label={<AskLabel>Locality</AskLabel>}
          mark="location_on"
          defaultValue={place?.locality}
          emptyLabel="Choose a locality"
          error={errors.locality}
        />
        {type.fields.filter(({ name }) => WHERE.includes(name)).map(ask)}
      </StepCard>
      {options?.uploads && (
        <StepCard icon="photo_camera" title="Photos">
          <PhotoPicker
            purpose="place"
            galleryTitle="Photos"
            hint="Add up to 8 clear photos."
            max={8}
            photos={photos}
            onChange={setPhotos}
            onBusy={setUploading}
          />
        </StepCard>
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
      about={type ? 'Help people in Tenali find you' : 'Choose what fits best'}
      photo={type?.photo ?? 'market'}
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
