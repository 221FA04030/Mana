import { AskLabel } from '../../components/AskLabel.jsx';
import { HeadPhoto } from '../../components/FeatureHead.jsx';
import { Field, Select } from '../../components/Field.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { FOOD_CATEGORIES } from '../../config/streetFood.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { CountedText, StepCard } from '../listings/StepParts.jsx';
import { checkBy, STALL_RULES } from '../review/formRules.js';
import { KINDS } from '../review/kinds.js';
import { EditReviewed, PhotosStep, ReviewedForm } from '../review/ReviewedForm.jsx';
import { MenuRows, readMenu } from './MenuRows.jsx';
import { t } from '../../i18n/t.js';

const toNumber = (value) => (value ? Number(value) : undefined);

function toBody(form, photos) {
  const raw = Object.fromEntries(new FormData(form));
  delete raw.itemName;
  delete raw.itemPrice;
  return {
    ...raw,
    items: readMenu(form),
    priceFrom: toNumber(raw.priceFrom),
    priceTo: toNumber(raw.priceTo),
    photoIds: photos.map((photo) => photo.id),
  };
}

const isWrong = ({ name, price }) =>
  name.length < 1 || (price !== undefined && !(Number.isInteger(price) && price > 0));

/** The rules for single boxes, and one for the menu's rows together. */
function check(step, form) {
  const found = checkBy(STALL_RULES)(step, form);
  if (step.fields.includes('itemName') && readMenu(form).some(isWrong))
    found.itemName = t('streetfood.giveEachFoodItemA');
  return found;
}

function stepsOf(stall) {
  const bound = (errors, name) => ({
    name,
    defaultValue: stall?.[name] ?? undefined,
    error: errors[name],
  });
  const hasPrices = stall?.items.some(({ price }) => price);
  const price = (errors, name, label) => (
    <Field
      label={<AskLabel>{label}</AskLabel>}
      mark="currency_rupee"
      type="number"
      inputMode="numeric"
      min={1}
      {...bound(errors, name)}
      defaultValue={hasPrices ? undefined : (stall?.[name] ?? undefined)}
    />
  );
  return [
    {
      label: t('streetfood.theStall'),
      next: t('streetfood.nextMenu'),
      fields: ['name', 'vendorName', 'category', 'description', 'hours'],
      draw: ({ errors }) => (
        <StepCard icon="ramen_dining" title={t('streetfood.theStall')}>
          <Field
            label={<AskLabel>{t('streetfood.stallName')}</AskLabel>}
            maxLength={100}
            {...bound(errors, 'name')}
          />
          <Field
            label={<AskLabel>{t('streetfood.vendorNameOptional')}</AskLabel>}
            mark="person"
            maxLength={60}
            {...bound(errors, 'vendorName')}
          />
          <Select
            label={<AskLabel>{t('common.category')}</AskLabel>}
            mark="category"
            options={{ '': t('common.choose'), ...FOOD_CATEGORIES }}
            {...bound(errors, 'category')}
            defaultValue={stall?.category ?? ''}
          />
          <Field
            label={<AskLabel>{t('common.openingHoursOptional')}</AskLabel>}
            mark="schedule"
            maxLength={120}
            hint={t('streetfood.forExample4PmTo')}
            {...bound(errors, 'hours')}
          />
          <CountedText
            label={<AskLabel>{t('common.aboutOptional')}</AskLabel>}
            maxLength={2000}
            {...bound(errors, 'description')}
          />
        </StepCard>
      ),
    },
    {
      label: t('navigation.menu'),
      next: t('common.nextLocation'),
      fields: ['itemName', 'priceFrom', 'priceTo'],
      draw: ({ errors }) => (
        <StepCard icon="menu_book" title={t('navigation.menu')}>
          <MenuRows items={stall?.items} errors={errors} />
          <p className="text-small text-ink-muted">{t('streetfood.thePriceRangeComesFrom')}</p>
          <div className="grid grid-cols-2 gap-3">
            {price(errors, 'priceFrom', t('streetfood.priceFromOptional'))}
            {price(errors, 'priceTo', t('streetfood.upToOptional'))}
          </div>
        </StepCard>
      ),
    },
    {
      label: t('common.location'),
      next: t('common.nextPhotos'),
      fields: ['locality', 'address'],
      draw: ({ errors }) => (
        <StepCard icon="location_on" title={t('common.location')}>
          <LocalitySelect
            label={<AskLabel>{t('common.locality')}</AskLabel>}
            mark="location_on"
            defaultValue={stall?.locality}
            emptyLabel={t('common.chooseALocality')}
            error={errors.locality}
          />
          <Field
            label={<AskLabel>{t('options.address')}</AskLabel>}
            mark="location_on"
            maxLength={160}
            hint={t('streetfood.forExampleBesideTheFlower')}
            {...bound(errors, 'address')}
          />
        </StepCard>
      ),
    },
    {
      label: t('common.photosAndContact'),
      fields: ['photoIds', 'phone'],
      draw: (shared) => (
        <PhotosStep
          {...shared}
          purpose="stall"
          title={t('common.photos2')}
          hint={t('places.addUpTo8Clear')}
          phone={stall?.phone}
          phoneLabel={t('common.phoneNumberOptional')}
        />
      ),
    },
  ];
}

const StallForm = ({ stall }) => (
  <ReviewedForm
    kind={KINDS.stall}
    item={stall}
    toBody={toBody}
    check={check}
    boxOf={(field) => (field.startsWith('items') ? 'itemName' : field)}
    steps={stepsOf(stall)}
    title={t('options.addAFoodStall')}
    about={t('streetfood.helpPeopleInTenaliFind')}
    art={<HeadPhoto name="pani-puri" />}
  />
);

export const NewStallPage = () => (
  <SignedIn
    title={t('options.addAFoodStall')}
    icon="ramen_dining"
    reason={t('streetfood.signInToAddYour')}
    hasOwnTop
  >
    {() => <StallForm />}
  </SignedIn>
);

export const EditStallPage = () => (
  <EditReviewed kind={KINDS.stall} icon="ramen_dining">
    {(stall) => <StallForm key={stall.id} stall={stall} />}
  </EditReviewed>
);
