import { ChoiceCards, Field, Select } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { CONDITIONS, LISTING_TYPES, PRODUCT_CATEGORIES } from '../../config/listingTypes.js';
import { ParcelArt } from './ItemArt.jsx';
import { ITEM_STEPS } from './listingSteps.js';
import { StepForm } from './StepForm.jsx';
import { CountedText, Maybe, Must, PhotosContactStep, StepCard } from './StepParts.jsx';
import { t } from '../../i18n/t.js';

const BasicDetails = ({ listing, errors, isNew }) => (
  <StepCard icon="description" title={t('common.basicDetails')}>
    <Field
      label={<Must>{t('listings.listingTitle')}</Must>}
      name="title"
      required
      maxLength={100}
      placeholder={t('listings.iphone14128gb')}
      defaultValue={listing?.title}
      error={errors.title}
    />
    <Field
      label={<Must>{t('common.price')}</Must>}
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
    <Select
      label={isNew ? <Must>{t('common.category')}</Must> : <Maybe>{t('common.category')}</Maybe>}
      name="category"
      mark="category"
      required={isNew}
      options={{ '': t('common.choose'), ...PRODUCT_CATEGORIES }}
      defaultValue={listing?.details.category ?? ''}
      error={errors.category}
    />
    <p className="flex items-center gap-3 rounded-control bg-tile-green p-3 text-body text-ink">
      <Icon name="info" size={22} className="text-brand-green" />
      {t('listings.addMoreDetailsPhotosAnd')}
    </p>
  </StepCard>
);

const ItemDetails = ({ listing, errors }) => (
  <StepCard icon="sell" title={t('listings.itemDetails')}>
    <ChoiceCards
      label={<Must>{t('common.condition')}</Must>}
      name="condition"
      options={CONDITIONS}
      defaultValue={listing?.details.condition}
      error={errors.condition}
    />
    <CountedText
      label={<Maybe>{t('listings.itemDescription')}</Maybe>}
      name="description"
      rows={6}
      maxLength={2000}
      placeholder={t('listings.brandModelAgeWhatComes')}
      defaultValue={listing?.description}
      error={errors.description}
    />
  </StepCard>
);

const Location = ({ listing, errors, user }) => (
  <StepCard icon="location_on" title={t('common.location')}>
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
  </StepCard>
);

const PhotosContact = (props) => (
  <PhotosContactStep
    title={t('listings.itemPhotos')}
    noun={t('listings.item')}
    phoneHint={t('listings.shownOnlyToSignedIn2')}
    {...props}
  />
);

const PARTS = [BasicDetails, ItemDetails, Location, PhotosContact];

/** Puts something up for sale, or edits the given item. */
export const ItemForm = (props) => (
  <StepForm
    {...props}
    steps={ITEM_STEPS}
    parts={PARTS}
    title={LISTING_TYPES.product.action}
    about={t('listings.listYourItemAndFind')}
    art={<ParcelArt />}
    submit={t('listings.postItem')}
  />
);
