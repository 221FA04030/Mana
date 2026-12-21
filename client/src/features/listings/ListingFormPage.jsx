import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { DetailState } from '../../components/DetailState.jsx';
import { Field, FormError, inputClass } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { PhotoPicker } from '../../components/PhotoPicker.jsx';
import { pillButton, StateCard } from '../../components/StateCard.jsx';
import { LISTING_TYPES } from '../../config/listingTypes.js';
import { TILE_CLASSES } from '../../config/modules.js';
import { apiGet, apiSend } from '../../lib/api.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { useAction, useAuthOptions } from '../auth/useAuth.js';

const labelClass = 'flex flex-col gap-1 text-[13px] font-bold';

/** Form boxes hold text; an empty number box means "not given", never zero. */
const READ = {
  number: (value) => (value === '' ? undefined : Number(value)),
  boolean: (value) => value === 'true',
  text: (value) => value,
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
  const { name, label, options, initial } = field;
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
    <label className={labelClass}>
      {label}
      <select name={name} defaultValue={String(value ?? initial)} className={`${inputClass} font-normal`}>
        {Object.entries(options).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
      {error && <span className="text-[12px] font-semibold text-coral-red">{error}</span>}
    </label>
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
    { refresh: [['listings'], ['listing'], ['home']] },
  );
  const errors = save.error?.fields ?? {};
  const text = (name) => ({ name, defaultValue: listing?.[name], error: errors[name] });

  function onSubmit(event) {
    event.preventDefault();
    save.mutate(toBody(event.currentTarget, typeKey, photos), {
      onSuccess: ({ data }) => navigate(`/listings/${data.id}`, { replace: true }),
    });
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex max-w-lg flex-col gap-3">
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
      <label className={labelClass}>
        Description (optional)
        <textarea
          name="description"
          rows={4}
          maxLength={2000}
          defaultValue={listing?.description}
          className={`${inputClass} h-auto py-2.5 font-normal`}
        />
      </label>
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
      <button
        type="submit"
        disabled={save.isPending || isUploading}
        className={`${pillButton} h-11 disabled:opacity-60`}
      >
        {save.isPending ? 'Saving…' : listing ? 'Save changes' : 'Publish'}
      </button>
    </form>
  );
}

function ChooseType() {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {Object.entries(LISTING_TYPES).map(([key, { action, icon, tile }]) => (
        <li key={key}>
          <Link
            to={`/listings/new?type=${key}`}
            className="flex items-center gap-3 rounded-2xl border border-border p-3 text-[14px] font-bold"
          >
            <span
              className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${TILE_CLASSES[tile]}`}
            >
              <Icon name={icon} />
            </span>
            {action}
          </Link>
        </li>
      ))}
    </ul>
  );
}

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
      {(user) => (type ? <ListingForm key={typeKey} typeKey={typeKey} user={user} /> : <ChooseType />)}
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
        data.isMine ? (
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
