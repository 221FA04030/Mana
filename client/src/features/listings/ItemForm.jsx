import { ChoiceCards, Field, Select } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { CONDITIONS, LISTING_TYPES, PRODUCT_CATEGORIES } from '../../config/listingTypes.js';
import { ParcelArt } from './ItemArt.jsx';
import { ITEM_STEPS } from './listingSteps.js';
import { StepForm } from './StepForm.jsx';
import { CountedText, Maybe, Must, PhotosContactStep, StepCard } from './StepParts.jsx';

const BasicDetails = ({ listing, errors, isNew }) => (
  <StepCard icon="description" title="Basic Details">
    <Field
      label={<Must>Listing Title</Must>}
      name="title"
      required
      maxLength={100}
      placeholder="iPhone 14 – 128GB"
      defaultValue={listing?.title}
      error={errors.title}
    />
    <Field
      label={<Must>Price (₹)</Must>}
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
      label={isNew ? <Must>Category</Must> : <Maybe>Category</Maybe>}
      name="category"
      mark="category"
      required={isNew}
      options={{ '': 'Choose', ...PRODUCT_CATEGORIES }}
      defaultValue={listing?.details.category ?? ''}
      error={errors.category}
    />
    <p className="flex items-center gap-3 rounded-control bg-tile-green p-3 text-body text-ink">
      <Icon name="info" size={22} className="text-brand-green" />
      Add more details, photos and condition in the next steps.
    </p>
  </StepCard>
);

const ItemDetails = ({ listing, errors }) => (
  <StepCard icon="sell" title="Item Details">
    <ChoiceCards
      label={<Must>Condition</Must>}
      name="condition"
      options={CONDITIONS}
      defaultValue={listing?.details.condition}
      error={errors.condition}
    />
    <CountedText
      label={<Maybe>Item Description</Maybe>}
      name="description"
      rows={6}
      maxLength={2000}
      placeholder="Brand, model, age, what comes with it, and anything a buyer should know."
      defaultValue={listing?.description}
      error={errors.description}
    />
  </StepCard>
);

const Location = ({ listing, errors, user }) => (
  <StepCard icon="location_on" title="Location">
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
  </StepCard>
);

const PhotosContact = (props) => (
  <PhotosContactStep
    title="Item Photos"
    noun="item"
    phoneHint="Shown only to signed-in people who contact you."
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
    about="List your item and find a buyer in Tenali."
    art={<ParcelArt />}
    submit="Submit for review"
  />
);
