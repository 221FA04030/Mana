import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { AskLabel } from '../../components/AskLabel.jsx';
import { Button } from '../../components/Button.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { Field, Form, FormError, Select } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { PhotoPicker } from '../../components/PhotoPicker.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { TypeChoice } from '../../components/TypeChoice.jsx';
import { LISTING_TYPES } from '../../config/listingTypes.js';
import { apiGet } from '../../lib/api.js';
import { useFocusProblem } from '../../lib/useFocusProblem.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { useAuthOptions } from '../auth/useAuth.js';
import { ItemForm } from './ItemForm.jsx';
import { RentalForm } from './RentalForm.jsx';
import { CountedText, StepCard } from './StepParts.jsx';
import { useSaveListing } from './useSaveListing.js';

function ExtraField({ field: { name, label, options, initial }, value, error }) {
  if (!options) {
    return (
      <Field
        label={<AskLabel>{label}</AskLabel>}
        mark="bed"
        name={name}
        type="number"
        inputMode="numeric"
        min={0}
        defaultValue={value}
        error={error}
      />
    );
  }
  return (
    <Select
      label={label}
      name={name}
      options={options}
      defaultValue={String(value ?? initial)}
      error={error}
    />
  );
}

/** Adds a home, or edits the given one. */
function HouseForm({ typeKey, listing, user }) {
  const type = LISTING_TYPES[typeKey];
  const options = useAuthOptions();
  const [photos, setPhotos] = useState(listing?.photos ?? []);
  const [isUploading, setUploading] = useState(false);
  const { save, send } = useSaveListing(typeKey, listing);
  const errors = save.error?.fields ?? {};
  const form = useRef(null);
  useFocusProblem(form, save.error);
  const text = (name) => ({ name, defaultValue: listing?.[name], error: errors[name] });

  function onSubmit(event) {
    event.preventDefault();
    send(event.currentTarget, photos);
  }

  return (
    <Form ref={form} onSubmit={onSubmit} className="mx-auto flex w-full max-w-form flex-col gap-4">
      <StepCard icon="home_work" title="Basic Details">
        <Field label={<AskLabel>Title</AskLabel>} maxLength={100} hint={type.titleHint} {...text('title')} />
        <Field
          label={<AskLabel>{type.priceLabel}</AskLabel>}
          mark="currency_rupee"
          type="number"
          inputMode="numeric"
          min={1}
          {...text('price')}
        />
        <CountedText
          label={<AskLabel>Description (optional)</AskLabel>}
          name="description"
          maxLength={2000}
          defaultValue={listing?.description}
          error={errors.description}
        />
      </StepCard>
      <StepCard icon="bed" title="Home Details">
        {type.fields.map((field) => (
          <ExtraField
            key={field.name}
            field={field}
            value={listing ? listing.details[field.name] : field.initial}
            error={errors[field.name]}
          />
        ))}
      </StepCard>
      <StepCard icon="location_on" title="Location">
        <LocalitySelect
          label={<AskLabel>Locality</AskLabel>}
          mark="location_on"
          defaultValue={listing?.locality ?? user.locality}
          emptyLabel="Choose a locality"
          error={errors.locality}
        />
        <Field
          label={<AskLabel>Address or landmark (optional)</AskLabel>}
          mark="location_on"
          maxLength={160}
          hint="Everyone can see this"
          {...text('address')}
        />
      </StepCard>
      {options?.uploads && (
        <StepCard icon="photo_camera" title="Home Photos">
          <PhotoPicker
            purpose="listing"
            galleryTitle="Home photos"
            hint="Add up to 8 clear photos of your home."
            max={8}
            photos={photos}
            onChange={setPhotos}
            onBusy={setUploading}
          />
        </StepCard>
      )}
      <StepCard icon="call" title="Contact Details">
        <Field
          label={<AskLabel>Your phone number</AskLabel>}
          mark="call"
          type="tel"
          autoComplete="tel"
          maxLength={20}
          hint="Shown only to signed-in people who ask for it"
          {...text('phone')}
        />
      </StepCard>
      <FormError error={save.error} />
      <Button type="submit" isBusy={save.isPending} disabled={isUploading} size="lg">
        {save.isPending ? 'Saving…' : listing ? 'Save changes' : 'Publish'}
        {!save.isPending && <Icon name="check" size={18} />}
      </Button>
    </Form>
  );
}

const FORMS = { product: ItemForm, bike: RentalForm, car: RentalForm, house: HouseForm };
function AnyForm(props) {
  const TypeForm = FORMS[props.typeKey];
  return <TypeForm {...props} />;
}

const { product, house } = LISTING_TYPES;
const CHOICES = {
  product,
  rental: { action: 'Rent out a bike or car', icon: 'car_rental', tile: 'green', to: '/rentals/new' },
  house,
};

export function NewListingPage() {
  const [params] = useSearchParams();
  const typeKey = params.get('type') ?? '';
  const type = Object.hasOwn(LISTING_TYPES, typeKey) ? LISTING_TYPES[typeKey] : null;
  return (
    <SignedIn
      title={type?.action ?? 'What would you like to list?'}
      icon={type?.icon ?? 'sell'}
      reason="Sign in to add your listing."
      about={{ house: 'Find a tenant in Tenali', '': 'Choose what fits best' }[type ? typeKey : '']}
      photo={type === house ? house.photo : undefined}
      hasOwnTop={Boolean(type) && type !== house}
    >
      {(user) =>
        type ? (
          <AnyForm key={typeKey} typeKey={typeKey} user={user} />
        ) : (
          <TypeChoice types={CHOICES} base="/listings/new" />
        )
      }
    </SignedIn>
  );
}

function EditForm({ id, user }) {
  const listing = useQuery({
    queryKey: ['listing', id],
    queryFn: async ({ signal }) => (await apiGet(`/listings/${id}`, { signal })).data,
  });
  return (
    <DetailState
      query={listing}
      icon="sell"
      missing="This listing is no longer here"
      back={{ to: '/activity', label: 'Your listings' }}
    >
      {(data) =>
        data.isMine || (user.role === 'admin' && data.review) ? (
          <AnyForm key={data.id} typeKey={data.type} listing={data} user={user} />
        ) : (
          <StateCard icon="sell" title="Only its owner can edit this listing" />
        )
      }
    </DetailState>
  );
}

export function EditListingPage() {
  const { id } = useParams();
  return (
    <SignedIn title="Edit listing" icon="sell" reason="Sign in to edit your listing.">
      {(user) => <EditForm id={id} user={user} />}
    </SignedIn>
  );
}
