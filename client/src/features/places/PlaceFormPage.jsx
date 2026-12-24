import { useSearchParams } from 'react-router-dom';
import { AskLabel } from '../../components/AskLabel.jsx';
import { CheckGroup, Field, TextArea } from '../../components/Field.jsx';
import { HeadPhoto } from '../../components/FeatureHead.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { TypeChoice } from '../../components/TypeChoice.jsx';
import { PLACE_TYPES } from '../../config/placeTypes.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { CountedText, StepCard } from '../listings/StepParts.jsx';
import { checkBy, PLACE_RULES } from '../review/formRules.js';
import { KINDS } from '../review/kinds.js';
import { EditReviewed, PhotosStep, ReviewedForm } from '../review/ReviewedForm.jsx';
import { t } from '../../i18n/t.js';

function toBody(form, typeKey, photos) {
  const data = new FormData(form);
  const body = Object.fromEntries(data);
  for (const { name, type, kind } of PLACE_TYPES[typeKey].fields) {
    if (kind === 'many') body[name] = data.getAll(name);
    if (type === 'number') body[name] = body[name] === '' ? undefined : Number(body[name]);
  }
  return { ...body, type: typeKey, photoIds: photos.map((photo) => photo.id) };
}

/** The steps for one type: a shop or a worker has no prices to ask about. */
function stepsOf(type, place) {
  const bound = (name, errors) => ({
    name,
    defaultValue: place?.[name] ?? undefined,
    error: errors[name],
  });
  const own = type.fields.filter(({ name }) => !['address', 'phone'].includes(name));
  const labelOf = (wanted) => type.fields.find(({ name }) => name === wanted).label;
  /** One of the type's own fields. A number with no `mark` of its own is a price. */
  const ask = (errors) =>
    function OwnField({ name, kind, isLong, label, mark: ownMark, ...field }) {
      const words = <AskLabel>{label}</AskLabel>;
      if (kind === 'many')
        return <CheckGroup key={name} name={name} label={label} {...field} defaultValue={place?.[name]} />;
      if (isLong) return <TextArea key={name} label={words} rows={6} {...field} {...bound(name, errors)} />;
      const mark = ownMark ?? (field.type === 'number' ? 'currency_rupee' : 'star');
      return <Field key={name} label={words} mark={mark} {...field} {...bound(name, errors)} />;
    };
  const hours = (errors) => (
    <Field
      label={<AskLabel>{t('common.openingHoursOptional')}</AskLabel>}
      mark="schedule"
      maxLength={120}
      hint={t('places.forExample6AmTo')}
      {...bound('hours', errors)}
    />
  );

  const basics = {
    label: t('common.basicDetails'),
    next: type.details ? t('places.nextDetails', { details: type.details }) : t('common.nextLocation'),
    fields: [
      'name',
      'category',
      'description',
      ...(type.details ? [] : [...own.map(({ name }) => name), 'hours']),
    ],
    draw: ({ errors }) => (
      <StepCard icon={type.icon} title={t('common.basicDetails')}>
        <Field label={<AskLabel>{t('common.name')}</AskLabel>} maxLength={100} {...bound('name', errors)} />
        <Field
          label={<AskLabel>{t('common.kind')}</AskLabel>}
          mark="category"
          maxLength={60}
          hint={type.categoryHint}
          {...bound('category', errors)}
        />
        {!type.details && own.map(ask(errors))}
        {!type.details && hours(errors)}
        <CountedText
          label={<AskLabel>{t('common.aboutOptional')}</AskLabel>}
          maxLength={2000}
          {...bound('description', errors)}
        />
      </StepCard>
    ),
  };
  const details = type.details && {
    label: type.details,
    next: t('common.nextLocation'),
    fields: [...own.map(({ name }) => name), 'hours'],
    draw: ({ errors }) => (
      <StepCard icon="description" title={type.details}>
        {own.map(ask(errors))}
        {hours(errors)}
      </StepCard>
    ),
  };
  const location = {
    label: t('common.location'),
    next: t('common.nextPhotos'),
    fields: ['locality', 'address'],
    draw: ({ errors }) => (
      <StepCard icon="location_on" title={t('common.location')}>
        <LocalitySelect
          label={<AskLabel>{t('common.locality')}</AskLabel>}
          mark="location_on"
          defaultValue={place?.locality}
          emptyLabel={t('common.chooseALocality')}
          error={errors.locality}
        />
        <Field
          label={<AskLabel>{labelOf('address')}</AskLabel>}
          mark="location_on"
          maxLength={160}
          {...bound('address', errors)}
        />
      </StepCard>
    ),
  };
  const photos = {
    label: t('common.photosAndContact'),
    fields: ['photoIds', 'phone'],
    draw: (shared) => (
      <PhotosStep
        {...shared}
        purpose="place"
        title={t('common.photos2')}
        hint={t('places.addUpTo8Clear')}
        phone={place?.phone}
        phoneLabel={labelOf('phone')}
      />
    ),
  };
  return [basics, details, location, photos].filter(Boolean);
}

function PlaceForm({ typeKey, place }) {
  const type = PLACE_TYPES[typeKey];
  return (
    <ReviewedForm
      kind={KINDS.place}
      item={place}
      toBody={(form, photos) => toBody(form, typeKey, photos)}
      check={checkBy(PLACE_RULES, { type: typeKey })}
      steps={stepsOf(type, place)}
      title={type.action}
      about={t('places.helpPeopleInTenaliFind')}
      art={<HeadPhoto name={type.photo} />}
    />
  );
}

export function NewPlacePage() {
  const [params] = useSearchParams();
  const typeKey = params.get('type') ?? '';
  const type = Object.hasOwn(PLACE_TYPES, typeKey) ? PLACE_TYPES[typeKey] : null;
  return (
    <SignedIn
      title={type?.action ?? t('places.whatWouldYouLikeTo')}
      icon={type?.icon ?? 'storefront'}
      reason={t('places.signInToAddYour')}
      about={type ? undefined : t('common.chooseWhatFitsBest')}
      photo="market"
      hasOwnTop={Boolean(type)}
    >
      {() =>
        type ? (
          <PlaceForm key={typeKey} typeKey={typeKey} />
        ) : (
          <TypeChoice types={PLACE_TYPES} base="/places/new" />
        )
      }
    </SignedIn>
  );
}

export const EditPlacePage = () => (
  <EditReviewed kind={KINDS.place} icon="storefront">
    {(place) => <PlaceForm key={place.id} typeKey={place.type} place={place} />}
  </EditReviewed>
);
