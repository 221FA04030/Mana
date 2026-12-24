import { ChoiceCards, Field, Select } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { LISTING_TYPES } from '../../config/listingTypes.js';
import { CountedText, Maybe, Must, PhotosContactStep, StepCard } from './StepParts.jsx';
import { t } from '../../i18n/t.js';

/** What the two forms say differently. Their questions and answers come from LISTING_TYPES. */
export const VEHICLES = {
  bike: {
    get noun() {
      return t('listings.bike');
    },
    icon: 'two_wheeler',
    get title() {
      return t('listings.hondaActiva6g');
    },
    get terms() {
      return t('listings.forExampleDrivingLicenceSecurity');
    },
    get about() {
      return t('listings.describeYourBikesConditionMileage');
    },
  },
  car: {
    get noun() {
      return t('listings.car');
    },
    icon: 'directions_car',
    get title() {
      return t('listings.marutiSwiftVxi');
    },
    get terms() {
      return t('listings.forExampleDrivingLicenceSecurity2');
    },
    get about() {
      return t('listings.describeYourCarsConditionFeatures');
    },
  },
};

const optionsOf = (typeKey, name) =>
  LISTING_TYPES[typeKey].fields.find((field) => field.name === name).options;

export function BasicDetailsStep({ typeKey, listing, errors }) {
  const { icon, title } = VEHICLES[typeKey];
  return (
    <StepCard icon="description" title={t('common.basicDetails')}>
      <Field
        label={<Must>{t('listings.listingTitle')}</Must>}
        name="title"
        mark={icon}
        required
        maxLength={100}
        placeholder={title}
        defaultValue={listing?.title}
        error={errors.title}
      />
      <Field
        label={<Must>{t('common.rentPerDay')}</Must>}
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
        label={<Must>{t('common.availability')}</Must>}
        name="available"
        options={{ true: t('common.availableNow'), false: t('common.notAvailable') }}
        icons={{ true: 'check_circle', false: 'calendar_month' }}
        defaultValue={String(listing?.details.available ?? true)}
        error={errors.available}
      />
      <p className="flex items-center gap-3 rounded-control bg-tile-green p-3 text-body text-ink">
        <Icon name="currency_rupee" size={22} className="text-brand-green" />
        {t('listings.youCanAlsoSetHourly')}
      </p>
    </StepCard>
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
    <StepCard icon={icon} title={t('listings.vehicleInformation')}>
      {choice('brand', t('common.brand'), 'sell')}
      {choice('kind', t('common.type'), icon)}
      {typeKey === 'car' && (
        <>
          {choice('fuel', t('listings.fuelType'), 'local_gas_station')}
          <ChoiceCards
            label={<Label>{t('listings.transmission')}</Label>}
            name="gearbox"
            options={{ manual: t('common.manual'), automatic: t('common.automatic') }}
            defaultValue={told.gearbox}
            error={errors.gearbox}
          />
          <div className="grid grid-cols-2 gap-3">
            <Field
              label={<Must>{t('common.seats')}</Must>}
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
            label={<Must>{t('common.driving')}</Must>}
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
          <Maybe>{t('listings.rentalPricing')}</Maybe>
        </legend>
        <div className="grid grid-cols-3 gap-2">
          {amount('pricePerHour', t('listings.perHour'))}
          {amount('pricePerWeek', t('listings.perWeek'))}
          {amount('pricePerMonth', t('listings.perMonth'))}
        </div>
      </fieldset>
    </StepCard>
  );
}

export function RentalConditionsStep({ typeKey, listing, errors, user }) {
  const { terms, about } = VEHICLES[typeKey];
  return (
    <StepCard icon="location_on" title={t('listings.locationAndRentalConditions')}>
      <CountedText
        label={<Maybe>{t('listings.rentalConditions2')}</Maybe>}
        name="terms"
        maxLength={500}
        placeholder={t('listings.mentionLicenceRequirementsSecurityDeposit')}
        hint={terms}
        defaultValue={listing?.details.terms}
        error={errors.terms}
      />
      <LocalitySelect
        label={<Must>{t('common.locality')}</Must>}
        mark="location_on"
        defaultValue={listing?.locality ?? user.locality}
        emptyLabel={t('common.chooseALocality')}
        error={errors.locality}
      />
      <Field
        label={<Maybe>{t('listings.addressOrLandmark')}</Maybe>}
        name="address"
        mark="location_on"
        maxLength={160}
        hint={t('listings.visibleToEveryone')}
        defaultValue={listing?.address}
        error={errors.address}
      />
      <CountedText
        label={<Maybe>{t('listings.description')}</Maybe>}
        name="description"
        maxLength={2000}
        placeholder={about}
        defaultValue={listing?.description}
        error={errors.description}
      />
    </StepCard>
  );
}

export const VehiclePhotosContactStep = (props) => (
  <PhotosContactStep
    title={t('listings.vehiclePhotos')}
    noun={VEHICLES[props.typeKey].noun}
    phoneHint={t('listings.shownOnlyToSignedIn3')}
    {...props}
  />
);
