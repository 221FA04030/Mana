import { AskLabel } from '../../components/AskLabel.jsx';
import { Field, Select } from '../../components/Field.jsx';
import { HeadPhoto } from '../../components/FeatureHead.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { LISTING_TYPES } from '../../config/listingTypes.js';
import { HOME_STEPS } from './listingSteps.js';
import { StepForm } from './StepForm.jsx';
import { CountedText, PhotosContactStep, StepCard } from './StepParts.jsx';

const type = LISTING_TYPES.house;
const MARKS = { kind: 'home_work', bedrooms: 'bed', furnishing: 'weekend', suits: 'group' };

const BasicDetails = ({ listing, errors }) => (
  <StepCard icon="description" title="Basic Details">
    <Field
      label={<AskLabel>Title</AskLabel>}
      name="title"
      maxLength={100}
      placeholder="Bright 2BHK flat"
      defaultValue={listing?.title}
      error={errors.title}
    />
    <Field
      label={<AskLabel>{type.priceLabel}</AskLabel>}
      name="price"
      mark="currency_rupee"
      type="number"
      inputMode="numeric"
      min={1}
      placeholder="0"
      defaultValue={listing?.price}
      error={errors.price}
    />
  </StepCard>
);

/** One of the home's own details: a choice, or how many bedrooms. */
function Detail({ field: { name, label, options, initial }, listing, error }) {
  const value = listing ? listing.details[name] : initial;
  if (options)
    return (
      <Select
        label={label}
        name={name}
        mark={MARKS[name]}
        options={options}
        defaultValue={String(value ?? initial)}
        error={error}
      />
    );
  return (
    <Field
      label={<AskLabel>{label}</AskLabel>}
      name={name}
      mark={MARKS[name]}
      type="number"
      inputMode="numeric"
      min={0}
      defaultValue={value}
      error={error}
    />
  );
}

const HomeDetails = ({ listing, errors }) => (
  <StepCard icon="home_work" title="Home Details">
    {type.fields.map((field) => (
      <Detail key={field.name} field={field} listing={listing} error={errors[field.name]} />
    ))}
    <CountedText
      label={<AskLabel>Description (optional)</AskLabel>}
      name="description"
      maxLength={2000}
      placeholder="Floor, water, parking, deposit, and anything a tenant should know."
      defaultValue={listing?.description}
      error={errors.description}
    />
  </StepCard>
);

const Location = ({ listing, errors, user }) => (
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
      name="address"
      mark="location_on"
      maxLength={160}
      hint="Everyone can see this"
      defaultValue={listing?.address}
      error={errors.address}
    />
  </StepCard>
);

const PhotosContact = (props) => (
  <PhotosContactStep
    title="Home Photos"
    noun="home"
    phoneHint="Shown only to signed-in people who ask for it"
    {...props}
  />
);

const PARTS = [BasicDetails, HomeDetails, Location, PhotosContact];

/** Puts a home up for rent, or edits the given one. */
export const HomeForm = (props) => (
  <StepForm
    {...props}
    steps={HOME_STEPS}
    parts={PARTS}
    title="Post Your Property"
    about="Find a tenant in Tenali"
    art={<HeadPhoto name={type.photo} />}
    submit="Publish"
  />
);
