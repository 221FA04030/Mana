import { AskLabel } from '../../components/AskLabel.jsx';
import { Field, Select } from '../../components/Field.jsx';
import { HeadPhoto } from '../../components/FeatureHead.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { LISTING_TYPES } from '../../config/listingTypes.js';
import { HOME_STEPS } from './listingSteps.js';
import { StepForm } from './StepForm.jsx';
import { CountedText, PhotosContactStep, StepCard } from './StepParts.jsx';
import { t } from '../../i18n/t.js';

const type = LISTING_TYPES.house;
const MARKS = { kind: 'home_work', bedrooms: 'bed', furnishing: 'weekend', suits: 'group' };

const BasicDetails = ({ listing, errors }) => (
  <StepCard icon="description" title={t('common.basicDetails')}>
    <Field
      label={<AskLabel>{t('common.title')}</AskLabel>}
      name="title"
      maxLength={100}
      placeholder={t('listings.bright2bhkFlat')}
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
  <StepCard icon="home_work" title={t('listings.homeDetails')}>
    {type.fields.map((field) => (
      <Detail key={field.name} field={field} listing={listing} error={errors[field.name]} />
    ))}
    <CountedText
      label={<AskLabel>{t('common.descriptionOptional')}</AskLabel>}
      name="description"
      maxLength={2000}
      placeholder={t('listings.floorWaterParkingDepositAnd')}
      defaultValue={listing?.description}
      error={errors.description}
    />
  </StepCard>
);

const Location = ({ listing, errors, user }) => (
  <StepCard icon="location_on" title={t('common.location')}>
    <LocalitySelect
      label={<AskLabel>{t('common.locality')}</AskLabel>}
      mark="location_on"
      defaultValue={listing?.locality ?? user.locality}
      emptyLabel={t('common.chooseALocality')}
      error={errors.locality}
    />
    <Field
      label={<AskLabel>{t('listings.addressOrLandmarkOptional')}</AskLabel>}
      name="address"
      mark="location_on"
      maxLength={160}
      hint={t('listings.everyoneCanSeeThis')}
      defaultValue={listing?.address}
      error={errors.address}
    />
  </StepCard>
);

const PhotosContact = (props) => (
  <PhotosContactStep
    title={t('listings.homePhotos')}
    noun={t('listings.home')}
    phoneHint={t('listings.shownOnlyToSignedIn')}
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
    title={t('listings.postYourProperty')}
    about={t('listings.findATenantInTenali')}
    art={<HeadPhoto name={type.photo} />}
    submit={t('listings.publish')}
  />
);
