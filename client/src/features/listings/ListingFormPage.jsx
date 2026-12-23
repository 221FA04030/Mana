import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { Field, Form, FormError, Select, TextArea } from '../../components/Field.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { PhotoPicker } from '../../components/PhotoPicker.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { TypeChoice } from '../../components/TypeChoice.jsx';
import { LISTING_TYPES } from '../../config/listingTypes.js';
import { isRental } from '../../config/rentals.js';
import { apiGet, apiSend } from '../../lib/api.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { useAction, useAuthOptions } from '../auth/useAuth.js';
import { savedOrWaiting } from '../../lib/toast.js';
import { afterSaving } from '../submissions/submission.js';

/** Form boxes hold text; an empty number box means "not given", never zero. */
const READ = {
  number: (value) => (value === '' ? undefined : Number(value)),
  boolean: (value) => value === 'true',
  text: (value) => value || undefined, // "Choose" means nothing was said
};

function toBody(form, typeKey, photos) {
  const { price, ...raw } = Object.fromEntries(new FormData(form));
  const extras = LISTING_TYPES[typeKey].fields.map(({ name, kind = 'text' }) => [
    name,
    READ[kind](raw[name]),
  ]);
  return {
    ...raw,
    ...Object.fromEntries(extras),
    type: typeKey,
    price: READ.number(price),
    photoIds: photos.map((photo) => photo.id),
  };
}

function ExtraField({ field, value, error }) {
  const { name, label, hint, options, initial, isLong, maxLength } = field;
  if (isLong)
    return (
      <TextArea
        label={label}
        name={name}
        hint={hint}
        maxLength={maxLength}
        defaultValue={value}
        error={error}
      />
    );
  if (!options) {
    return (
      <Field
        label={label}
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

/** Adds a listing, or edits the given one. */
function ListingForm({ typeKey, listing, user }) {
  const type = LISTING_TYPES[typeKey];
  const navigate = useNavigate();
  const options = useAuthOptions();
  const [photos, setPhotos] = useState(listing?.photos ?? []);
  const [isUploading, setUploading] = useState(false);
  const save = useAction(
    (body) =>
      listing ? apiSend('PUT', `/listings/${listing.id}`, body) : apiSend('POST', '/listings', body),
    {
      refresh: [['listings'], ['listing'], ['home']],
      done: savedOrWaiting('listing', `Listing ${listing ? 'updated' : 'published'} successfully!`),
    },
  );
  const isChecked = isRental(typeKey);
  const errors = save.error?.fields ?? {};
  const text = (name) => ({ name, defaultValue: listing?.[name], error: errors[name] });

  function onSubmit(event) {
    event.preventDefault();
    save.mutate(toBody(event.currentTarget, typeKey, photos), {
      onSuccess: ({ data }) => {
        const [to, state] = afterSaving('listing', data, !listing);
        navigate(to, { replace: true, state });
      },
    });
  }

  return (
    <Form onSubmit={onSubmit}>
      {isChecked && (
        <p className="text-body text-ink-muted">
          {listing
            ? 'Your changes are checked first, unless you only change whether it is available.'
            : 'We check every rental before others can see it.'}
        </p>
      )}
      <Field label="Title" maxLength={100} hint={type.titleHint} {...text('title')} />
      <Field label={type.priceLabel} type="number" inputMode="numeric" min={1} {...text('price')} />
      {type.fields.map((field) => (
        <ExtraField
          key={field.name}
          field={field}
          value={listing ? listing.details[field.name] : field.initial}
          error={errors[field.name]}
        />
      ))}
      <LocalitySelect
        defaultValue={listing?.locality ?? user.locality}
        emptyLabel="Choose a locality"
        error={errors.locality}
      />
      <Field
        label="Address or landmark (optional)"
        maxLength={160}
        hint="Everyone can see this"
        {...text('address')}
      />
      <TextArea
        label="Description (optional)"
        name="description"
        maxLength={2000}
        defaultValue={listing?.description}
      />
      {options?.uploads && (
        <PhotoPicker purpose="listing" max={8} photos={photos} onChange={setPhotos} onBusy={setUploading} />
      )}
      <Field
        label="Your phone number"
        type="tel"
        autoComplete="tel"
        maxLength={20}
        hint="Shown only to signed-in people who ask for it"
        {...text('phone')}
      />
      <FormError error={save.error} />
      <Button type="submit" disabled={save.isPending || isUploading} size="lg">
        {save.isPending ? 'Saving…' : listing ? 'Save changes' : isChecked ? 'Send for approval' : 'Publish'}
      </Button>
    </Form>
  );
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
    >
      {(user) =>
        type ? (
          <ListingForm key={typeKey} typeKey={typeKey} user={user} />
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
          <ListingForm key={data.id} typeKey={data.type} listing={data} user={user} />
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
