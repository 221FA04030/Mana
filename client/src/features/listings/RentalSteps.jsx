import { useState } from 'react';
import { ChoiceCards, Field, Select, TextArea } from '../../components/Field.jsx';
import { SectionHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { PhotoPicker } from '../../components/PhotoPicker.jsx';
import { cardClass } from '../../components/surfaces.js';
import { LISTING_TYPES } from '../../config/listingTypes.js';

/** What the two forms say differently. Their questions and answers come from LISTING_TYPES. */
export const VEHICLES = {
  bike: {
    noun: 'bike',
    icon: 'two_wheeler',
    title: 'Honda Activa 6G',
    terms: 'For example: driving licence, security deposit, helmet, fuel policy.',
    about: "Describe your bike's condition, mileage and other useful details.",
  },
  car: {
    noun: 'car',
    icon: 'directions_car',
    title: 'Maruti Swift VXI',
    terms: 'For example: driving licence, security deposit, insurance, fuel policy.',
    about: "Describe your car's condition, features and other useful details.",
  },
};

const Must = ({ children }) => (
  <>
    {children} <span className="text-coral-red">*</span>
  </>
);
const Maybe = ({ children }) => (
  <>
    {children} <span className="font-normal text-ink-muted">(Optional)</span>
  </>
);

const Card = ({ icon, title, children }) => (
  <section className={`flex flex-col gap-4 p-4 sm:p-5 ${cardClass}`}>
    <div className="flex items-center gap-3">
      <Icon name={icon} size={28} className="text-brand-green" />
      <SectionHeading>{title}</SectionHeading>
    </div>
    {children}
  </section>
);

const optionsOf = (typeKey, name) =>
  LISTING_TYPES[typeKey].fields.find((field) => field.name === name).options;

/** Long text that shows how much of it is written. */
function CountedText({ defaultValue = '', ...rest }) {
  const [count, setCount] = useState(defaultValue.length);
  return (
    <TextArea
      defaultValue={defaultValue}
      count={count}
      onChange={(event) => setCount(event.target.value.length)}
      {...rest}
    />
  );
}

export function BasicDetailsStep({ typeKey, listing, errors }) {
  const { icon, title } = VEHICLES[typeKey];
  return (
    <Card icon="description" title="Basic Details">
      <Field
        label={<Must>Listing Title</Must>}
        name="title"
        mark={icon}
        required
        maxLength={100}
        placeholder={title}
        defaultValue={listing?.title}
        error={errors.title}
      />
      <Field
        label={<Must>Rent per day (₹)</Must>}
        name="price"
        mark="currency_rupee"
        type="number"
        inputMode="numeric"
        required
        min={1}
        placeholder="0"
        defaultValue={listing?.price}
        error={errors.price}
      />
      <ChoiceCards
        label={<Must>Availability</Must>}
        name="available"
        options={{ true: 'Available now', false: 'Not available' }}
        icons={{ true: 'check_circle', false: 'calendar_month' }}
        defaultValue={String(listing?.details.available ?? true)}
        error={errors.available}
      />
      <p className="flex items-center gap-3 rounded-control bg-tile-green p-3 text-body text-ink">
        <Icon name="currency_rupee" size={22} className="text-brand-green" />
        You can also set hourly, weekly and monthly prices in the next step.
      </p>
    </Card>
  );
}

/** `isNew`: someone listing it now is asked for all of it; an older listing without an answer can stay so. */
export function VehicleInformationStep({ typeKey, listing, errors, isNew }) {
  const { icon } = VEHICLES[typeKey];
  const told = listing?.details ?? {};
  const Label = isNew ? Must : Maybe;
  const choice = (name, label, mark) => (
    <Select
      label={<Label>{label}</Label>}
      name={name}
      mark={mark}
      required={isNew}
      options={optionsOf(typeKey, name)}
      defaultValue={told[name] ?? ''}
      error={errors[name]}
    />
  );
  const amount = (name, label) => (
    <Field
      label={<span className="text-small whitespace-nowrap">{label}</span>}
      name={name}
      type="number"
      inputMode="numeric"
      min={1}
      defaultValue={told[name]}
      error={errors[name]}
    />
  );
  return (
    <Card icon={icon} title="Vehicle Information">
      {choice('brand', 'Brand', 'sell')}
      {choice('kind', 'Type', icon)}
      {typeKey === 'car' && (
        <>
          {choice('fuel', 'Fuel Type', 'local_gas_station')}
          <ChoiceCards
            label={<Label>Transmission</Label>}
            name="gearbox"
            options={{ manual: 'Manual', automatic: 'Automatic' }}
            defaultValue={told.gearbox}
            error={errors.gearbox}
          />
          <div className="grid grid-cols-2 gap-3">
            <Field
              label={<Must>Seats</Must>}
              name="seats"
              mark="airline_seat_recline_normal"
              type="number"
              inputMode="numeric"
              required
              min={2}
              max={20}
              defaultValue={told.seats ?? 5}
              error={errors.seats}
            />
            <ChoiceCards
              label="AC"
              name="ac"
              options={optionsOf('car', 'ac')}
              defaultValue={String(told.ac ?? true)}
              error={errors.ac}
            />
          </div>
          <Select
            label={<Must>Driving</Must>}
            name="driver"
            mark="person"
            options={optionsOf('car', 'driver')}
            defaultValue={told.driver ?? 'self'}
            error={errors.driver}
          />
        </>
      )}
      <fieldset className="min-w-0">
        <legend className="mb-2 text-body font-bold">
          <Maybe>Rental Pricing</Maybe>
        </legend>
        <div className="grid grid-cols-3 gap-2">
          {amount('pricePerHour', 'Per Hour (₹)')}
          {amount('pricePerWeek', 'Per Week (₹)')}
          {amount('pricePerMonth', 'Per Month (₹)')}
        </div>
      </fieldset>
    </Card>
  );
}

export function RentalConditionsStep({ typeKey, listing, errors, user }) {
  const { terms, about } = VEHICLES[typeKey];
  return (
    <Card icon="location_on" title="Location & Rental Conditions">
      <CountedText
        label={<Maybe>Rental Conditions</Maybe>}
        name="terms"
        maxLength={500}
        placeholder="Mention licence requirements, security deposit, helmets, fuel policy and other conditions."
        hint={terms}
        defaultValue={listing?.details.terms}
        error={errors.terms}
      />
      <LocalitySelect
        label={<Must>Locality</Must>}
        mark="location_on"
        defaultValue={listing?.locality ?? user.locality}
        emptyLabel="Choose a locality"
        error={errors.locality}
      />
      <Field
        label={<Maybe>Address or Landmark</Maybe>}
        name="address"
        mark="location_on"
        maxLength={160}
        hint="Visible to everyone."
        defaultValue={listing?.address}
        error={errors.address}
      />
      <CountedText
        label={<Maybe>Description</Maybe>}
        name="description"
        maxLength={2000}
        placeholder={about}
        defaultValue={listing?.description}
        error={errors.description}
      />
    </Card>
  );
}

export function VehiclePhotosContactStep({ typeKey, listing, errors, hasUploads, photos, onPhotos, onBusy }) {
  return (
    <>
      {hasUploads && (
        <Card icon="photo_camera" title="Vehicle Photos">
          <PhotoPicker
            purpose="listing"
            galleryTitle="Vehicle photos"
            hint={`Add up to 8 clear photos of your ${VEHICLES[typeKey].noun}.`}
            max={8}
            photos={photos}
            onChange={onPhotos}
            onBusy={onBusy}
          />
          {errors.photoIds && (
            <p role="alert" className="text-small font-semibold text-coral-red">
              {errors.photoIds}
            </p>
          )}
        </Card>
      )}
      <Card icon="call" title="Contact Details">
        <Field
          label={<Must>Your phone number</Must>}
          name="phone"
          mark="call"
          type="tel"
          autoComplete="tel"
          required
          maxLength={20}
          hint="Shown only to signed-in people who request it."
          defaultValue={listing?.phone}
          error={errors.phone}
        />
      </Card>
    </>
  );
}
